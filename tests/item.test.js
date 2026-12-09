import { describe, it, expect, beforeEach, afterAll } from 'vitest';
import request from 'supertest';
import app from '../src/app.js';
import sequelize from '../src/db.js';
import { cleanDatabase, createAuthenticatedUser } from './helpers.js';
import { Loan, Contact } from '../src/models/index.js';

beforeEach(async () => {
    await cleanDatabase();
});

afterAll(async () => {
    await sequelize.close();
});

describe('Autenticación en /items', () => {
    it('debería devolver 401 si no se envía', async () => {
        const res = await request(app).get('/items');

        expect(res.status).toBe(401);
        expect(res.body.code).toBe('UNAUTHORIZED');
    });
});

describe('POST /items', () => {
    it('debería crear un item completo', async () => {
        const { token } = await createAuthenticatedUser();
        const res = await request(app)
            .post('/items')
            .set('Authorization', `Bearer ${token}`)
            .send({ name: 'Taladro Bosch ', category: ' Herramientas', notes: 'Con maletín y 2 baterías' });

        expect(res.status).toBe(201);
        expect(res.body.id).toEqual(expect.any(Number));
        expect(res.body.name).toBe('Taladro Bosch');
        expect(res.body.category).toBe('Herramientas');
        expect(res.body.notes).toBe('Con maletín y 2 baterías');
        expect(res.body.user_id).toBeUndefined();
    });

    it('debería convertir notes vacío en null', async () => {
        const { user, token } = await createAuthenticatedUser();
        const res = await request(app)
            .post('/items')
            .set('Authorization', `Bearer ${token}`)
            .send({ name: 'Taladro Bosch', category: 'Herramientas', notes: '' });

        expect(res.status).toBe(201);
        expect(res.body.id).toEqual(expect.any(Number));
        expect(res.body.name).toBe('Taladro Bosch');
        expect(res.body.category).toBe('Herramientas');
        expect(res.body.notes).toBeNull();
        expect(res.body.user_id).toBeUndefined();
    });

    it('debería devolver 400 si el nombre está vacío', async () => {
        const { user, token } = await createAuthenticatedUser();
        const res = await request(app)
            .post('/items')
            .set('Authorization', `Bearer ${token}`)
            .send({ name: ' ', category: ' Herramientas', notes: 'Con maletín y 2 baterías' });

        expect(res.status).toBe(400);
        expect(res.body.code).toBe('VALIDATION_ERROR')
    });

    it('debería devolver 400 si falta la categoría o está vacía', async () => {
        const { user, token } = await createAuthenticatedUser();
        const res = await request(app)
            .post('/items')
            .set('Authorization', `Bearer ${token}`)
            .send({ name: 'Taladro Bosch', category: ' ', notes: 'Con maletín y 2 baterías' });

        expect(res.status).toBe(400);
        expect(res.body.code).toBe('VALIDATION_ERROR')
    });
});

