import { Request, Response } from 'express';
import { User } from '../models';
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
 * Register a new tourist
 */
export const registerTourist = async (req: Request, res: Response): Promise<void> => {
  try {
    const {
      name,
      aadhaarOrPassport,
      email,
      password,
      confirmPassword,
      language = 'en',
      emergencyContacts = []
    } = req.body;

    // Input validation
    if (!name || !aadhaarOrPassport || !email || !password) {
      res.status(400).json({
        success: false,
        message: 'Please provide all required fields: name, aadhaarOrPassport, email, password',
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

    // Sanitize input
    const sanitizedEmail = sanitizeInput(email);
    const trimmedName = name.trim();
    const trimmedAadhaar = aadhaarOrPassport.trim();

    // Check if user already exists
    const existingUser = await User.findOne({
      $or: [
        { email: sanitizedEmail },
        { aadhaarOrPassport: trimmedAadhaar }
      ]
    });

    if (existingUser) {
      res.status(409).json({
        success: false,
        message: 'User already exists with this email or Aadhaar/Passport number',
        error: 'USER_ALREADY_EXISTS'
      });
      return;
    }

    // Hash password
    const hashedPassword = await hashPassword(password);

    // Create new user
    const newUser = new User({
      name: trimmedName,
      aadhaarOrPassport: trimmedAadhaar,
      email: sanitizedEmail,
      password: hashedPassword,
      language,
      emergencyContacts: emergencyContacts.map((contact: any) => ({
        name: contact.name?.trim(),
        phoneNumber: contact.phoneNumber?.trim(),
        relationship: contact.relationship?.trim(),
        email: contact.email ? sanitizeInput(contact.email) : undefined
      })),
      isActive: true
    });

    const savedUser = await newUser.save();

    // Generate JWT tokens
    const tokenPayload = {
      userId: (savedUser._id as any).toString(),
      userType: 'tourist' as const,
      email: savedUser.email
    };

    const accessToken = generateToken(tokenPayload);
    const refreshToken = generateRefreshToken(tokenPayload);

    // Return success response (without password)
    const userResponse = savedUser.toJSON();
    delete (userResponse as any).password;

    res.status(201).json({
      success: true,
      message: 'Tourist registered successfully',
      data: {
        user: userResponse,
        tokens: {
          accessToken,
          refreshToken
        }
      }
    });

  } catch (error) {
    console.error('Tourist registration error:', error);
    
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
 * Login tourist
 */
export const loginTourist = async (req: Request, res: Response): Promise<void> => {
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
    const user = await User.findOne({ 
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

    // Generate JWT tokens
    const tokenPayload = {
      userId: (user._id as any).toString(),
      userType: 'tourist' as const,
      email: user.email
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
    console.error('Tourist login error:', error);
    
    res.status(500).json({
      success: false,
      message: 'Internal server error during login',
      error: 'LOGIN_ERROR'
    });
  }
};

/**
 * Get current tourist profile
 */
export const getTouristProfile = async (req: Request, res: Response): Promise<void> => {
  try {
    if (!req.user || req.user.userType !== 'tourist') {
      res.status(401).json({
        success: false,
        message: 'Unauthorized access',
        error: 'UNAUTHORIZED'
      });
      return;
    }

    const user = await User.findById(req.user.userId).select('-password');
    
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
    console.error('Get tourist profile error:', error);
    
    res.status(500).json({
      success: false,
      message: 'Internal server error',
      error: 'PROFILE_ERROR'
    });
  }
};

/**
 * Update tourist profile
 */
export const updateTouristProfile = async (req: Request, res: Response): Promise<void> => {
  try {
    if (!req.user || req.user.userType !== 'tourist') {
      res.status(401).json({
        success: false,
        message: 'Unauthorized access',
        error: 'UNAUTHORIZED'
      });
      return;
    }

    const allowedUpdates = ['name', 'language', 'emergencyContacts', 'tripItinerary', 'profilePicture'];
    const updates: any = {};

    // Filter allowed updates
    Object.keys(req.body).forEach(key => {
      if (allowedUpdates.includes(key)) {
        updates[key] = req.body[key];
      }
    });

    // Sanitize emergency contacts if provided
    if (updates.emergencyContacts) {
      updates.emergencyContacts = updates.emergencyContacts.map((contact: any) => ({
        name: contact.name?.trim(),
        phoneNumber: contact.phoneNumber?.trim(),
        relationship: contact.relationship?.trim(),
        email: contact.email ? sanitizeInput(contact.email) : undefined
      }));
    }

    const updatedUser = await User.findByIdAndUpdate(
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
    console.error('Update tourist profile error:', error);
    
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