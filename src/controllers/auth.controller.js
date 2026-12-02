import bcrypt from "bcryptjs";
import User from "../models/User.js";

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
            return res.status(400).json({ error: 'La contraseña debe tener 8 caracteres como mínimo'})
        }

        const normalizedName = name.trim()
        const normalizedEmail = email.toLowerCase().trim()

        const existing = await User.findOne({
            where: {email: normalizedEmail}
        })

        if(existing){
            return res.status(409).json({ error: 'Ya existe un usuario con ese mail'});
        }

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
        console.error('Error al crear usuario:', error);
        res.status(500).json({ error: 'Error interno al registrar el usuario'})
    }
}