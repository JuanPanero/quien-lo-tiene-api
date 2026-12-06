import { z } from "zod";
import { AppError } from "../utils/AppError.js";

export function errorHandler(err, req, res, next) {
    if (err instanceof z.ZodError) {
        const details = err.issues.map((issue) => ({
            field: issue.path.slice(1).join('.') || issue.path.join('.'),
            message: issue.message,
        }));

        return res.status(400).json({
            error: 'Datos inválidos',
            code: 'VALIDATION_ERROR',
            details,
        });
    }

    if (err instanceof AppError) {
        return res.status(err.statusCode).json({
            error: err.message,
            ...(err.code && { code: err.code }),
        });
    }

    if (err.name === 'SequelizeUniqueConstraintError') {
        return res.status(409).json({
          error: 'El recurso ya existe o viola una restricción única',
          code: 'UNIQUE_CONSTRAINT',
        });
    }

    if (err.type === 'entity.parse.failed') {
        return res.status(400).json({
            error: 'El cuerpo de la petición no es un JSON válido',
            code: 'INVALID_JSON',
    });
    }

    console.error('Error no controlado:', err);
    return res.status(500).json({
        error: 'Error interno del servidor',
        code: 'INTERNAL_ERROR',
    });
}