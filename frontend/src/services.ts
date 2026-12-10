import { createClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL;
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;
export const auth = url && key ? createClient(url, key, { auth: { flowType: 'pkce' } }) : null;

export async function api<T>(path: string, token: string, init?: RequestInit): Promise<T> {
  const response = await fetch((import.meta.env.VITE_API_URL ?? '') + '/api/v1' + path, {
    ...init,
    headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
  });
  const result = await response.json();
  if (!response.ok) throw new Error(result.error ?? 'The request could not be completed.');
  return result as T;
}

export type Profile = { display_name: string; goal: string; level: string };
export type Concept = { id: string; label: string; notes: string; x: number; y: number };
export type Connection = { id: string; source: string; target: string };
export type Graph = {
  id: string; name: string; revision: number;
  document: { nodes: Concept[]; edges: Connection[] };
};
