import { z } from "zod";

const emptyStringToNull = (val) =>
    typeof val === 'string' && val.trim() === '' ? null : val;

const emptyStringToUndefined = (val) =>
    typeof val === 'string' && val.trim() === '' ? undefined : val;

const optionalNotes = z.preprocess(
        emptyStringToNull,
        z
            .string('Las notas deben ser un texto')
            .trim()
            .max(1000, 'Las notas son demasiado largas')
            .nullable()
            .optional()
    );

export const itemIdParamsSchema = z.object({
    id: z.coerce
        .number('El id debe ser un número')
        .int('El id debe ser un número entero')
        .positive('El id debe ser un entero positivo'),
});

export const listItemsQuerySchema = z.object({
    search: z.preprocess(
        emptyStringToUndefined,
        z
            .string('La búsqueda debe ser un texto')
            .trim()
            .min(1)
            .max(100, 'La búsqueda es demasiado larga')
            .optional()
    ),
    category: z.preprocess(
        emptyStringToUndefined,
        z
            .string('La categoría debe ser un texto')
            .trim()
            .min(1, 'La categoría no puede estar vacío')
            .max(100, 'La categoría es demasiado larga')
            .optional()
    ),
});

export const createItemSchema = z.object({
    name: z
        .string('El nombre es requerido')
        .trim()
        .min(1, 'El nombre no puede estar vacío')
        .max(255, 'El nombre es demasiado largo'),
    category: z
        .string('La categoría debe ser un texto')
        .trim()
        .min(1, 'La categoría no puede estar vacío')
        .max(100, 'La categoría es demasiado largo'),
    notes: optionalNotes
});

export const updateItemSchema = z
    .object({
        name: z
            .string('El nombre es requerido')
            .trim()
            .min(1, 'El nombre no puede estar vacío')
            .max(255, 'El nombre es demasiado largo')
            .optional(),
        category: z
            .string('La categoría debe ser un texto')
            .trim()
            .min(1, 'La categoría no puede estar vacío')
            .max(100, 'La categoría es demasiado largo')
            .optional(),
        notes: optionalNotes
    })
    .refine(
        (data) => Object.values(data).some((v) => v !== undefined),
        'Debe enviar al menos un campo para actualizar'
);