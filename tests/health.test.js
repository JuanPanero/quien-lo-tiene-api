import { describe, it, expect, afterAll } from 'vitest';
import request from 'supertest';
import app from '../src/app.js';
import sequelize from '../src/db.js';

afterAll(async () => {
    await sequelize.close();
});

describe('GET /health', () =>{
    it('debería responder 200 y confirmar la conexión a la DB', async () => {
        const res = await request(app).get('/health');

        expect(res.status).toBe(200);
        expect(res.body).toEqual({ ok: true, db: 'connected' });
    });
});

describe('Rutas inexistentes', () => {
    it('debería devolver 404 para una ruta que no existe', async () => {
        const res = await request(app).get('/ruta-inexistente');

        expect(res.status).toBe(404);
        expect(res.body.code).toBe('NOT_FOUND');
    });
});