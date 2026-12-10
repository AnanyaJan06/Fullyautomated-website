import { Request, Response, NextFunction } from 'express';
import { verifyJwt, JwtPayload } from '../utils/token';
import { User, UserRole } from '../models/User.model';
import { ApiResponse } from '../utils/ApiResponse';

export interface AuthenticatedRequest extends Request {
  user?: JwtPayload;
}

export const requireAuth = (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): void => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({
      success: false,
      message: 'Authentication required. Please sign in to your Gearup account.',
    });
    return;
  }

  const token = authHeader.slice(7).trim();
  const payload = verifyJwt(token);
  if (!payload) {
    res.status(401).json({
      success: false,
      message: 'Invalid or expired session token. Please sign in again.',
    });
    return;
  }

  req.user = payload;
  next();
};

/** Always mount after requireAuth. Reads current DB roles so role changes apply immediately. */
export const requireRole = (...allowedRoles: UserRole[]) => async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    if (!req.user?.sub) {
      ApiResponse.error(res, 'Authentication required.', 401);
      return;
    }

    const user = await User.findById(req.user.sub).select('role').lean();
    if (!user) {
      ApiResponse.error(res, 'User account not found.', 401);
      return;
    }
    if (!allowedRoles.includes(user.role)) {
      ApiResponse.error(res, 'You do not have permission to perform this action.', 403);
      return;
    }

    req.user.role = user.role;
    next();
  } catch (error) {
    next(error);
  }
};
