import jwt from 'jsonwebtoken'
import { AppError } from '../utils/AppError.js';

export function requireAuth(req, res, next) { 
    const authHeader = req.headers.authorization;
    const parts = typeof authHeader === 'string' ? authHeader.split(' ') : [];    
    if (parts.length !== 2 || parts[0] !== 'Bearer' || !parts[1]) {
        return next(AppError.unauthorized('Token requerido'));
    }
    const token = parts[1];

    try {
        const payload = jwt.verify(token, process.env.JWT_SECRET, { algorithms: ['HS256'] });

        if(!payload.sub){
            return next(AppError.unauthorized('Token inválido'));
        }

        req.user = { id: payload.sub };

        return next();
    } catch (error) {
        if (error.name === 'TokenExpiredError' || error.name === 'JsonWebTokenError') {
            return next(AppError.unauthorized('Token inválido o expirado'));
        }
        return next(error);
    }
} 