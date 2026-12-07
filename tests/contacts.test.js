import { describe, it, expect, beforeEach, afterAll } from 'vitest';
import request from 'supertest';
import app from '../src/app.js';
import sequelize from '../src/db.js';
import { cleanDatabase, createAuthenticatedUser } from './helpers.js';
import { Item, Loan } from '../src/models/index.js';

beforeEach(async () => {
    await cleanDatabase();
});

afterAll(async () => {
    await sequelize.close();
});

describe('Autenticación en /contacts', () => {
    it('debería devolver 401 si no se envía', async () => {
        const res = await request(app).get('/contacts');

        expect(res.status).toBe(401);
        expect(res.body.code).toBe('UNAUTHORIZED');
    });
});

describe('POST /contacts', () => {
    it('debería crear un contacto completo y normalizar el email', async () => {
        const { token } = await createAuthenticatedUser();
        const res = await request(app)
            .post('/contacts')
            .set('Authorization', `Bearer ${token}`)
            .send({ name: 'María', email: ' MARIA@Example.com', phone: '1122334455' });

        expect(res.status).toBe(201);
        expect(res.body.id).toEqual(expect.any(Number));
        expect(res.body.name).toBe('María');
        expect(res.body.email).toBe('maria@example.com');
        expect(res.body.phone).toBe('1122334455');
        expect(res.body.user_id).toBeUndefined();
    });

    it('debería convertir email y phone vacíos en null', async () => {
        const { user, token } = await createAuthenticatedUser();
        const res = await request(app)
            .post('/contacts')
            .set('Authorization', `Bearer ${token}`)
            .send({ name: 'María', email: ' ', phone: '' });

        expect(res.status).toBe(201);
        expect(res.body.id).toEqual(expect.any(Number));
        expect(res.body.name).toBe('María');
        expect(res.body.email).toBeNull();
        expect(res.body.phone).toBeNull();
        expect(res.body.user_id).toBeUndefined();
    });

    it('debería devolver 400 si el nombre está vacío', async () => {
        const { user, token } = await createAuthenticatedUser();
        const res = await request(app)
            .post('/contacts')
            .set('Authorization', `Bearer ${token}`)
            .send({ name: '', email: 'maria@example.com', phone: '1122334455' });

        expect(res.status).toBe(400);
        expect(res.body.code).toBe('VALIDATION_ERROR')
    });

    it('debería devolver 400 si el email es inválido', async () => {
        const { user, token } = await createAuthenticatedUser();
        const res = await request(app)
            .post('/contacts')
            .set('Authorization', `Bearer ${token}`)
            .send({ name: 'María', email: 'email_inválido', phone: '1122334455' });

        expect(res.status).toBe(400);
        expect(res.body.code).toBe('VALIDATION_ERROR')
    });
});

describe('GET /contacts', () => {
    it('debería listar solo los contactos del usuario autenticado ordenados por nombre', async () => {
        const user1 = await createAuthenticatedUser();
        const user2 = await createAuthenticatedUser({ email: 'otro@test.com'});

        await request(app)
            .post('/contacts')
            .set('Authorization', `Bearer ${user1.token}`)
            .send({ name: 'Zoe', email: 'zoe@test.com', phone: '1122334455' });
        await request(app)
            .post('/contacts')
            .set('Authorization', `Bearer ${user1.token}`)
            .send({ name: 'Ana', email: 'ana@test.com', phone: '1122334455' });
        await request(app)
            .post('/contacts')
            .set('Authorization', `Bearer ${user2.token}`)
            .send({ name: 'Carlos', email: 'carlos@test.com', phone: '1122334455' });

        const res = await request(app)
            .get('/contacts')
            .set('Authorization', `Bearer ${user1.token}`);

        expect(res.status).toBe(200);
        expect(res.body).toHaveLength(2);
        expect(res.body[0].name ).toBe('Ana');
        expect(res.body[1].name ).toBe('Zoe');
    });

    it('debería listar solo los contactos del usuario autenticado ordenados por busqueda', async () => {
        const { token } = await createAuthenticatedUser();

        await request(app)
            .post('/contacts')
            .set('Authorization', `Bearer ${token}`)
            .send({ name: 'Ana', email: 'ana@test.com', phone: '1122334455' });
        await request(app)
            .post('/contacts')
            .set('Authorization', `Bearer ${token}`)
            .send({ name: 'Carlos', email: 'carlos@test.com', phone: '9988776655' });

        const resByName = await request(app)
            .get('/contacts')
            .query({ search: 'ANA'})
            .set('Authorization', `Bearer ${token}`);
        expect(resByName.status).toBe(200);
        expect(resByName.body).toHaveLength(1);
        expect(resByName.body[0].name).toBe('Ana');

        const resByEmail = await request(app)
            .get('/contacts')
            .query({ search: 'carlos@test.com'})
            .set('Authorization', `Bearer ${token}`);
        expect(resByEmail.status).toBe(200);
        expect(resByEmail.body).toHaveLength(1);
        expect(resByEmail.body[0].name).toBe('Carlos');

        const resByPhone = await request(app)
            .get('/contacts')
            .query({ search: '1122334455'})
            .set('Authorization', `Bearer ${token}`);
        expect(resByPhone.status).toBe(200);
        expect(resByPhone.body).toHaveLength(1);
        expect(resByPhone.body[0].name).toBe('Ana');

        const resEmpty = await request(app)
            .get('/contacts')
            .query({ search: 'Zoe'})
            .set('Authorization', `Bearer ${token}`);
        expect(resEmpty.status).toBe(200);
        expect(resEmpty.body).toEqual([]);
    });
});

