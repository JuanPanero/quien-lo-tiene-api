import request from 'supertest';
import app from '../src/app.js';
import { User } from '../src/models/index.js';

export async function cleanDatabase() {
    await User.destroy({ where: {}, truncate: true, cascade: true });
}

export async function createAuthenticatedUser(overrides = {}){
    const userData = {
        name: 'Usuario Test',
        email: 'usuario@test.com',
        password: 'password123',
        ...overrides,
    }

    await request(app).post('/auth/register').send(userData);

    const loginRes = await request(app)
        .post('/auth/login')
        .send({ email: userData.email, password: userData.password });

    return {
        user: loginRes.body.user,
        token: loginRes.body.token,
    }
}
