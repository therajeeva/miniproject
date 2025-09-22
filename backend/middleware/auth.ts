import { Request, Response, NextFunction } from 'express';
import { verifyToken, extractTokenFromHeader, JWTPayload } from '../utils/auth';
import { User, PoliceUser } from '../models';

// Extend Express Request interface to include user information
declare global {
  namespace Express {
    interface Request {
      user?: {
        userId: string;
        userType: 'tourist' | 'police';
        email: string;
        role?: string;
        userData?: any;
      };
    }
  }
}

/**
 * General authentication middleware
 * Verifies JWT token and adds user info to request
 */
export const authenticate = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const authHeader = req.headers.authorization;
    const token = extractTokenFromHeader(authHeader);

    if (!token) {
      res.status(401).json({
        success: false,
        message: 'Access denied. No token provided.',
        error: 'MISSING_TOKEN'
      });
      return;
    }

    // Verify the token
    const decoded: JWTPayload = verifyToken(token);

    // Fetch user data based on user type
    let userData;
    if (decoded.userType === 'tourist') {
      userData = await User.findById(decoded.userId).select('-password');
      if (!userData || !userData.isActive) {
        res.status(401).json({
          success: false,
          message: 'Invalid token. User not found or inactive.',
          error: 'USER_NOT_FOUND'
        });
        return;
      }
    } else if (decoded.userType === 'police') {
      userData = await PoliceUser.findById(decoded.userId).select('-password');
      if (!userData || !userData.isActive) {
        res.status(401).json({
          success: false,
          message: 'Invalid token. Police user not found or inactive.',
          error: 'USER_NOT_FOUND'
        });
        return;
      }
    } else {
      res.status(401).json({
        success: false,
        message: 'Invalid user type in token.',
        error: 'INVALID_USER_TYPE'
      });
      return;
    }

    // Add user information to request object
    req.user = {
      userId: decoded.userId,
      userType: decoded.userType,
      email: decoded.email,
      role: decoded.role,
      userData: userData
    };

    next();
  } catch (error) {
    if (error instanceof Error) {
      if (error.message === 'Invalid token' || error.message === 'Token verification failed') {
        res.status(401).json({
          success: false,
          message: 'Invalid token.',
          error: 'INVALID_TOKEN'
        });
        return;
      }
      if (error.message === 'Token expired') {
        res.status(401).json({
          success: false,
          message: 'Token expired. Please login again.',
          error: 'TOKEN_EXPIRED'
        });
        return;
      }
    }

    res.status(500).json({
      success: false,
      message: 'Authentication failed.',
      error: 'AUTH_ERROR'
    });
  }
};

/**
 * Middleware to ensure user is a tourist
 */
export const requireTourist = (req: Request, res: Response, next: NextFunction): void => {
  if (!req.user) {
    res.status(401).json({
      success: false,
      message: 'Authentication required.',
      error: 'AUTH_REQUIRED'
    });
    return;
  }

  if (req.user.userType !== 'tourist') {
    res.status(403).json({
      success: false,
      message: 'Access denied. Tourist access required.',
      error: 'INSUFFICIENT_PERMISSIONS'
    });
    return;
  }

  next();
};

/**
 * Middleware to ensure user is a police officer
 */
export const requirePolice = (req: Request, res: Response, next: NextFunction): void => {
  if (!req.user) {
    res.status(401).json({
      success: false,
      message: 'Authentication required.',
      error: 'AUTH_REQUIRED'
    });
    return;
  }

  if (req.user.userType !== 'police') {
    res.status(403).json({
      success: false,
      message: 'Access denied. Police access required.',
      error: 'INSUFFICIENT_PERMISSIONS'
    });
    return;
  }

  next();
};

/**
 * Middleware to check specific police role permissions
 */
export const requirePoliceRole = (allowedRoles: string[]) => {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (!req.user) {
      res.status(401).json({
        success: false,
        message: 'Authentication required.',
        error: 'AUTH_REQUIRED'
      });
      return;
    }

    if (req.user.userType !== 'police') {
      res.status(403).json({
        success: false,
        message: 'Access denied. Police access required.',
        error: 'INSUFFICIENT_PERMISSIONS'
      });
      return;
    }

    if (!req.user.role || !allowedRoles.includes(req.user.role)) {
      res.status(403).json({
        success: false,
        message: `Access denied. Required roles: ${allowedRoles.join(', ')}`,
        error: 'INSUFFICIENT_ROLE'
      });
      return;
    }

    next();
  };
};

/**
 * Middleware to check specific permissions
 */
export const requirePermission = (permission: string) => {
  return async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    if (!req.user) {
      res.status(401).json({
        success: false,
        message: 'Authentication required.',
        error: 'AUTH_REQUIRED'
      });
      return;
    }

    if (req.user.userType !== 'police') {
      res.status(403).json({
        success: false,
        message: 'Access denied. Police access required.',
        error: 'INSUFFICIENT_PERMISSIONS'
      });
      return;
    }

    try {
      const policeUser = await PoliceUser.findById(req.user.userId);
      if (!policeUser) {
        res.status(404).json({
          success: false,
          message: 'Police user not found.',
          error: 'USER_NOT_FOUND'
        });
        return;
      }

      // Check if user has the required permission
      const hasPermission = policeUser.permissions.includes(permission) || 
                           policeUser.permissions.includes('system_admin');

      if (!hasPermission) {
        res.status(403).json({
          success: false,
          message: `Access denied. Required permission: ${permission}`,
          error: 'INSUFFICIENT_PERMISSIONS'
        });
        return;
      }

      next();
    } catch (error) {
      res.status(500).json({
        success: false,
        message: 'Permission check failed.',
        error: 'PERMISSION_CHECK_ERROR'
      });
    }
  };
};

/**
 * Middleware to allow access to either user type
 */
export const requireAnyUser = (req: Request, res: Response, next: NextFunction): void => {
  if (!req.user) {
    res.status(401).json({
      success: false,
      message: 'Authentication required.',
      error: 'AUTH_REQUIRED'
    });
    return;
  }

  next();
};

/**
 * Optional authentication - doesn't fail if no token provided
 */
export const optionalAuth = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const authHeader = req.headers.authorization;
    const token = extractTokenFromHeader(authHeader);

    if (!token) {
      // No token provided, continue without authentication
      next();
      return;
    }

    // If token is provided, verify it
    const decoded: JWTPayload = verifyToken(token);

    // Fetch user data
    let userData;
    if (decoded.userType === 'tourist') {
      userData = await User.findById(decoded.userId).select('-password');
    } else if (decoded.userType === 'police') {
      userData = await PoliceUser.findById(decoded.userId).select('-password');
    }

    if (userData) {
      req.user = {
        userId: decoded.userId,
        userType: decoded.userType,
        email: decoded.email,
        role: decoded.role,
        userData: userData
      };
    }

    next();
  } catch (error) {
    // If token verification fails, continue without authentication
    next();
  }
};