describe('GET /contacts/:id', () => {
    it('debería devolver un contacto propio por id', async () => {
        const { token } = await createAuthenticatedUser();
        const created = await request(app)
            .post('/contacts')
            .set('Authorization', `Bearer ${token}`)
            .send({ name: 'Ana', email: 'ana@test.com', phone: '1122334455' });
        const res = await request(app)
            .get(`/contacts/${created.body.id}`)
            .set('Authorization', `Bearer ${token}`);

        expect(res.status).toBe(200);
        expect(res.body.id).toBe(created.body.id);
        expect(res.body.name).toBe('Ana');
        expect(res.body.email).toBe('ana@test.com');
        expect(res.body.phone).toBe('1122334455');
        expect(res.body.user_id).toBeUndefined();
    });

    it('debería devolver 404 si el contacto no existe', async () => {
        const { token } = await createAuthenticatedUser();
        const res = await request(app)
            .get('/contacts/99')
            .set('Authorization', `Bearer ${token}`);

        expect(res.status).toBe(404);
        expect(res.body.code).toBe('CONTACT_NOT_FOUND')
    }); 

    it('debería devolver 404 si el contacto pertenece a otro usuario', async () => {
        const { token: token1 } = await createAuthenticatedUser();
        const { token: token2 } = await createAuthenticatedUser({ email: 'otro@test.com'});

        const created = await request(app)
            .post('/contacts')
            .set('Authorization', `Bearer ${token1}`)
            .send({ name: 'Ana', email: 'ana@test.com', phone: '1122334455' });
        const res = await request(app)
            .get(`/contacts/${created.body.id}`)
            .set('Authorization', `Bearer ${token2}`);

        expect(res.status).toBe(404);
        expect(res.body.code).toBe('CONTACT_NOT_FOUND')
    }); 

    it('debería devolver 400 si el id no es válido', async () => {
        const { token } = await createAuthenticatedUser();
        const res = await request(app)
            .get('/contacts/abc')
            .set('Authorization', `Bearer ${token}`);

        expect(res.status).toBe(400);
        expect(res.body.code).toBe('VALIDATION_ERROR')
    }); 
});

