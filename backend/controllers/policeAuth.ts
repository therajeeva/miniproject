import { Request, Response } from 'express';
import { PoliceUser } from '../models';
import { 
  generateToken, 
  generateRefreshToken, 
  hashPassword, 
  comparePassword, 
  validatePasswordStrength, 
  validateEmail, 
  sanitizeInput 
} from '../utils/auth';

/**
 * Register a new police user
 */
export const registerPoliceUser = async (req: Request, res: Response): Promise<void> => {
  try {
    const {
      name,
      email,
      password,
      confirmPassword,
      role = 'officer',
      assignedRegion,
      badgeNumber,
      department,
      rank
    } = req.body;

    // Input validation
    if (!name || !email || !password || !assignedRegion || !department) {
      res.status(400).json({
        success: false,
        message: 'Please provide all required fields: name, email, password, assignedRegion, department',
        error: 'MISSING_REQUIRED_FIELDS'
      });
      return;
    }

    // Password confirmation check
    if (password !== confirmPassword) {
      res.status(400).json({
        success: false,
        message: 'Password and confirm password do not match',
        error: 'PASSWORD_MISMATCH'
      });
      return;
    }

    // Validate email format
    if (!validateEmail(email)) {
      res.status(400).json({
        success: false,
        message: 'Please provide a valid email address',
        error: 'INVALID_EMAIL'
      });
      return;
    }

    // Validate password strength
    const passwordValidation = validatePasswordStrength(password);
    if (!passwordValidation.isValid) {
      res.status(400).json({
        success: false,
        message: 'Password does not meet requirements',
        error: 'WEAK_PASSWORD',
        details: passwordValidation.errors
      });
      return;
    }

    // Validate role
    const validRoles = ['officer', 'supervisor', 'commander', 'admin'];
    if (!validRoles.includes(role)) {
      res.status(400).json({
        success: false,
        message: 'Invalid role. Must be one of: officer, supervisor, commander, admin',
        error: 'INVALID_ROLE'
      });
      return;
    }

    // Validate assignedRegion structure
    if (!assignedRegion.name || !assignedRegion.boundaries || !assignedRegion.emergencyContacts) {
      res.status(400).json({
        success: false,
        message: 'Invalid assigned region structure. Must include name, boundaries, and emergencyContacts',
        error: 'INVALID_REGION'
      });
      return;
    }

    // Sanitize input
    const sanitizedEmail = sanitizeInput(email);
    const trimmedName = name.trim();
    const trimmedDepartment = department.trim();

    // Check if user already exists
    const existingUser = await PoliceUser.findOne({
      $or: [
        { email: sanitizedEmail },
        ...(badgeNumber ? [{ badgeNumber: badgeNumber.trim() }] : [])
      ]
    });

    if (existingUser) {
      res.status(409).json({
        success: false,
        message: 'Police user already exists with this email or badge number',
        error: 'USER_ALREADY_EXISTS'
      });
      return;
    }

    // Hash password
    const hashedPassword = await hashPassword(password);

    // Create new police user
    const newPoliceUser = new PoliceUser({
      name: trimmedName,
      email: sanitizedEmail,
      password: hashedPassword,
      role,
      assignedRegion: {
        name: assignedRegion.name.trim(),
        boundaries: assignedRegion.boundaries,
        districts: assignedRegion.districts || [],
        emergencyContacts: {
          phone: assignedRegion.emergencyContacts.phone.trim(),
          radio: assignedRegion.emergencyContacts.radio?.trim()
        }
      },
      badgeNumber: badgeNumber?.trim(),
      department: trimmedDepartment,
      rank: rank?.trim(),
      isActive: true
    });

    const savedUser = await newPoliceUser.save();

    // Generate JWT tokens
    const tokenPayload = {
      userId: (savedUser._id as any).toString(),
      userType: 'police' as const,
      email: savedUser.email,
      role: savedUser.role
    };

    const accessToken = generateToken(tokenPayload);
    const refreshToken = generateRefreshToken(tokenPayload);

    // Return success response (without password)
    const userResponse = savedUser.toJSON();
    delete (userResponse as any).password;

    res.status(201).json({
      success: true,
      message: 'Police user registered successfully',
      data: {
        user: userResponse,
        tokens: {
          accessToken,
          refreshToken
        }
      }
    });

  } catch (error) {
    console.error('Police user registration error:', error);
    
    if (error instanceof Error) {
      if (error.name === 'ValidationError') {
        res.status(400).json({
          success: false,
          message: 'Validation error',
          error: 'VALIDATION_ERROR',
          details: error.message
        });
        return;
      }
    }

    res.status(500).json({
      success: false,
      message: 'Internal server error during registration',
      error: 'REGISTRATION_ERROR'
    });
  }
};

/**
 * Login police user
 */
