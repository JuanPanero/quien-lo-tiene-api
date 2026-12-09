import { Router } from "express";
import {
    listItems,
    getItemById,
    createItem,
    updateItem,
    deleteItem,
} from "../controllers/item.controller.js";
import { requireAuth } from "../middlewares/auth.middleware.js";
import { validate } from "../middlewares/validate.middleware.js";
import {
    itemIdParamsSchema,
    listItemsQuerySchema,
    createItemSchema,
    updateItemSchema,
} from "../schemas/item.schema.js";

const router = Router();

router.use(requireAuth)

router.get('/', validate({ query: listItemsQuerySchema }), listItems);
router.get('/:id', validate( { params: itemIdParamsSchema }), getItemById);
router.post('/', validate({ body: createItemSchema }), createItem);
router.patch('/:id', validate({ params: itemIdParamsSchema, body: updateItemSchema }), updateItem);
router.delete('/:id', validate({ params: itemIdParamsSchema }), deleteItem);

export default router;