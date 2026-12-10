import express, { type ErrorRequestHandler } from 'express';
import { createClient, type SupabaseClient, type User } from '@supabase/supabase-js';
import cors from 'cors';
import helmet from 'helmet';
import { rateLimit } from 'express-rate-limit';
import { z } from 'zod';
import { researchQuery, searchPublications } from './services/crossref.js';
import { profileInput, graphName, graphEdit } from './validators/workspace.js';

declare global {
  namespace Express {
    interface Locals {
      db: SupabaseClient;
      user: User;
    }
  }
}

export function createApp(config: { origin: string; url?: string; key?: string }) {
  const app = express();
  app.disable('x-powered-by');
  app.use(helmet(), cors({ origin: config.origin }));
  app.use('/api', rateLimit({ windowMs: 60_000, limit: 120, standardHeaders: 'draft-7', legacyHeaders: false,
    message: { error: 'Too many requests. Try again shortly.' } }));
  app.use(express.json({ limit: '1mb' }));
  app.get('/api/v1/health', (_req, res) => {
    res.json({ status: 'ok', accountAccessConfigured: Boolean(config.url && config.key) });
  });

  app.get('/api/v1/research/publications', rateLimit({
    windowMs: 60_000, limit: 12, standardHeaders: 'draft-7', legacyHeaders: false,
    message: { error: 'Search limit reached. Try again shortly.' },
  }), async (req, res) => {
    const input = researchQuery.parse(req.query);
    const canceled = new AbortController();
    const disconnect = () => canceled.abort();
    res.once('close', disconnect);
    try {
      const sources = await searchPublications(input, AbortSignal.any([canceled.signal, AbortSignal.timeout(8000)]));
      res.json({ provider: 'Crossref', sources });
    } catch {
      if (!canceled.signal.aborted) res.status(502).json({ error: 'Crossref search is unavailable. Try again shortly.' });
    } finally { res.off('close', disconnect); }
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
