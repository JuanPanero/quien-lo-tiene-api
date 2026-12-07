import * as contactService from "../services/contact.service.js";

export async function listContacts(req, res) {
    const contacts = await contactService.listContacts(req.user.id, req.validated.query);
    return res.status(200).json(contacts);
}

export async function getContactById(req, res) {
    const contact = await contactService.getContactById(req.user.id, req.validated.params.id);
    return res.status(200).json(contact);
}

export async function createContact(req, res) {
    const contact = await contactService.createContact(req.user.id, req.validated.body);
    return res.status(201).json(contact);
}

export async function updateContact(req, res) {
    const contact = await contactService.updateContact(
        req.user.id,
        req.validated.params.id,
        req.validated.body
    );
    return res.status(200).json(contact);
}

export async function deleteContact(req, res) {
    await contactService.deleteContact(req.user.id, req.validated.params.id);
    return res.status(204).send();
}