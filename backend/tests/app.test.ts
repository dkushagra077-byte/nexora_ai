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

  it('reports workspace capabilities', async () => {
    const result = await request(app).get('/api/v1/capabilities').expect(200);
    expect(result.body).toEqual({ accountAccessConfigured: false, aiConfigured: false });
  });

  it('protects graphs, profiles, and private learning resources', async () => {
    await request(app).get('/api/v1/auth/profile').expect(401);
    await request(app).post('/api/v1/graphs').send({ name: 'Private' }).expect(401);
    await request(app).get('/api/v1/flashcards').expect(401);
    await request(app).get('/api/v1/research/saved').expect(401);
    await request(app).get('/api/v1/sessions').expect(401);
    await request(app).get('/api/v1/progress').expect(401);
    await request(app).get('/api/v1/account/export').expect(401);
  });

  it('reports missing authentication infrastructure', async () => {
    await request(app).get('/api/v1/graphs').set('Authorization', 'Bearer example').expect(503);
    await request(app).get('/api/v1/flashcards').set('Authorization', 'Bearer example').expect(503);
  });

  it('rejects graph edges with missing endpoints and accepts semantic labels', () => {
    const missingEdge = { id: crypto.randomUUID(), source: crypto.randomUUID(), target: crypto.randomUUID() };
    expect(graphEdit.safeParse({ revision: 0, document: { nodes: [], edges: [missingEdge] } }).success).toBe(false);

    const a = crypto.randomUUID();
    const b = crypto.randomUUID();
    expect(graphEdit.safeParse({
      revision: 0,
      document: {
        nodes: [
          { id: a, label: 'Statistics', notes: 'Uncertainty', x: 0, y: 0 },
          { id: b, label: 'Linear regression', notes: 'Fits a line', x: 100, y: 0 },
        ],
        edges: [{ id: crypto.randomUUID(), source: a, target: b, label: 'grounds' }],
      },
    }).success).toBe(true);
  });

  it('synthesizes Crossref publication metadata', async () => {
    const res = await request(app).post('/api/v1/research/synthesize').send({
      topic: 'Gradient descent',
      sources: [{
        doi: '10.1000/gd',
        title: 'Convergence of Stochastic Gradient Descent',
        authors: ['A. Researcher'],
        publication: 'Journal of ML',
        year: 2023,
      }],
    }).expect(200);
    expect(res.body.mode).toBe('structured');
    expect(res.body.themes.length).toBeGreaterThan(0);
    expect(res.body.suggestedConcepts.length).toBeGreaterThan(0);
  });

  it('expands a concept for the knowledge graph', async () => {
    const res = await request(app).post('/api/v1/ai/expand-concept').send({
      concept: 'Linear regression',
      notes: 'Fits a line to numeric outcomes.',
      existingConcepts: ['Linear regression', 'Statistics'],
      level: 'beginner',
    }).expect(200);
    expect(res.body.suggestions.length).toBeGreaterThan(0);
    expect(res.body.suggestions[0]).toHaveProperty('relation');
  });

  it('answers tutor questions with an example, pitfall, and flashcard', async () => {
    const res = await request(app).post('/api/v1/tutor/ask').send({
      question: 'Why does learning rate matter in gradient descent?',
      concept: 'Gradient descent',
      level: 'intermediate',
    }).expect(200);
    expect(res.body.answer).toBeTruthy();
    expect(res.body.flashcard.question).toBeTruthy();
    expect(res.body.flashcard.answer).toBeTruthy();
  });

  it('runs a Socratic debate turn with rubric feedback', async () => {
    const res = await request(app).post('/api/v1/debate/turn').send({
      topic: 'Simple linear models should be preferred before deep networks',
      stance: 'for',
      argument: 'Because linear models are interpretable and require fewer samples, although they miss nonlinear patterns.',
    }).expect(200);
    expect(res.body.reply).toBeTruthy();
    expect(res.body.question).toBeTruthy();
    expect(res.body.rubric.clarity).toBeGreaterThanOrEqual(1);
  });

  it('generates an adaptive learning roadmap and concept quiz', async () => {
    const roadmap = await request(app).post('/api/v1/learn/roadmap').send({
      goal: 'Master statistical machine learning',
      level: 'beginner',
      concepts: ['Statistics', 'Linear regression'],
    }).expect(200);
    expect(roadmap.body.stages.length).toBeGreaterThanOrEqual(3);

    const quiz = await request(app).post('/api/v1/learn/quiz').send({
      topic: 'Linear regression',
      level: 'beginner',
      count: 3,
    }).expect(200);
    expect(quiz.body.questions).toHaveLength(3);
  });
});
