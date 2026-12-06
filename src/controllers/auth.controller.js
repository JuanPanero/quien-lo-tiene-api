import bcrypt from "bcryptjs";
import { User } from "../models/index.js";
import jwt from 'jsonwebtoken';
import { AppError } from "../utils/AppError.js";

export async function register(req, res) {
    const { name, email, password} = req.body ?? {};
    const password_hash = await bcrypt.hash(password, 10);
    try{        
        const user = await User.create({
            name,
            email,
            password_hash
        });

        return res.status(201).json({
            id: user.id, 
            name: user.name,
            email: user.email,
            created_at: user.created_at
        });
    } catch(error){
        if (error.name === 'SequelizeUniqueConstraintError') {
            throw AppError.conflict('Ya existe un usuario con ese mail', 'EMAIL_ALREADY_EXISTS');
        }
        throw error;
    }
}

export async function login(req, res) {
    const { email, password } = req.body ?? {}

    if (Buffer.byteLength(password, 'utf8') > 72) {
        throw AppError.unauthorized('Credenciales inválidas')
    }

    const user = await User.findOne({ where: { email } });
    
    const isValidPassword = user
    ? await bcrypt.compare(password, user.password_hash)
    : false;

    if(!user || !isValidPassword) {
        throw AppError.unauthorized('Credenciales inválidas')
    }

    const token = jwt.sign(
        { sub: user.id },
        process.env.JWT_SECRET,
        { expiresIn: process.env.JWT_EXPIRES_IN || '7d'}
    )

    return res.status(200).json({
        token,
        user: {
            id: user.id,
            name: user.name,
            email: user.email
        }
    })
    
}

export async function me(req, res) {
    const user = await User.findByPk(req.user.id, {
        attributes: ['id', 'name' ,'email', 'created_at']
    });

    if (!user){
        throw AppError.unauthorized('No autorizado');
    }

    return res.status(200).json(user)

}