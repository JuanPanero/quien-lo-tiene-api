import { Router } from "express";
import {
    listContacts,
    getContactById,
    createContact,
    updateContact,
    deleteContact,
} from "../controllers/contact.controller.js";
import { requireAuth } from "../middlewares/auth.middleware.js";
import { validate } from "../middlewares/validate.middleware.js";
import {
    contactIdParamsSchema,
    listContactsQuerySchema,
    createContactSchema,
    updateContactSchema,
} from "../schemas/contact.schema.js";

const router = Router();

router.use(requireAuth)

router.get('/', validate({ query: listContactsQuerySchema }), listContacts);
router.get('/:id', validate( { params: contactIdParamsSchema }), getContactById);
router.post('/', validate({ body: createContactSchema }), createContact);
router.patch('/:id', validate({ params: contactIdParamsSchema, body: updateContactSchema }), updateContact);
router.delete('/:id', validate({ params: contactIdParamsSchema }), deleteContact);

export default router;