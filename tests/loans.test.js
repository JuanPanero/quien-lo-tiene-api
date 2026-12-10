import { describe, it, expect, beforeEach, afterAll } from 'vitest';
import request from 'supertest';
import app from '../src/app.js';
import sequelize from '../src/db.js';
import { cleanDatabase, createAuthenticatedUser } from './helpers.js';
import { Contact, Item, Loan } from '../src/models/index.js';

async function createItemAndContact(userId, itemOverrides = {}, contactOverrides = {}) {
    const item = await Item.create({
        user_id: userId,
        name: 'Taladro Bosch',
        category: 'Herramientas',
        ...itemOverrides,
    });
    const contact = await Contact.create({
        user_id: userId,
        name: 'Ana',
        email: 'ana@test.com',
        phone: '1122334455',
        ...contactOverrides,
    });
    return { item, contact };
}

beforeEach(async () => {
    await cleanDatabase();
});

afterAll(async () => {
    await sequelize.close();
});

describe('Autenticación en /loans', () => {
    it('debería devolver 401 si no se envía token', async () => {
        const res = await request(app).get('/loans');

        expect(res.status).toBe(401);
        expect(res.body.code).toBe('UNAUTHORIZED');
    });
});

describe('POST /loans', () => {
    it('debería crear un préstamo válido e incluir item y contact', async () => {
        const { user, token } = await createAuthenticatedUser();
        const { item, contact } = await createItemAndContact(user.id);

        const res = await request(app)
            .post('/loans')
            .set('Authorization', `Bearer ${token}`)
            .send({
                item_id: item.id,
                contact_id: contact.id,
                due_date: '2026-12-20T12:00:00.000Z',
            });

        expect(res.status).toBe(201);
        expect(res.body.id).toEqual(expect.any(Number));
        expect(res.body.item_id).toBe(item.id);
        expect(res.body.contact_id).toBe(contact.id);
        expect(res.body.status).toBe('active');
        expect(res.body.returned_at).toBeNull();
        expect(res.body.confirm_token).toBeUndefined();
        expect(res.body.item).toEqual({
            id: item.id,
            name: 'Taladro Bosch',
            category: 'Herramientas',
        });
        expect(res.body.contact).toEqual({
            id: contact.id,
            name: 'Ana',
            email: 'ana@test.com',
            phone: '1122334455',
        });
    });

    it('debería devolver 409 si el ítem ya tiene un préstamo activo', async () => {
        const { user, token } = await createAuthenticatedUser();
        const { item, contact } = await createItemAndContact(user.id);

        const first = await request(app)
            .post('/loans')
            .set('Authorization', `Bearer ${token}`)
            .send({
                item_id: item.id,
                contact_id: contact.id,
                due_date: '2026-12-20T12:00:00.000Z',
            });
        expect(first.status).toBe(201);

        const second = await request(app)
            .post('/loans')
            .set('Authorization', `Bearer ${token}`)
            .send({
                item_id: item.id,
                contact_id: contact.id,
                due_date: '2026-12-25T12:00:00.000Z',
            });

        expect(second.status).toBe(409);
        expect(second.body.code).toBe('ITEM_ALREADY_LOANED');
    });

    it('debería devolver 409 si el ítem tiene un préstamo vencido (overdue)', async () => {
        const { user, token } = await createAuthenticatedUser();
        const { item, contact } = await createItemAndContact(user.id);

        await Loan.create({
            item_id: item.id,
            contact_id: contact.id,
            due_date: new Date('2026-12-01T12:00:00.000Z'),
            status: 'overdue',
        });

        const res = await request(app)
            .post('/loans')
            .set('Authorization', `Bearer ${token}`)
            .send({
                item_id: item.id,
                contact_id: contact.id,
                due_date: '2026-12-25T12:00:00.000Z',
            });

        expect(res.status).toBe(409);
        expect(res.body.code).toBe('ITEM_ALREADY_LOANED');
    });

    it('debería permitir volver a prestar un ítem cuyo préstamo anterior ya fue devuelto', async () => {
        const { user, token } = await createAuthenticatedUser();
        const { item, contact } = await createItemAndContact(user.id);

        const first = await request(app)
            .post('/loans')
            .set('Authorization', `Bearer ${token}`)
            .send({
                item_id: item.id,
                contact_id: contact.id,
                due_date: '2026-12-20T12:00:00.000Z',
            });
        expect(first.status).toBe(201);

        const returned = await request(app)
            .patch(`/loans/${first.body.id}/return`)
            .set('Authorization', `Bearer ${token}`);
        expect(returned.status).toBe(200);

        const second = await request(app)
            .post('/loans')
            .set('Authorization', `Bearer ${token}`)
            .send({
                item_id: item.id,
                contact_id: contact.id,
                due_date: '2026-12-28T12:00:00.000Z',
            });

        expect(second.status).toBe(201);
        expect(second.body.status).toBe('active');
    });

    it('debería devolver 404 si el item no existe o pertenece a otro usuario', async () => {
        const user1 = await createAuthenticatedUser();
        const user2 = await createAuthenticatedUser({ email: 'otro@test.com' });
        const { contact: contact1 } = await createItemAndContact(user1.user.id);
        const { item: item2 } = await createItemAndContact(user2.user.id);

        const resNotFound = await request(app)
            .post('/loans')
            .set('Authorization', `Bearer ${user1.token}`)
            .send({
                item_id: 9999,
                contact_id: contact1.id,
                due_date: '2026-12-20T12:00:00.000Z',
            });
        expect(resNotFound.status).toBe(404);
        expect(resNotFound.body.code).toBe('ITEM_NOT_FOUND');

        const resOtherUser = await request(app)
            .post('/loans')
            .set('Authorization', `Bearer ${user1.token}`)
            .send({
                item_id: item2.id,
                contact_id: contact1.id,
                due_date: '2026-12-20T12:00:00.000Z',
            });
        expect(resOtherUser.status).toBe(404);
        expect(resOtherUser.body.code).toBe('ITEM_NOT_FOUND');
    });

    it('debería devolver 404 si el contact no existe o pertenece a otro usuario', async () => {
        const user1 = await createAuthenticatedUser();
        const user2 = await createAuthenticatedUser({ email: 'otro@test.com' });
        const { item: item1 } = await createItemAndContact(user1.user.id);
        const { contact: contact2 } = await createItemAndContact(user2.user.id);

        const resNotFound = await request(app)
            .post('/loans')
            .set('Authorization', `Bearer ${user1.token}`)
            .send({
                item_id: item1.id,
                contact_id: 9999,
                due_date: '2026-12-20T12:00:00.000Z',
            });
        expect(resNotFound.status).toBe(404);
        expect(resNotFound.body.code).toBe('CONTACT_NOT_FOUND');

        const resOtherUser = await request(app)
            .post('/loans')
            .set('Authorization', `Bearer ${user1.token}`)
            .send({
                item_id: item1.id,
                contact_id: contact2.id,
                due_date: '2026-12-20T12:00:00.000Z',
            });
        expect(resOtherUser.status).toBe(404);
        expect(resOtherUser.body.code).toBe('CONTACT_NOT_FOUND');
    });

    it('debería devolver 400 si due_date es anterior a loan_date o la fecha es inválida', async () => {
        const { user, token } = await createAuthenticatedUser();
        const { item, contact } = await createItemAndContact(user.id);

        const resOrder = await request(app)
            .post('/loans')
            .set('Authorization', `Bearer ${token}`)
            .send({
                item_id: item.id,
                contact_id: contact.id,
                loan_date: '2026-12-20T12:00:00.000Z',
                due_date: '2026-12-10T12:00:00.000Z',
            });
        expect(resOrder.status).toBe(400);
        expect(resOrder.body.code).toBe('VALIDATION_ERROR');

        const resInvalid = await request(app)
            .post('/loans')
            .set('Authorization', `Bearer ${token}`)
            .send({
                item_id: item.id,
                contact_id: contact.id,
                due_date: 'no-es-una-fecha',
            });
        expect(resInvalid.status).toBe(400);
        expect(resInvalid.body.code).toBe('VALIDATION_ERROR');
    });
});

