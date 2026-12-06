import { z } from 'zod';

export const registerSchema = z.object({
    name: z
        .string('El nombre es requerido')
        .trim()
        .min(1, 'El nombre no puede estar vacío') 
        .max(255, 'El nombre es demasiado largo'),  
    email: z
        .string('El email es requerido')
        .trim()
        .toLowerCase()
        .max(255, 'El email es demasiado largo')  
        .pipe(z.email('El formato del email es inválido')),
    password: z
        .string('La contraseña es requerida')
        .min(8, 'La contraseña debe tener al menos 8 caracteres')
        .refine(
            (val) => Buffer.byteLength(val, 'utf8') <= 72,
            'La contraseña es demasiado larga'
        ),
});

export const loginSchema = z.object({
    email:z
        .string('El email es requerido')
        .trim()
        .toLowerCase()
        .max(255, 'El email es demasiado largo')  
        .pipe(z.email('El formato del email es inválido')),
    password: z
        .string('La contraseña es requerida')
        .min(1, 'La contraseña es requerida')
});