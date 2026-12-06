import { Op } from "sequelize";
import { Contact } from "../models/index.js";
import { AppError } from "../utils/AppError.js";

export function serializeContact(contact){
    return{
        id: contact.id,
        name: contact.name,
        email: contact.email,
        phone: contact.phone,
        created_at: contact.created_at,
        updated_at: contact.updated_at
    }
}

export async function listContacts(userId, { search } = {}){
    const where = { user_id: userId };

    if (search) {
        where[Op.or] = [
            { name: { [Op.iLike]: `%${search}%`} },
            { email: { [Op.iLike]: `%${search}%`} },
            { phone: { [Op.iLike]: `%${search}%` } },
        ];
    }

    const contacts = await Contact.findAll({
        where,
        order: [['name', 'ASC'], ['id', 'ASC']],
    });

    return contacts.map(serializeContact);
}

export async function getContactById(userId, contactId){
    const contact = await Contact.findOne({
        where: { id: contactId, user_id: userId }
    });

    if(!contact) {
        throw AppError.notFound('Contacto no encontrado', 'CONTACT_NOT_FOUND');
    }

    return serializeContact(contact);
}

export async function createContact(userId, {name, email = null, phone = null}){
    const contact = await Contact.create({
        user_id: userId,
        name,
        email,
        phone,
    })

    return serializeContact(contact);
}

export async function updateContact(userId, contactId, data) {
    const contact = await Contact.findOne({
        where: { id: contactId, user_id: userId }
    });

    if(!contact) {
        throw AppError.notFound('Contacto no encontrado', 'CONTACT_NOT_FOUND');
    }

    const updates = {};
    if(data.name !== undefined) updates.name = data.name;
    if(data.email !== undefined) updates.email = data.email;
    if(data.phone !== undefined) updates.phone = data.phone;

    await contact.update(updates);

    return serializeContact(contact);
}

export async function deleteContact(userId, contactId) {
    const contact = await Contact.findOne({
        where: { id: contactId, user_id: userId }
    });
    
    if(!contact) {
        throw AppError.notFound('Contacto no encontrado', 'CONTACT_NOT_FOUND');
    }

    try {
        await contact.destroy();
    } catch (error) {
        if (error.name === 'SequelizeForeignKeyConstraintError') {
            throw AppError.conflict(
                'No se puede eliminar un contacto con préstamos asociados',
                'CONTACT_HAS_LOANS'
            );
        }
        throw error;
    }

}