describe('GET /loans', () => {
    it('debería listar solo los préstamos del usuario autenticado ordenados por due_date', async () => {
        const user1 = await createAuthenticatedUser();
        const user2 = await createAuthenticatedUser({ email: 'otro@test.com' });

        const { item: item1A, contact: contact1 } = await createItemAndContact(user1.user.id, { name: 'Taladro' });
        const item1B = await Item.create({ user_id: user1.user.id, name: 'Amoladora', category: 'Herramientas' });
        const { item: item2, contact: contact2 } = await createItemAndContact(user2.user.id, { name: 'Clean Code', category: 'Libros' });

        await request(app)
            .post('/loans')
            .set('Authorization', `Bearer ${user1.token}`)
            .send({ item_id: item1A.id, contact_id: contact1.id, due_date: '2026-12-25T12:00:00.000Z' });
        await request(app)
            .post('/loans')
            .set('Authorization', `Bearer ${user1.token}`)
            .send({ item_id: item1B.id, contact_id: contact1.id, due_date: '2026-12-15T12:00:00.000Z' });
        await request(app)
            .post('/loans')
            .set('Authorization', `Bearer ${user2.token}`)
            .send({ item_id: item2.id, contact_id: contact2.id, due_date: '2026-12-12T12:00:00.000Z' });

        const res = await request(app)
            .get('/loans')
            .set('Authorization', `Bearer ${user1.token}`);

        expect(res.status).toBe(200);
        expect(res.body).toHaveLength(2);
        expect(res.body[0].item.name).toBe('Amoladora');
        expect(res.body[1].item.name).toBe('Taladro');
    });

    it('debería filtrar préstamos por status (active, returned, overdue)', async () => {
        const { user, token } = await createAuthenticatedUser();
        const { item: itemActive, contact } = await createItemAndContact(user.id, { name: 'Activo' });
        const itemReturned = await Item.create({ user_id: user.id, name: 'Devuelto', category: 'Herramientas' });
        const itemOverdue = await Item.create({ user_id: user.id, name: 'Vencido', category: 'Herramientas' });

        await Loan.create({
            item_id: itemActive.id,
            contact_id: contact.id,
            due_date: new Date('2026-12-20T12:00:00.000Z'),
            status: 'active',
        });
        await Loan.create({
            item_id: itemReturned.id,
            contact_id: contact.id,
            due_date: new Date('2026-12-15T12:00:00.000Z'),
            returned_at: new Date('2026-12-14T12:00:00.000Z'),
            status: 'returned',
        });
        await Loan.create({
            item_id: itemOverdue.id,
            contact_id: contact.id,
            due_date: new Date('2026-12-01T12:00:00.000Z'),
            status: 'overdue',
        });

        const resActive = await request(app)
            .get('/loans')
            .query({ status: 'active' })
            .set('Authorization', `Bearer ${token}`);
        expect(resActive.status).toBe(200);
        expect(resActive.body).toHaveLength(1);
        expect(resActive.body[0].item.name).toBe('Activo');

        const resReturned = await request(app)
            .get('/loans')
            .query({ status: 'returned' })
            .set('Authorization', `Bearer ${token}`);
        expect(resReturned.status).toBe(200);
        expect(resReturned.body).toHaveLength(1);
        expect(resReturned.body[0].item.name).toBe('Devuelto');

        const resOverdue = await request(app)
            .get('/loans')
            .query({ status: 'overdue' })
            .set('Authorization', `Bearer ${token}`);
        expect(resOverdue.status).toBe(200);
        expect(resOverdue.body).toHaveLength(1);
        expect(resOverdue.body[0].item.name).toBe('Vencido');
    });

    it('debería devolver 400 si el status del query es inválido', async () => {
        const { token } = await createAuthenticatedUser();

        const res = await request(app)
            .get('/loans')
            .query({ status: 'invalido' })
            .set('Authorization', `Bearer ${token}`);

        expect(res.status).toBe(400);
        expect(res.body.code).toBe('VALIDATION_ERROR');
    });
});

