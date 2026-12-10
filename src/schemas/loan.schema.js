import { z } from "zod";

const emptyStringToUndefined = (val) =>
    typeof val === 'string' && val.trim() === '' ? undefined : val;

const dateField = (requiredMsg) =>
    z
        .string(requiredMsg)
        .trim()
        .min(1, requiredMsg)
        .refine((val) => !Number.isNaN(Date.parse(val)), 'La fecha no es válida')
        .transform((val) => new Date(val));

export const loanIdParamsSchema = z.object({
    id: z.coerce
        .number('El id debe ser un número')
        .int('El id debe ser un número entero')
        .positive('El id debe ser un entero positivo'),
});

export const listLoansQuerySchema = z.object({
    status: z.preprocess(
        emptyStringToUndefined,
        z.enum(['active', 'returned', 'overdue'], 'El estado debe ser active, returned u overdue').optional()
    ),
});

export const createLoanSchema = z
    .object({
        item_id: z
            .number('El item_id es requerido')
            .int('El item_id debe ser un número entero')
            .positive('El item_id debe ser un entero positivo'),
        contact_id: z
            .number('El contact_id es requerido')
            .int('El contact_id debe ser un número entero')
            .positive('El contact_id debe ser un entero positivo'),
        due_date: dateField('La fecha de devolución es requerida'),
        loan_date: z.
            preprocess(emptyStringToUndefined, 
            dateField('La fecha de préstamo es inválida').optional()),
    })
    .refine(
        (data) => !data.loan_date || data.due_date >= data.loan_date,
        {
            message: 'La fecha de devolución no puede ser anterior a la fecha del préstamo',
            path: ['due_date'],
        }
);