export const loginPoliceUser = async (req: Request, res: Response): Promise<void> => {
  try {
    const { email, password } = req.body;

    // Input validation
    if (!email || !password) {
      res.status(400).json({
        success: false,
        message: 'Please provide email and password',
        error: 'MISSING_CREDENTIALS'
      });
      return;
    }

    // Sanitize email
    const sanitizedEmail = sanitizeInput(email);

    // Find user by email
    const user = await PoliceUser.findOne({ 
      email: sanitizedEmail,
      isActive: true 
    });

    if (!user) {
      res.status(401).json({
        success: false,
        message: 'Invalid email or password',
        error: 'INVALID_CREDENTIALS'
      });
      return;
    }

    // Compare password
    const isPasswordValid = await comparePassword(password, user.password);

    if (!isPasswordValid) {
      res.status(401).json({
        success: false,
        message: 'Invalid email or password',
        error: 'INVALID_CREDENTIALS'
      });
      return;
    }

    // Update last login
    await user.updateLastLogin();

    // Generate JWT tokens
    const tokenPayload = {
      userId: (user._id as any).toString(),
      userType: 'police' as const,
      email: user.email,
      role: user.role
    };

    const accessToken = generateToken(tokenPayload);
    const refreshToken = generateRefreshToken(tokenPayload);

    // Return success response (without password)
    const userResponse = user.toJSON();
    delete (userResponse as any).password;

    res.status(200).json({
      success: true,
      message: 'Login successful',
      data: {
        user: userResponse,
        tokens: {
          accessToken,
          refreshToken
        }
      }
    });

  } catch (error) {
    console.error('Police user login error:', error);
    
    res.status(500).json({
      success: false,
      message: 'Internal server error during login',
      error: 'LOGIN_ERROR'
    });
  }
};

/**
 * Get current police user profile
 */
export const getPoliceProfile = async (req: Request, res: Response): Promise<void> => {
  try {
    if (!req.user || req.user.userType !== 'police') {
      res.status(401).json({
        success: false,
        message: 'Unauthorized access',
        error: 'UNAUTHORIZED'
      });
      return;
    }

    const user = await PoliceUser.findById(req.user.userId).select('-password');
    
    if (!user) {
      res.status(404).json({
        success: false,
        message: 'User not found',
        error: 'USER_NOT_FOUND'
      });
      return;
    }

    res.status(200).json({
      success: true,
      data: {
        user: user.toJSON()
      }
    });

  } catch (error) {
    console.error('Get police profile error:', error);
    
    res.status(500).json({
      success: false,
      message: 'Internal server error',
      error: 'PROFILE_ERROR'
    });
  }
};

/**
 * Update police user profile
 */
export const updatePoliceProfile = async (req: Request, res: Response): Promise<void> => {
  try {
    if (!req.user || req.user.userType !== 'police') {
      res.status(401).json({
        success: false,
        message: 'Unauthorized access',
        error: 'UNAUTHORIZED'
      });
      return;
    }

    const allowedUpdates = ['name', 'assignedRegion', 'rank'];
    const updates: any = {};

    // Filter allowed updates
    Object.keys(req.body).forEach(key => {
      if (allowedUpdates.includes(key)) {
        updates[key] = req.body[key];
      }
    });

    // Additional validation for assigned region if provided
    if (updates.assignedRegion) {
      if (!updates.assignedRegion.name || !updates.assignedRegion.boundaries || !updates.assignedRegion.emergencyContacts) {
        res.status(400).json({
          success: false,
          message: 'Invalid assigned region structure',
          error: 'INVALID_REGION'
        });
        return;
      }
    }

    const updatedUser = await PoliceUser.findByIdAndUpdate(
      req.user.userId,
      updates,
      { new: true, runValidators: true }
    ).select('-password');

    if (!updatedUser) {
      res.status(404).json({
        success: false,
        message: 'User not found',
        error: 'USER_NOT_FOUND'
      });
      return;
    }

    res.status(200).json({
      success: true,
      message: 'Profile updated successfully',
      data: {
        user: updatedUser.toJSON()
      }
    });

  } catch (error) {
    console.error('Update police profile error:', error);
    
    if (error instanceof Error && error.name === 'ValidationError') {
      res.status(400).json({
        success: false,
        message: 'Validation error',
        error: 'VALIDATION_ERROR',
        details: error.message
      });
      return;
    }

    res.status(500).json({
      success: false,
      message: 'Internal server error',
      error: 'UPDATE_ERROR'
    });
  }
};

/**
 * Get police users by region (admin only)
 */
export const getPoliceByRegion = async (req: Request, res: Response): Promise<void> => {
  try {
    if (!req.user || req.user.userType !== 'police') {
      res.status(401).json({
        success: false,
        message: 'Unauthorized access',
        error: 'UNAUTHORIZED'
      });
      return;
    }

    const { region } = req.params;

    const policeUsers = await PoliceUser.findByRegion(region);

    res.status(200).json({
      success: true,
      data: {
        policeUsers,
        total: policeUsers.length
      }
    });

  } catch (error) {
    console.error('Get police by region error:', error);
    
    res.status(500).json({
      success: false,
      message: 'Internal server error',
      error: 'FETCH_ERROR'
    });
  }
};