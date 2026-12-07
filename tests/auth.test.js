import { describe, it, expect, beforeEach, afterAll } from 'vitest';
import request from 'supertest';
import app from '../src/app.js';
import sequelize from '../src/db.js';
import { cleanDatabase, createAuthenticatedUser } from './helpers.js';

beforeEach(async () => {
    await cleanDatabase();
});

afterAll(async () => {
    await sequelize.close();
});

describe('POST /auth/register', () => {
    it('debería responder un usuario valido y normalizar el email', async () => {
        const res = await request(app)
            .post('/auth/register')
            .send({ name: 'Juan', email: '  Juan@Test.COM ', password: 'password123' })

        expect(res.status).toBe(201);
        expect(res.body.id).toBeDefined();
        expect(res.body.name).toBe('Juan');
        expect(res.body.email).toBe('juan@test.com');
        expect(res.body.password_hash).toBeUndefined();
    });

    it('debería devolver 409 si el email ya está registrado', async ()=>{
        await request(app)
            .post('/auth/register')
            .send({ name: 'Juan', email: '  Juan@Test.COM ', password: 'password123' })

        const res = await request(app)
            .post('/auth/register')
            .send({ name: 'Jose', email: 'juan@test.com', password: 'password123' })

        expect(res.status).toBe(409);
        expect(res.body.code).toBe('EMAIL_ALREADY_EXISTS');
    });

    it('debería devolver 400 si el email es inválido', async () => {
        const res = await request(app)
            .post('/auth/register')
            .send({ name: 'Juan', email: 'juantest.com', password: 'password123' })

        expect(res.status).toBe(400);
        expect(res.body.code).toBe('VALIDATION_ERROR');
    });

    it('debería devolver 400 si la contraseña tiene menos de 8 caracteres', async () => {
        const res = await request(app)
            .post('/auth/register')
            .send({ name: 'Juan', email: 'juan@test.com', password: '1234567' })

        expect(res.status).toBe(400);
        expect(res.body.code).toBe('VALIDATION_ERROR');
    });

    it('debería devolver 400 si el nombres esta vacio', async () => {
        const res = await request(app)
            .post('/auth/register')
            .send({ name: '', email: 'juan@test.com', password: ' password123' })

        expect(res.status).toBe(400);
        expect(res.body.code).toBe('VALIDATION_ERROR');
    }); 
});

describe('POST /auth/login', () => {
    it('debería devolver 200 con token y usuario si las credenciales son válidas', async () => {
        await request(app)
            .post('/auth/register')
            .send({ name: 'Juan', email: 'juan@test.com', password: 'password123' }) 
            
        const res = await request(app)
            .post('/auth/login')
            .send({ email: 'juan@test.com', password: 'password123'})

        expect(res.status).toBe(200);
        expect(res.body.token).toEqual(expect.any(String));       
        expect(res.body.user.id).toBeDefined();
        expect(res.body.user.name).toBe('Juan');
        expect(res.body.user.email).toBe('juan@test.com');
        expect(res.body.user.password_hash).toBeUndefined();
    });

    it('debería devolver 401 si la contraseña es incorrecta', async () => {
        await request(app)
            .post('/auth/register')
            .send({ name: 'Juan', email: 'juan@test.com', password: 'password123' }) 
        
        const res = await request(app)
            .post('/auth/login')
            .send({ email: 'juan@test.com', password: 'incorrecto'})

        expect(res.status).toBe(401);
        expect(res.body.code).toBe('UNAUTHORIZED');
        expect(res.body.error).toBe('Credenciales inválidas');
    });

    it('debería devolver 401 si el email no existe', async () => {
        await request(app)
            .post('/auth/register')
            .send({ name: 'Juan', email: 'juan@test.com', password: 'password123' }) 
        
        const res = await request(app)
            .post('/auth/login')
            .send({ email: 'juan@incorrecto.com', password: 'password123'})

        expect(res.status).toBe(401);
        expect(res.body.code).toBe('UNAUTHORIZED');
        expect(res.body.error).toBe('Credenciales inválidas');
    });

    it('debería devolver 401 si la contraseña supera los 72 bytes', async () => {
        await request(app)
            .post('/auth/register')
            .send({ name: 'Juan', email: 'juan@test.com', password: 'password123' }) 
        
        const res = await request(app)
            .post('/auth/login')
            .send({ email: 'juan@test.com', password: 'a'.repeat(73)})

        expect(res.status).toBe(401);
        expect(res.body.code).toBe('UNAUTHORIZED');
        expect(res.body.error).toBe('Credenciales inválidas');
    });

    it('debería devolver 400 si el email es inválido', async () => {
        await request(app)
            .post('/auth/register')
            .send({ name: 'Juan', email: 'juan@test.com', password: 'password123' }) 
        
        const res = await request(app)
            .post('/auth/login')
            .send({ email: 'no-es-un-email', password: 'password123'})

        expect(res.status).toBe(400);
        expect(res.body.code).toBe('VALIDATION_ERROR');
    });

    it('debería devolver 400 si la contraseña está vacía', async () => {
        await request(app)
            .post('/auth/register')
            .send({ name: 'Juan', email: 'juan@test.com', password: 'password123' }) 
        
        const res = await request(app)
            .post('/auth/login')
            .send({ email: 'juan@test.com', password: ''})

        expect(res.status).toBe(400);
        expect(res.body.code).toBe('VALIDATION_ERROR');
    });
});

describe('GET /auth/me', () => {
    it('debería devolver 200 con los datos del usuario autenticado', async () => {
        const { user, token } = await createAuthenticatedUser();

        const res = await request(app)
            .get('/auth/me')
            .set('Authorization', `Bearer ${token}`); 
            
        expect(res.status).toBe(200);
        expect(res.body.id).toBe(user.id);
        expect(res.body.email).toBe(user.email);
        expect(res.body.password_hash).toBeUndefined();
    });

    it('debería devolver 401 si no se envía token', async () => {
        const res = await request(app).get('/auth/me')
            
        expect(res.status).toBe(401);
        expect(res.body.code).toBe('UNAUTHORIZED');
    });

    it('debería devolver 401 si el token es inválido', async () => {
        const res = await request(app)
            .get('/auth/me')
            .set('Authorization', `Bearer token-invalido`); 
            
        expect(res.status).toBe(401);
        expect(res.body.code).toBe('UNAUTHORIZED');
    });
});