describe('GET /loans/:id', () => {
    it('debería devolver un préstamo propio por id', async () => {
        const { user, token } = await createAuthenticatedUser();
        const { item, contact } = await createItemAndContact(user.id);

        const created = await request(app)
            .post('/loans')
            .set('Authorization', `Bearer ${token}`)
            .send({ item_id: item.id, contact_id: contact.id, due_date: '2026-12-20T12:00:00.000Z' });

        const res = await request(app)
            .get(`/loans/${created.body.id}`)
            .set('Authorization', `Bearer ${token}`);

        expect(res.status).toBe(200);
        expect(res.body.id).toBe(created.body.id);
        expect(res.body.item.name).toBe('Taladro Bosch');
        expect(res.body.contact.name).toBe('Ana');
    });

    it('debería devolver 404 si el préstamo no existe o pertenece a otro usuario', async () => {
        const user1 = await createAuthenticatedUser();
        const user2 = await createAuthenticatedUser({ email: 'otro@test.com' });
        const { item, contact } = await createItemAndContact(user1.user.id);

        const created = await request(app)
            .post('/loans')
            .set('Authorization', `Bearer ${user1.token}`)
            .send({ item_id: item.id, contact_id: contact.id, due_date: '2026-12-20T12:00:00.000Z' });

        const resNotFound = await request(app)
            .get('/loans/9999')
            .set('Authorization', `Bearer ${user1.token}`);
        expect(resNotFound.status).toBe(404);
        expect(resNotFound.body.code).toBe('LOAN_NOT_FOUND');

        const resOtherUser = await request(app)
            .get(`/loans/${created.body.id}`)
            .set('Authorization', `Bearer ${user2.token}`);
        expect(resOtherUser.status).toBe(404);
        expect(resOtherUser.body.code).toBe('LOAN_NOT_FOUND');
    });

    it('debería devolver 400 si el id no es válido', async () => {
        const { token } = await createAuthenticatedUser();

        const res = await request(app)
            .get('/loans/abc')
            .set('Authorization', `Bearer ${token}`);

        expect(res.status).toBe(400);
        expect(res.body.code).toBe('VALIDATION_ERROR');
    });
});

