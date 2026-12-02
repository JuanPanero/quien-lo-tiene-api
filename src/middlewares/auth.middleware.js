import 'dotenv/config';
import jwt from 'jsonwebtoken'

export function requireAuth(req, res, next) { 
    const authHeader = req.headers.authorization;
    const parts = typeof authHeader === 'string' ? authHeader.split(' ') : [];    
    if (parts.length !== 2 || parts[0] !== 'Bearer' || !parts[1]) {
        return res.status(401).json({ error: 'Token requerido' });
    }
    const token = parts[1];

    try {
        const payload = jwt.verify(token, process.env.JWT_SECRET, { algorithms: ['HS256'] });

        if(!payload.sub){
            return res.status(401).json({ error: 'Token inválido'});
        }

        req.user = { id: payload.sub };

        return next();
    } catch (error) {
        if (error.name === 'TokenExpiredError' || error.name === 'JsonWebTokenError') {
            return res.status(401).json({ error: 'Token inválido o expirado' });
        }
        console.error('Error al verificar token:', error);
        return res.status(500).json({ error: 'Error interno de autenticación' });
    }
} 