describe('GET /items', () => {
    it('debería listar solo los items del usuario autenticado ordenados por nombre', async () => {
        const user1 = await createAuthenticatedUser();
        const user2 = await createAuthenticatedUser({ email: 'otro@test.com'});

        await request(app)
            .post('/items')
            .set('Authorization', `Bearer ${user1.token}`)
            .send({ name: 'Taladro Bosch', category: 'Herramientas', notes: 'Con maletín y 2 baterías' });
        await request(app)
            .post('/items')
            .set('Authorization', `Bearer ${user1.token}`)
            .send({ name: 'Amoladora', category: 'Herramientas', notes: 'Disco de corte incluido' });
        await request(app)
            .post('/items')
            .set('Authorization', `Bearer ${user2.token}`)
            .send({ name: 'Clean Code', category: 'Libros', notes: 'Edición en español, tapa blanda' });

        const res = await request(app)
            .get('/items')
            .set('Authorization', `Bearer ${user1.token}`);

        expect(res.status).toBe(200);
        expect(res.body).toHaveLength(2);
        expect(res.body[0].name ).toBe('Amoladora');
        expect(res.body[1].name ).toBe('Taladro Bosch');
    });

    it('debería listar solo los items del usuario autenticado ordenados por busqueda', async () => {
        const { token } = await createAuthenticatedUser();

        await request(app)
            .post('/items')
            .set('Authorization', `Bearer ${token}`)
            .send({ name: 'Taladro Bosch', category: 'Herramientas', notes: 'Con maletín y 2 baterías' });
        await request(app)
            .post('/items')
            .set('Authorization', `Bearer ${token}`)
            .send({ name: 'Amoladora', category: 'Herramientas', notes: 'Disco de corte incluido' });
        await request(app)
            .post('/items')
            .set('Authorization', `Bearer ${token}`)
            .send({ name: 'Clean Code', category: 'Libros', notes: 'Edición en español, tapa blanda' });

        const resByName = await request(app)
            .get('/items')
            .query({ search: 'Amoladora'})
            .set('Authorization', `Bearer ${token}`);
        expect(resByName.status).toBe(200);
        expect(resByName.body).toHaveLength(1);
        expect(resByName.body[0].name).toBe('Amoladora');

        const resByCategory = await request(app)
            .get('/items')
            .query({ search: 'Herramientas'})
            .set('Authorization', `Bearer ${token}`);
        expect(resByCategory.status).toBe(200);
        expect(resByCategory.body).toHaveLength(2);
        expect(resByCategory.body[0].name).toBe('Amoladora');
        expect(resByCategory.body[1].name).toBe('Taladro Bosch');


        const resByNotes = await request(app)
            .get('/items')
            .query({ search: 'Edición en español, tapa blanda'})
            .set('Authorization', `Bearer ${token}`);
        expect(resByNotes.status).toBe(200);
        expect(resByNotes.body).toHaveLength(1);
        expect(resByNotes.body[0].name).toBe('Clean Code');

        const resEmpty = await request(app)
            .get('/items')
            .query({ search: 'Percy Jackson'})
            .set('Authorization', `Bearer ${token}`);
        expect(resEmpty.status).toBe(200);
        expect(resEmpty.body).toEqual([]);
    });

    it('debería filtrar ítems por categoría (case-insensitive) y combinando con search', async () => {
        const { token } = await createAuthenticatedUser();

        await request(app)
            .post('/items')
            .set('Authorization', `Bearer ${token}`)
            .send({ name: 'Taladro Bosch', category: 'Herramientas', notes: 'Con maletín y 2 baterías' });
        await request(app)
            .post('/items')
            .set('Authorization', `Bearer ${token}`)
            .send({ name: 'Amoladora', category: 'Herramientas', notes: 'Disco de corte incluido' });
        await request(app)
            .post('/items')
            .set('Authorization', `Bearer ${token}`)
            .send({ name: 'Clean Code', category: 'Libros', notes: 'Edición en español, tapa blanda' });

        const resByCategory = await request(app)
            .get('/items')
            .query({ category: 'herramientas' })
            .set('Authorization', `Bearer ${token}`);
        expect(resByCategory.status).toBe(200);
        expect(resByCategory.body).toHaveLength(2);
        expect(resByCategory.body[0].name).toBe('Amoladora');
        expect(resByCategory.body[1].name).toBe('Taladro Bosch');

        const resCombined = await request(app)
            .get('/items')
            .query({ category: 'herramientas', search: 'baterías' })
            .set('Authorization', `Bearer ${token}`);
        expect(resCombined.status).toBe(200);
        expect(resCombined.body).toHaveLength(1);
        expect(resCombined.body[0].name).toBe('Taladro Bosch');
    });
});

describe('GET /items/:id', () => {
    it('debería devolver un item propio por id', async () => {
        const { token } = await createAuthenticatedUser();
        const created = await request(app)
            .post('/items')
            .set('Authorization', `Bearer ${token}`)
            .send({ name: 'Clean Code', category: 'Libros', notes: 'Edición en español, tapa blanda' });
        const res = await request(app)
            .get(`/items/${created.body.id}`)
            .set('Authorization', `Bearer ${token}`);

        expect(res.status).toBe(200);
        expect(res.body.id).toBe(created.body.id);
        expect(res.body.name).toBe('Clean Code');
        expect(res.body.category).toBe('Libros');
        expect(res.body.notes).toBe('Edición en español, tapa blanda');
        expect(res.body.user_id).toBeUndefined();
    });

    it('debería devolver 404 si el item no existe', async () => {
        const { token } = await createAuthenticatedUser();
        const res = await request(app)
            .get('/items/99')
            .set('Authorization', `Bearer ${token}`);

        expect(res.status).toBe(404);
        expect(res.body.code).toBe('ITEM_NOT_FOUND')
    }); 

    it('debería devolver 404 si el item pertenece a otro usuario', async () => {
        const { token: token1 } = await createAuthenticatedUser();
        const { token: token2 } = await createAuthenticatedUser({ email: 'otro@test.com'});

        const created = await request(app)
            .post('/items')
            .set('Authorization', `Bearer ${token1}`)
            .send({ name: 'Clean Code', category: 'Libros', notes: 'Edición en español, tapa blanda' });
        const res = await request(app)
            .get(`/items/${created.body.id}`)
            .set('Authorization', `Bearer ${token2}`);

        expect(res.status).toBe(404);
        expect(res.body.code).toBe('ITEM_NOT_FOUND')
    }); 

    it('debería devolver 400 si el id no es válido', async () => {
        const { token } = await createAuthenticatedUser();
        const res = await request(app)
            .get('/items/abc')
            .set('Authorization', `Bearer ${token}`);

        expect(res.status).toBe(400);
        expect(res.body.code).toBe('VALIDATION_ERROR')
    }); 
});

