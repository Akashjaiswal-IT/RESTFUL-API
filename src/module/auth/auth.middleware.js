import ApiError from '../../common/utils/api-error.js';
import { verifyAccessToken } from '../../common/utils/jwt.utils.js';
import User from './auth.model.js';

const authenticate = async (req, res, next) => {
    let token = null;

    if (req.headers.authorization && req.headers.authorization.startsWith("Bearer "))
        token = req.headers.authorization.split(" ")[1];

    if (!token) return next(ApiError.unauthorized("No token provided"));

    const decoded = verifyAccessToken(token);
    const user = await User.findById(decoded.id);
    if (!user) 
        return next(ApiError.unauthorized("User not found"));
    

    req.user = {
        id: user._id,
        role: user.role,
        name: user.name,
        email: user.email,
    };
    next();
}

const authorize = (roles = []) => {
    if (typeof roles === "string") roles = [roles];

    return (req, res, next) => {
        if (!roles.includes(req.user.role)) {
            return next(ApiError.forbidden("You do not have permission to perform this action"));
        }
        next();
    }
}

export { authenticate, authorize };