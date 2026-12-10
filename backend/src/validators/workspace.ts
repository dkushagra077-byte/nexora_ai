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

