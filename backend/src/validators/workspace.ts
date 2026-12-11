import { z } from 'zod';

export const profileInput = z.object({
  display_name: z.string().trim().min(1).max(80),
  goal: z.string().trim().min(1).max(500),
  level: z.enum(['beginner', 'intermediate', 'advanced']),
}).strict();

const node = z.object({
  id: z.string().uuid(),
  label: z.string().trim().min(1).max(120),
  notes: z.string().max(2000),
  x: z.number().finite(),
  y: z.number().finite(),
});
const edge = z.object({
  id: z.string().uuid(),
  source: z.string().uuid(),
  target: z.string().uuid(),
  label: z.string().trim().max(80).optional(),
});
export const graphName = z.object({ name: z.string().trim().min(1).max(120) }).strict();
export const graphEdit = z.object({
  revision: z.number().int().min(0).max(2147483646),
  document: z.object({ nodes: z.array(node).max(150), edges: z.array(edge).max(450) }),
}).strict().superRefine(({ document }, ctx) => {
  const ids = new Set(document.nodes.map(node => node.id));
  const edgeIds = new Set(document.edges.map(edge => edge.id));
  if (ids.size !== document.nodes.length || edgeIds.size !== document.edges.length ||
    document.edges.some(edge => edge.source === edge.target || !ids.has(edge.source) || !ids.has(edge.target))) {
    ctx.addIssue({ code: 'custom', message: 'Graph IDs and connections must be valid and unique.' });
  }
});

export const levelSchema = z.enum(['beginner', 'intermediate', 'advanced']);

export const researchSynthesizeInput = z.object({
  topic: z.string().trim().min(2).max(200),
  sources: z.array(z.object({
    doi: z.string().trim().min(3).max(250),
    title: z.string().trim().min(1).max(500),
    authors: z.array(z.string().max(120)).max(30).default([]),
    publication: z.string().max(250).nullable().optional(),
    year: z.number().int().min(1000).max(2200).nullable().optional(),
  })).min(1).max(12),
}).strict();

export const conceptExpandInput = z.object({
  concept: z.string().trim().min(1).max(120),
  notes: z.string().max(2000).optional(),
  existingConcepts: z.array(z.string().max(120)).max(150).optional(),
  level: levelSchema.optional(),
}).strict();

export const tutorAskInput = z.object({
  question: z.string().trim().min(2).max(1000),
  concept: z.string().trim().max(120).optional(),
  goal: z.string().trim().max(500).optional(),
  level: levelSchema.default('beginner'),
  history: z.array(z.object({
    role: z.enum(['user', 'assistant']),
    content: z.string().trim().min(1).max(1500),
  })).max(10).default([]),
}).strict();

export const debateTurnInput = z.object({
  topic: z.string().trim().min(3).max(240),
  stance: z.enum(['for', 'against']),
  argument: z.string().trim().min(5).max(1500),
  turns: z.array(z.object({
    speaker: z.enum(['user', 'socrates']),
    text: z.string().trim().min(1).max(1500),
  })).max(16).default([]),
}).strict();

export const roadmapInput = z.object({
  goal: z.string().trim().min(3).max(500),
  level: levelSchema.default('beginner'),
  concepts: z.array(z.string().trim().max(120)).max(50).default([]),
}).strict();

export const quizInput = z.object({
  topic: z.string().trim().min(2).max(200),
  level: levelSchema.default('beginner'),
  count: z.coerce.number().int().min(1).max(6).default(4),
}).strict();

export const flashcardCreateInput = z.object({
  question: z.string().trim().min(1).max(200),
  answer: z.string().trim().min(1).max(2000),
  source_concept: z.string().trim().max(120).default(''),
}).strict();

export const flashcardUpdateInput = z.object({
  due_at: z.string().datetime().optional(),
  streak: z.number().int().min(0).max(10000).optional(),
  question: z.string().trim().min(1).max(200).optional(),
  answer: z.string().trim().min(1).max(2000).optional(),
}).strict();

export const savedResearchInput = z.object({
  doi: z.string().trim().min(3).max(250),
  url: z.string().url().refine(value => value.startsWith('https://'), { message: 'Only HTTPS DOI links are allowed.' }),
  title: z.string().trim().min(1).max(500),
  authors: z.array(z.string().max(120)).max(30).default([]),
  publication: z.string().max(250).nullable().optional(),
  year: z.number().int().min(1000).max(2200).nullable().optional(),
  topic: z.string().trim().max(200).default(''),
  notes: z.string().trim().max(2000).default(''),
}).strict();

export const studySessionInput = z.object({
  kind: z.enum(['tutor', 'debate', 'quiz', 'lab', 'roadmap']),
  topic: z.string().trim().min(1).max(200),
  title: z.string().trim().min(1).max(200),
  payload: z.record(z.string(), z.unknown()).default({}),
  score: z.number().int().min(0).max(100).nullable().optional(),
}).strict();

export const progressInput = z.object({
  concept: z.string().trim().min(1).max(120),
  mastery: z.number().int().min(0).max(100),
  last_activity: z.string().trim().min(1).max(60).default('study'),
}).strict();