describe('PATCH /items/:id', () => {
    it('debería actualizar parcialmente un item y permitir limpiar campos opcionales', async ()  => {
        const { token } = await createAuthenticatedUser();

        const created = await request(app)
            .post('/items')
            .set('Authorization', `Bearer ${token}`)
            .send({ name: 'Clean Code', category: 'Libros', notes: 'Edición en español, tapa blanda' });
        const res = await request(app)
            .patch(`/items/${created.body.id}`)
            .set('Authorization', `Bearer ${token}`)
            .send({ name: 'Clean Code Actualizado', notes: '' });
        
        expect(res.status).toBe(200);
        expect(res.body.name).toBe('Clean Code Actualizado');
        expect(res.body.notes).toBeNull();
        expect(res.body.category).toBe('Libros');
    });

    it('debería devolver 400 si el body está vacío', async ()  => {
        const { token } = await createAuthenticatedUser();
        const created = await request(app)
            .post('/items')
            .set('Authorization', `Bearer ${token}`)
            .send({ name: 'Clean Code', category: 'Libros', notes: 'Edición en español, tapa blanda' });
        const res = await request(app)
            .patch(`/items/${created.body.id}`)
            .set('Authorization', `Bearer ${token}`)
            .send({});
        
        expect(res.status).toBe(400);
        expect(res.body.code).toBe('VALIDATION_ERROR')      
    });

    it('debería devolver 404 si el item no existe', async ()  => {
        const { token } = await createAuthenticatedUser();
        const res = await request(app)
            .patch(`/items/67`)
            .set('Authorization', `Bearer ${token}`)
            .send({ name: 'Clean Code Actualizado', notes: '' });
        
        expect(res.status).toBe(404);
        expect(res.body.code).toBe('ITEM_NOT_FOUND')        
    });

    it('debería devolver 404 si el item pertenece a otro usuario', async ()  => {
        const { token: token1 } = await createAuthenticatedUser();
        const { token: token2 } = await createAuthenticatedUser({ email: 'otro@test.com' });
        const created = await request(app)
            .post('/items')
            .set('Authorization', `Bearer ${token1}`)
            .send({ name: 'Clean Code', category: 'Libros', notes: 'Edición en español, tapa blanda' });
        const res = await request(app)
            .patch(`/items/${created.body.id}`)
            .set('Authorization', `Bearer ${token2}`)
            .send({ name: 'Clean Code Actualizado', notes: '' });
        
        expect(res.status).toBe(404);
        expect(res.body.code).toBe('ITEM_NOT_FOUND')    
    });
});

describe('DELETE /items/:id', () => {
    it('debería eliminar un item propio y devolver 204', async () => {
        const { token } = await createAuthenticatedUser();
        const created = await request(app)
            .post('/items')
            .set('Authorization', `Bearer ${token}`)
            .send({ name: 'Clean Code', category: 'Libros', notes: 'Edición en español, tapa blanda' });

        const resDelete = await request(app)
            .delete(`/items/${created.body.id}`)
            .set('Authorization', `Bearer ${token}`);
        expect(resDelete.status).toBe(204);

        const resGet = await request(app)
            .get(`/items/${created.body.id}`)
            .set('Authorization', `Bearer ${token}`);
        expect(resGet.status).toBe(404);
        expect(resGet.body.code).toBe('ITEM_NOT_FOUND');
    });

    it('debería devolver 404 si el item no existe', async () => {
        const { token } = await createAuthenticatedUser();

        const res = await request(app)
            .delete('/items/67')
            .set('Authorization', `Bearer ${token}`);
        expect(res.status).toBe(404);
        expect(res.body.code).toBe('ITEM_NOT_FOUND');
    });

    it('debería devolver 404 si el item pertenece a otro usuario', async () => {
        const { token: token1 } = await createAuthenticatedUser();
        const { token: token2 } = await createAuthenticatedUser({ email: 'otro@test.com'});

        const created = await request(app)
            .post('/items')
            .set('Authorization', `Bearer ${token1}`)
            .send({ name: 'Clean Code', category: 'Libros', notes: 'Edición en español, tapa blanda' });

        const res = await request(app)
            .delete(`/items/${created.body.id}`)
            .set('Authorization', `Bearer ${token2}`);
        expect(res.status).toBe(404);
        expect(res.body.code).toBe('ITEM_NOT_FOUND');
    });

    it('debería devolver 409 si el ítem tiene préstamos asociados', async () => {
        const { user, token } = await createAuthenticatedUser();
        const created = await request(app)
            .post('/items')
            .set('Authorization', `Bearer ${token}`)
            .send({ name: 'Taladro Bosch', category: 'Herramientas', notes: 'Con maletín' });

        const contact = await Contact.create({
            user_id: user.id,
            name: 'Ana',
        });

        await Loan.create({
            item_id: created.body.id,
            contact_id: contact.id,
            due_date: new Date(Date.now() + 86400000),
        });

        const res = await request(app)
            .delete(`/items/${created.body.id}`)
            .set('Authorization', `Bearer ${token}`);

        expect(res.status).toBe(409);
        expect(res.body.code).toBe('ITEM_HAS_LOANS');
    });   
});