import express, { type ErrorRequestHandler, type Response } from 'express';
import { createClient, type SupabaseClient, type User } from '@supabase/supabase-js';
import cors from 'cors';
import helmet from 'helmet';
import { rateLimit } from 'express-rate-limit';
import { z } from 'zod';
import { researchQuery, searchPublications } from './services/crossref.js';
import {
  askTutor,
  expandConcept,
  generateQuiz,
  generateRoadmap,
  runDebateTurn,
  synthesizeResearch,
} from './services/learningAi.js';
import {
  conceptExpandInput,
  debateTurnInput,
  flashcardCreateInput,
  flashcardUpdateInput,
  graphEdit,
  graphName,
  profileInput,
  progressInput,
  quizInput,
  researchSynthesizeInput,
  roadmapInput,
  savedResearchInput,
  studySessionInput,
  tutorAskInput,
} from './validators/workspace.js';

declare global {
  namespace Express {
    interface Locals {
      db: SupabaseClient;
      user: User;
    }
  }
}

async function withAbort<T>(res: Response, run: (signal: AbortSignal) => Promise<T>) {
  const canceled = new AbortController();
  const disconnect = () => canceled.abort();
  res.once('close', disconnect);
  try {
    return await run(canceled.signal);
  } finally {
    res.off('close', disconnect);
  }
}

