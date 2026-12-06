import { z } from "zod";

const emptyStringToNull = (val) =>
    typeof val === 'string' && val.trim() === '' ? null : val;

const optionalEmail = z.preprocess(
    emptyStringToNull,
    z
        .string('El email debe ser un texto')
        .trim()
        .toLowerCase()
        .pipe(z.email('El formato del email es inválido'))
        .nullable()
        .optional()
);

const optionalPhone = z.preprocess(
    emptyStringToNull,
    z
        .string('El teléfono debe ser un texto')
        .trim()
        .max(50, 'El teléfono es demasiado largo')
        .nullable()
        .optional()
);

export const contactIdParamsSchema = z.object({
    id: z.coerce
        .number('El id debe ser un número')
        .int('El id debe ser un número entero')
        .positive('El id debe ser un entero positivo'),
});

export const listContactsQuerySchema = z.object({
    search: z
        .string()
        .trim()
        .min(1)
        .max(100)
        .optional(),
});

export const createContactSchema = z.object({
    name: z 
        .string('El nombre es requerido')
        .trim()
        .min(1, 'El nombre no puede estar vacío')
        .max(255, 'El nombre es demasiado largo'),

    email: optionalEmail,

    phone: optionalPhone,
});

export const updateContactSchema = z
    .object({
        name: z
            .string('El nombre debe ser un texto')
            .trim()
            .min(1, 'El nombre no puede estar vacío')
            .max(255, 'El nombre es demasiado largo')
            .optional(),
        email: optionalEmail,
        phone: optionalPhone,
    })
    .refine(
        (data) => Object.keys(data).length > 0,
        'Debe enviar al menos un campo para actualizar'
);