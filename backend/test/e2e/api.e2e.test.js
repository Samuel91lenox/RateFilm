'use strict';

const fs = require('fs');
const path = require('path');
const request = require('supertest');

const testDbPath = path.resolve(__dirname, '../../data/ratefilm.e2e.db');

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = process.env.JWT_SECRET || 'e2e_test_secret';
process.env.DB_PATH = testDbPath;

if (fs.existsSync(testDbPath)) {
  fs.rmSync(testDbPath, { force: true });
}

const app = require('../../src/app');

describe('API e2e', () => {
  it('GET /api/health responde status ok', async () => {
    const res = await request(app).get('/api/health');

    expect(res.statusCode).toBe(200);
    expect(res.body.status).toBe('ok');
    expect(typeof res.body.timestamp).toBe('string');
  });

  it('GET /api/docs.json expone la spec OpenAPI', async () => {
    const res = await request(app).get('/api/docs.json');

    expect(res.statusCode).toBe(200);
    expect(res.body.openapi).toBe('3.0.0');
    expect(res.body.info.title).toBe('RateFilm API');
  });

  it('ruta inexistente devuelve 404', async () => {
    const res = await request(app).get('/api/no-existe');

    expect(res.statusCode).toBe(404);
    expect(res.body).toEqual({ error: 'Endpoint no encontrado' });
  });
});
