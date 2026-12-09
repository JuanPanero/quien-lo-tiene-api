import * as itemService from "../services/item.service.js";

export async function listItems(req, res) {
    const items = await itemService.listItems(req.user.id, req.validated.query);
    return res.status(200).json(items);
}

export async function getItemById(req, res) {
    const item = await itemService.getItemById(req.user.id, req.validated.params.id);
    return res.status(200).json(item);
}

export async function createItem(req, res) {
    const item = await itemService.createItem(req.user.id, req.validated.body);
    return res.status(201).json(item);
}

export async function updateItem(req, res) {
    const item = await itemService.updateItem(
        req.user.id,
        req.validated.params.id,
        req.validated.body
    );
    return res.status(200).json(item);
}

export async function deleteItem(req, res) {
    await itemService.deleteItem(req.user.id, req.validated.params.id);
    return res.status(204).send();
}