describe('PATCH /contacts/:id', () => {
    it('debería actualizar parcialmente un contacto y permitir limpiar campos opcionales', async ()  => {
        const { token } = await createAuthenticatedUser();

        const created = await request(app)
            .post('/contacts')
            .set('Authorization', `Bearer ${token}`)
            .send({ name: 'Ana', email: 'ana@test.com', phone: '1122334455' });
        const res = await request(app)
            .patch(`/contacts/${created.body.id}`)
            .set('Authorization', `Bearer ${token}`)
            .send({ name: 'Ana Actualizado', email: '' });
        
        expect(res.status).toBe(200);
        expect(res.body.name).toBe('Ana Actualizado');
        expect(res.body.email).toBeNull();
        expect(res.body.phone).toBe('1122334455');
    });

    it('debería devolver 400 si el body está vacío', async ()  => {
        const { token } = await createAuthenticatedUser();
        const created = await request(app)
            .post('/contacts')
            .set('Authorization', `Bearer ${token}`)
            .send({ name: 'Ana', email: 'ana@test.com', phone: '1122334455' });
        const res = await request(app)
            .patch(`/contacts/${created.body.id}`)
            .set('Authorization', `Bearer ${token}`)
            .send({});
        
        expect(res.status).toBe(400);
        expect(res.body.code).toBe('VALIDATION_ERROR')      
    });

    it('debería devolver 404 si el contacto no existe', async ()  => {
        const { token } = await createAuthenticatedUser();
        const res = await request(app)
            .patch(`/contacts/67`)
            .set('Authorization', `Bearer ${token}`)
            .send({ name: 'Ana Actualizado', email: '' });
        
        expect(res.status).toBe(404);
        expect(res.body.code).toBe('CONTACT_NOT_FOUND')        
    });

    it('debería devolver 404 si el contacto pertenece a otro usuario', async ()  => {
        const { token: token1 } = await createAuthenticatedUser();
        const { token: token2 } = await createAuthenticatedUser({ email: 'otro@test.com' });
        const created = await request(app)
            .post('/contacts')
            .set('Authorization', `Bearer ${token1}`)
            .send({ name: 'Ana', email: 'ana@test.com', phone: '1122334455' });
        const res = await request(app)
            .patch(`/contacts/${created.body.id}`)
            .set('Authorization', `Bearer ${token2}`)
            .send({ name: 'Ana Actualizado', email: '' });
        
        expect(res.status).toBe(404);
        expect(res.body.code).toBe('CONTACT_NOT_FOUND')    
    });
});

describe('DELETE /contacts/:id', () => {
    it('debería eliminar un contacto propio y devolver 204', async () => {
        const { token } = await createAuthenticatedUser();
        const created = await request(app)
            .post('/contacts')
            .set('Authorization', `Bearer ${token}`)
            .send({ name: 'Ana', email: 'ana@test.com', phone: '1122334455' });

        const resDelete = await request(app)
            .delete(`/contacts/${created.body.id}`)
            .set('Authorization', `Bearer ${token}`);
        expect(resDelete.status).toBe(204);

        const resGet = await request(app)
            .get(`/contacts/${created.body.id}`)
            .set('Authorization', `Bearer ${token}`);
            expect(resGet.status).toBe(404);
            expect(resGet.body.code).toBe('CONTACT_NOT_FOUND');
    });

    it('debería devolver 404 si el contacto no existe', async () => {
        const { token } = await createAuthenticatedUser();

        const res = await request(app)
            .delete('/contacts/67')
            .set('Authorization', `Bearer ${token}`);
        expect(res.status).toBe(404);
        expect(res.body.code).toBe('CONTACT_NOT_FOUND');
    });

    it('debería devolver 404 si el contacto pertenece a otro usuario', async () => {
        const { token: token1 } = await createAuthenticatedUser();
        const { token: token2 } = await createAuthenticatedUser({ email: 'otro@test.com'});

        const created = await request(app)
            .post('/contacts')
            .set('Authorization', `Bearer ${token1}`)
            .send({ name: 'Ana', email: 'ana@test.com', phone: '1122334455' });

        const res = await request(app)
            .delete(`/contacts/${created.body.id}`)
            .set('Authorization', `Bearer ${token2}`);
        expect(res.status).toBe(404);
        expect(res.body.code).toBe('CONTACT_NOT_FOUND');
    });

    it('debería devolver 409 si el contacto tiene préstamos asociados', async () => {
        const { user, token } = await createAuthenticatedUser();
        const created = await request(app)
            .post('/contacts')
            .set('Authorization', `Bearer ${token}`)
            .send({ name: 'Ana', email: 'ana@test.com', phone: '1122334455' });
        const item = await Item.create({
          user_id: user.id,
          name: 'Taladro',
          category: 'Herramientas',
        });
        await Loan.create({
          item_id: item.id,
          contact_id: created.body.id,
          due_date: new Date(Date.now() + 86400000),
        }); 
        
        const res = await request(app)
            .delete(`/contacts/${created.body.id}`)
            .set('Authorization', `Bearer ${token}`);

        expect(res.status).toBe(409);
        expect(res.body.code).toBe('CONTACT_HAS_LOANS');
    });
});