export function createApp(config: { origin: string; url?: string; key?: string; geminiKey?: string }) {
  const app = express();
  app.disable('x-powered-by');
  const origins = config.origin.split(',').map(o => o.trim()).filter(Boolean);
  const corsOrigin = origins.length <= 1 ? (origins[0] ?? false) : origins;
  const helmetMiddleware = (typeof helmet === 'function'
    ? helmet
    : (helmet as unknown as { default: () => express.RequestHandler }).default) as () => express.RequestHandler;
  app.use(helmetMiddleware(), cors({ origin: corsOrigin }));
  app.use('/api', rateLimit({
    windowMs: 60_000, limit: 120, standardHeaders: 'draft-7', legacyHeaders: false,
    message: { error: 'Too many requests. Try again shortly.' },
  }));
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/v1/health', (_req, res) => {
    res.json({ status: 'ok', accountAccessConfigured: Boolean(config.url && config.key) });
  });

  app.get('/api/v1/capabilities', (_req, res) => {
    res.json({
      accountAccessConfigured: Boolean(config.url && config.key),
      aiConfigured: Boolean(config.geminiKey || process.env.GEMINI_API_KEY),
    });
  });

  app.get('/api/v1/research/publications', rateLimit({
    windowMs: 60_000, limit: 12, standardHeaders: 'draft-7', legacyHeaders: false,
    message: { error: 'Search limit reached. Try again shortly.' },
  }), async (req, res) => {
    const input = researchQuery.parse(req.query);
    try {
      const sources = await withAbort(res, signal =>
        searchPublications(input, AbortSignal.any([signal, AbortSignal.timeout(8000)])),
      );
      if (!res.writableEnded) res.json({ provider: 'Crossref', sources });
    } catch {
      if (!res.writableEnded) res.status(502).json({ error: 'Crossref search is unavailable. Try again shortly.' });
    }
  });

  const aiLimiter = rateLimit({
    windowMs: 60_000, limit: 30, standardHeaders: 'draft-7', legacyHeaders: false,
    message: { error: 'AI studio rate limit reached. Try again shortly.' },
  });

  app.post('/api/v1/research/synthesize', aiLimiter, async (req, res) => {
    const input = researchSynthesizeInput.parse(req.body);
    const result = await withAbort(res, signal => synthesizeResearch(input, signal, config.geminiKey));
    if (!res.writableEnded) res.json(result);
  });

  app.post('/api/v1/ai/expand-concept', aiLimiter, async (req, res) => {
    const input = conceptExpandInput.parse(req.body);
    const result = await withAbort(res, signal => expandConcept(input, signal, config.geminiKey));
    if (!res.writableEnded) res.json(result);
  });

  app.post('/api/v1/tutor/ask', aiLimiter, async (req, res) => {
    const input = tutorAskInput.parse(req.body);
    const result = await withAbort(res, signal => askTutor(input, signal, config.geminiKey));
    if (!res.writableEnded) res.json(result);
  });

  app.post('/api/v1/debate/turn', aiLimiter, async (req, res) => {
    const input = debateTurnInput.parse(req.body);
    const result = await withAbort(res, signal => runDebateTurn(input, signal, config.geminiKey));
    if (!res.writableEnded) res.json(result);
  });

  app.post('/api/v1/learn/roadmap', aiLimiter, async (req, res) => {
    const input = roadmapInput.parse(req.body);
    const result = await withAbort(res, signal => generateRoadmap(input, signal, config.geminiKey));
    if (!res.writableEnded) res.json(result);
  });

  app.post('/api/v1/learn/quiz', aiLimiter, async (req, res) => {
    const input = quizInput.parse(req.body);
    const result = await withAbort(res, signal => generateQuiz(input, signal, config.geminiKey));
    if (!res.writableEnded) res.json(result);
  });

  const router = express.Router();
  router.use(async (req, res, next) => {
    const token = req.get('authorization')?.match(/^Bearer (\S+)$/i)?.[1];
    if (!token) { res.status(401).json({ error: 'Sign in to continue.' }); return; }
    if (!config.url || !config.key) { res.status(503).json({ error: 'Account access requires Supabase configuration.' }); return; }
    const db = createClient(config.url, config.key, {
      auth: { persistSession: false, autoRefreshToken: false },
      global: { headers: { Authorization: 'Bearer ' + token } },
    });
    const { data, error } = await db.auth.getUser(token);
    if (error || !data.user) { res.status(401).json({ error: 'Your session could not be verified.' }); return; }
    res.locals.db = db;
    res.locals.user = data.user;
    res.set('Cache-Control', 'no-store');
    next();
  });

  router.get('/auth/profile', async (_req, res) => {
    const { db, user } = res.locals;
    const { data, error } = await db.from('profiles').select('display_name,goal,level').eq('id', user.id).maybeSingle();
    if (error) throw error;
    res.json(data);
  });
  router.put('/auth/profile', async (req, res) => {
    const { db, user } = res.locals;
    const input = profileInput.parse(req.body);
    const { error } = await db.from('profiles').upsert({ id: user.id, ...input });
    if (error) throw error;
    res.json(input);
  });

  router.get('/graphs', async (_req, res) => {
    const { data, error } = await res.locals.db.from('graphs').select('id,name,revision,updated_at')
      .order('updated_at', { ascending: false }).limit(50);
    if (error) throw error;
    res.json(data);
  });
  router.post('/graphs', async (req, res) => {
    const { data, error } = await res.locals.db.from('graphs').insert(graphName.parse(req.body)).select().single();
    if (error) throw error;
    res.status(201).json(data);
  });
  router.get('/graphs/:id', async (req, res) => {
    const id = z.string().uuid().parse(req.params.id);
    const { data, error } = await res.locals.db.from('graphs').select().eq('id', id).maybeSingle();
    if (error) throw error;
    if (!data) { res.status(404).json({ error: 'Graph not found.' }); return; }
    res.json(data);
  });
  router.patch('/graphs/:id', async (req, res) => {
    const id = z.string().uuid().parse(req.params.id);
    const { name } = graphName.parse(req.body);
    const { data, error } = await res.locals.db.from('graphs')
      .update({ name, updated_at: new Date().toISOString() })
      .eq('id', id).select().maybeSingle();
    if (error) throw error;
    if (!data) { res.status(404).json({ error: 'Graph not found.' }); return; }
    res.json(data);
  });
  router.delete('/graphs/:id', async (req, res) => {
    const id = z.string().uuid().parse(req.params.id);
    const { data, error } = await res.locals.db.from('graphs').delete().eq('id', id).select('id').maybeSingle();
    if (error) throw error;
    if (!data) { res.status(404).json({ error: 'Graph not found.' }); return; }
    res.status(204).end();
  });
  router.get('/graphs/:id/versions', async (req, res) => {
    const id = z.string().uuid().parse(req.params.id);
    const { data, error } = await res.locals.db.from('graph_versions').select('revision,created_at')
      .eq('graph_id', id).order('revision', { ascending: false }).limit(50);
    if (error) throw error;
    res.json(data);
  });
  router.get('/graphs/:id/versions/:revision', async (req, res) => {
    const id = z.string().uuid().parse(req.params.id);
    const revision = z.coerce.number().int().min(0).max(2147483647).parse(req.params.revision);
    const { data, error } = await res.locals.db.from('graph_versions').select('document')
      .eq('graph_id', id).eq('revision', revision).maybeSingle();
    if (error) throw error;
    if (!data) { res.status(404).json({ error: 'Graph version not found.' }); return; }
    res.json(data);
  });
  router.put('/graphs/:id', async (req, res) => {
    const id = z.string().uuid().parse(req.params.id);
    const { revision, document } = graphEdit.parse(req.body);
    const { data, error } = await res.locals.db.from('graphs')
      .update({ revision: revision + 1, document, updated_at: new Date().toISOString() })
      .eq('id', id).eq('revision', revision).select().maybeSingle();
    if (error) throw error;
    if (!data) { res.status(409).json({ error: 'The graph changed or is unavailable. Reopen it before editing again.' }); return; }
    res.json(data);
  });

  router.get('/flashcards', async (_req, res) => {
    const { data, error } = await res.locals.db.from('flashcards')
      .select('id,question,answer,source_concept,due_at,streak,created_at,updated_at')
      .order('due_at', { ascending: true }).limit(200);
    if (error) throw error;
    res.json(data);
  });
  router.post('/flashcards', async (req, res) => {
    const input = flashcardCreateInput.parse(req.body);
    const { data, error } = await res.locals.db.from('flashcards').insert(input).select().single();
    if (error) throw error;
    res.status(201).json(data);
  });
  router.patch('/flashcards/:id', async (req, res) => {
    const id = z.string().uuid().parse(req.params.id);
    const input = flashcardUpdateInput.parse(req.body);
    const { data, error } = await res.locals.db.from('flashcards')
      .update({ ...input, updated_at: new Date().toISOString() })
      .eq('id', id).select().maybeSingle();
    if (error) throw error;
    if (!data) { res.status(404).json({ error: 'Flashcard not found.' }); return; }
    res.json(data);
  });
  router.delete('/flashcards/:id', async (req, res) => {
    const id = z.string().uuid().parse(req.params.id);
    const { data, error } = await res.locals.db.from('flashcards').delete().eq('id', id).select('id').maybeSingle();
    if (error) throw error;
    if (!data) { res.status(404).json({ error: 'Flashcard not found.' }); return; }
    res.status(204).end();
  });

  router.get('/research/saved', async (_req, res) => {
    const { data, error } = await res.locals.db.from('research_items')
      .select('id,doi,url,title,authors,publication,year,topic,notes,created_at')
      .order('created_at', { ascending: false }).limit(100);
    if (error) throw error;
    res.json(data);
  });
  router.post('/research/saved', async (req, res) => {
    const input = savedResearchInput.parse(req.body);
    const { data, error } = await res.locals.db.from('research_items')
      .upsert(input, { onConflict: 'owner_id,doi' }).select().single();
    if (error) throw error;
    res.status(201).json(data);
  });
  router.delete('/research/saved/:id', async (req, res) => {
    const id = z.string().uuid().parse(req.params.id);
    const { data, error } = await res.locals.db.from('research_items').delete().eq('id', id).select('id').maybeSingle();
    if (error) throw error;
    if (!data) { res.status(404).json({ error: 'Saved publication not found.' }); return; }
    res.status(204).end();
  });

  router.get('/sessions', async (_req, res) => {
    const { data, error } = await res.locals.db.from('study_sessions')
      .select('id,kind,topic,title,payload,score,created_at,updated_at')
      .order('updated_at', { ascending: false }).limit(100);
    if (error) throw error;
    res.json(data);
  });
  router.post('/sessions', async (req, res) => {
    const input = studySessionInput.parse(req.body);
    const { data, error } = await res.locals.db.from('study_sessions').insert(input).select().single();
    if (error) throw error;
    res.status(201).json(data);
  });
  router.delete('/sessions/:id', async (req, res) => {
    const id = z.string().uuid().parse(req.params.id);
    const { data, error } = await res.locals.db.from('study_sessions').delete().eq('id', id).select('id').maybeSingle();
    if (error) throw error;
    if (!data) { res.status(404).json({ error: 'Session not found.' }); return; }
    res.status(204).end();
  });

  router.get('/progress', async (_req, res) => {
    const { data, error } = await res.locals.db.from('learning_progress')
      .select('id,concept,mastery,last_activity,updated_at')
      .order('updated_at', { ascending: false }).limit(150);
    if (error) throw error;
    res.json(data);
  });
  router.put('/progress', async (req, res) => {
    const input = progressInput.parse(req.body);
    const { data, error } = await res.locals.db.from('learning_progress')
      .upsert({ ...input, updated_at: new Date().toISOString() }, { onConflict: 'owner_id,concept' })
      .select().single();
    if (error) throw error;
    res.json(data);
  });

  router.get('/account/export', async (_req, res) => {
    const { db, user } = res.locals;
    const [profile, graphs, flashcards, research, sessions, progress] = await Promise.all([
      db.from('profiles').select('display_name,goal,level').eq('id', user.id).maybeSingle(),
      db.from('graphs').select('id,name,revision,document,updated_at'),
      db.from('flashcards').select('id,question,answer,source_concept,due_at,streak,created_at'),
      db.from('research_items').select('id,doi,url,title,authors,publication,year,topic,notes,created_at'),
      db.from('study_sessions').select('id,kind,topic,title,payload,score,created_at'),
      db.from('learning_progress').select('concept,mastery,last_activity,updated_at'),
    ]);
    for (const r of [profile, graphs, flashcards, research, sessions, progress]) {
      if (r.error) throw r.error;
    }
    res.json({
      exportedAt: new Date().toISOString(),
      user: { id: user.id, email: user.email ?? null },
      profile: profile.data,
      graphs: graphs.data,
      flashcards: flashcards.data,
      research: research.data,
      sessions: sessions.data,
      progress: progress.data,
    });
  });

  router.delete('/account/data', async (_req, res) => {
    const { db, user } = res.locals;
    for (const table of ['graphs', 'flashcards', 'research_items', 'study_sessions', 'learning_progress'] as const) {
      const { error } = await db.from(table).delete().eq('owner_id', user.id);
      if (error) throw error;
    }
    res.status(204).end();
  });

  app.use('/api/v1', router);
  app.use((_req, res) => { res.status(404).json({ error: 'Endpoint not found.' }); });

  const handleError: ErrorRequestHandler = (error, _req, res, _next) => {
    if (error instanceof z.ZodError) {
      res.status(400).json({ error: error.issues[0]?.message ?? 'Invalid request.' });
      return;
    }
    if (error.type === 'entity.parse.failed' || error.type === 'entity.too.large') {
      res.status(error.status).json({ error: 'Invalid or oversized JSON request.' });
      return;
    }
    console.error('API operation failed', { code: error.code ?? 'internal' });
    res.status(500).json({ error: 'The request could not be completed.' });
  };
  app.use(handleError);
  return app;
}