describe('PATCH /loans/:id/return', () => {
    it('debería marcar un préstamo propio como devuelto', async () => {
        const { user, token } = await createAuthenticatedUser();
        const { item, contact } = await createItemAndContact(user.id);

        const created = await request(app)
            .post('/loans')
            .set('Authorization', `Bearer ${token}`)
            .send({ item_id: item.id, contact_id: contact.id, due_date: '2026-12-20T12:00:00.000Z' });

        const res = await request(app)
            .patch(`/loans/${created.body.id}/return`)
            .set('Authorization', `Bearer ${token}`);

        expect(res.status).toBe(200);
        expect(res.body.status).toBe('returned');
        expect(res.body.returned_at).not.toBeNull();
    });

    it('debería devolver 409 si el préstamo ya fue devuelto', async () => {
        const { user, token } = await createAuthenticatedUser();
        const { item, contact } = await createItemAndContact(user.id);

        const created = await request(app)
            .post('/loans')
            .set('Authorization', `Bearer ${token}`)
            .send({ item_id: item.id, contact_id: contact.id, due_date: '2026-12-20T12:00:00.000Z' });

        const firstReturn = await request(app)
            .patch(`/loans/${created.body.id}/return`)
            .set('Authorization', `Bearer ${token}`);
        expect(firstReturn.status).toBe(200);

        const secondReturn = await request(app)
            .patch(`/loans/${created.body.id}/return`)
            .set('Authorization', `Bearer ${token}`);
        expect(secondReturn.status).toBe(409);
        expect(secondReturn.body.code).toBe('LOAN_ALREADY_RETURNED');
    });

    it('debería devolver 404 si el préstamo no existe o pertenece a otro usuario', async () => {
        const user1 = await createAuthenticatedUser();
        const user2 = await createAuthenticatedUser({ email: 'otro@test.com' });
        const { item, contact } = await createItemAndContact(user1.user.id);

        const created = await request(app)
            .post('/loans')
            .set('Authorization', `Bearer ${user1.token}`)
            .send({ item_id: item.id, contact_id: contact.id, due_date: '2026-12-20T12:00:00.000Z' });

        const resNotFound = await request(app)
            .patch('/loans/9999/return')
            .set('Authorization', `Bearer ${user1.token}`);
        expect(resNotFound.status).toBe(404);
        expect(resNotFound.body.code).toBe('LOAN_NOT_FOUND');

        const resOtherUser = await request(app)
            .patch(`/loans/${created.body.id}/return`)
            .set('Authorization', `Bearer ${user2.token}`);
        expect(resOtherUser.status).toBe(404);
        expect(resOtherUser.body.code).toBe('LOAN_NOT_FOUND');
    });
});
