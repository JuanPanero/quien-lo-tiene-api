import { Op } from "sequelize";
import { Item } from "../models/index.js";
import { AppError } from "../utils/AppError.js";

export function serializeItem(item){
    return{
        id: item.id,
        name: item.name,
        category: item.category,
        notes: item.notes,
        created_at: item.created_at,
        updated_at: item.updated_at
    }
}

export async function listItems(userId, { search, category} = {}) {
    const where = {user_id: userId};

    if (category) {
        where.category = { [Op.iLike]: category };
    }

    if (search) {
        where[Op.or] = [
            { name: { [Op.iLike]: `%${search}%`} },
            { category: { [Op.iLike]: `%${search}%`} },
            { notes: { [Op.iLike]: `%${search}%` } },
        ];
    }

    const items = await Item.findAll({
        where,
        order: [['name', 'ASC'], ['id', 'ASC']],
    });

    return items.map(serializeItem);
}

export async function getItemById(userId, itemId) {
    const item = await Item.findOne({
        where: { id: itemId, user_id: userId }
    });

    if(!item) {
        throw AppError.notFound('Item no encontrado', 'ITEM_NOT_FOUND');
    }

    return serializeItem(item);    
}

export async function createItem(userId, { name, category, notes = null }) {
    const item = await Item.create({
        user_id: userId,
        name,
        category,
        notes
    })

    return serializeItem(item)
}

export async function updateItem(userId, itemId, data) {
    const item = await Item.findOne({
        where: { id: itemId, user_id: userId }
    });

    if(!item) {
        throw AppError.notFound('Item no encontrado', 'ITEM_NOT_FOUND');
    }

    const updates = {};
    if(data.name !== undefined) updates.name = data.name;
    if(data.category !== undefined) updates.category = data.category;
    if(data.notes !== undefined) updates.notes = data.notes;

    await item.update(updates);

    return serializeItem(item);
}

export async function deleteItem(userId, itemId) {
    const item = await Item.findOne({
        where: { id: itemId, user_id: userId }
    });
    
    if(!item) {
        throw AppError.notFound('Item no encontrado', 'ITEM_NOT_FOUND');
    }

    try {
        await item.destroy();
    } catch (error) {
        if (error.name === 'SequelizeForeignKeyConstraintError') {
            throw AppError.conflict(
                'No se puede eliminar un item con préstamos asociados',
                'ITEM_HAS_LOANS'
            );
        }
        throw error;
    }
}