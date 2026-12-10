import { describe, expect, it } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { graphEdit } from '../src/validators/workspace.js';

const app = createApp({ origin: 'http://localhost:5173' });
describe('foundation API', () => {
  it('reports whether account access is configured', async () => {
    const result = await request(app).get('/api/v1/health').expect(200);
    expect(result.body).toEqual({ status: 'ok', accountAccessConfigured: false });
  });
  it('protects graphs and profiles', async () => {
    await request(app).get('/api/v1/auth/profile').expect(401);
    await request(app).post('/api/v1/graphs').send({ name: 'Private' }).expect(401);
  });
  it('reports missing authentication infrastructure', async () => {
    await request(app).get('/api/v1/graphs').set('Authorization', 'Bearer example').expect(503);
  });
  it('rejects graph edges with missing endpoints', () => {
    const edge = { id: crypto.randomUUID(), source: crypto.randomUUID(), target: crypto.randomUUID() };
    expect(graphEdit.safeParse({ revision: 0, document: { nodes: [], edges: [edge] } }).success).toBe(false);
  });
});

