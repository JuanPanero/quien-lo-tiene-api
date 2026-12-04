import { z } from "zod";

export function validate(schemas) {
    const schemaToUse = z.object(schemas);

    return (req, res, next) => {
        const partsToValidate = {}

        if (schemas.params) partsToValidate.params = req.params;
        if (schemas.query) partsToValidate.query = req.query;
        if (schemas.body) partsToValidate.body = req.body ?? {};

        const result = schemaToUse.safeParse(partsToValidate);

        if (!result.success) {
            return next(result.error);
        }

        req.validated = result.data; 
        if ('body' in result.data) {
            req.body = result.data.body;
        }

        return next();
    }
}