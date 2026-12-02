import 'dotenv/config';
import bcrypt from "bcryptjs";
import User from "../models/User.js";
import jwt from 'jsonwebtoken';

export async function register(req, res) {
    try{
        const { name, email, password} = req.body ?? {};
        
        const missing = Object.entries({ name, email, password })
        .filter(([, value]) => typeof value !== 'string' || !value.trim())
        .map(([key]) => key);

        if (missing.length > 0) {
            return res.status(400).json({ error: `Faltan campos requeridos: ${missing.join(', ')}` });
        }

        if (password.length < 8) {
            return res.status(400).json({ error: 'La contraseña debe tener 8 caracteres como mínimo'});
        }

        if (Buffer.byteLength(password, 'utf8') > 72) {
            return res.status(400).json({ error: 'La contraseña es demasiado larga' });
        }

        const normalizedName = name.trim();
        const normalizedEmail = email.toLowerCase().trim();

        const password_hash = await bcrypt.hash(password, 10);

        const user = await User.create({
            name: normalizedName,
            email: normalizedEmail,
            password_hash
        });

        return res.status(201).json({
            id: user.id, 
            name: user.name,
            email: user.email,
            created_at: user.created_at
        });
    } catch(error){
        if (error.name === 'SequelizeUniqueConstraintError') { //Esto ya verifica que el email sea unico
            return res.status(409).json({ error: 'Ya existe un usuario con ese mail' }); 
        }
        console.error('Error al crear usuario:', error);
        return res.status(500).json({ error: 'Error interno al registrar el usuario'});
    }
}

export async function login(req, res) {
    try {
        const { email, password } = req.body ?? {}

        const missing = Object.entries({ email, password })
        .filter(([, value]) => typeof value !== 'string' || !value.trim())
        .map(([key]) => key);

        if (missing.length > 0) {
            return res.status(400).json({ error: `Faltan campos requeridos: ${missing.join(', ')}` });
        }

        if (Buffer.byteLength(password, 'utf8') > 72) {
            return res.status(401).json({ error: 'Credenciales inválidas' });
        }

        const normalizedEmail = email.toLowerCase().trim();

        const user = await User.findOne({ where: {email: normalizedEmail}});

        const isValidPassword = user
        ? await bcrypt.compare(password, user.password_hash)
        : false;

        if(!user || !isValidPassword) {
            return res.status(401).json({ error: 'Credenciales inválidas'});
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

    } catch (error) {
        console.error('Error al iniciar sesión:', error);
        return res.status(500).json({ error: 'Error interno al iniciar sesión'});
    }
}

export async function me(req, res) {
    try {
        const user = await User.findByPk(req.user.id, {
            attributes: ['id', 'name' ,'email', 'created_at']
        });

        if (!user){
            return res.status(401).json({ error: 'No autorizado'})
        }

        return res.status(200).json(user)
    } catch (error) {
        console.error('Error al obtener usuario:', error);
        return res.status(500).json({ error: 'Error interno al obtener el usuario' });
    }
}