import { createClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL;
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;
export const auth = url && key ? createClient(url, key, { auth: { flowType: 'pkce' } }) : null;

const apiBase = (import.meta.env.VITE_API_URL ?? '') + '/api/v1';

export async function api<T>(path: string, token: string, init?: RequestInit): Promise<T> {
  const response = await fetch(apiBase + path, {
    ...init,
    headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json', ...init?.headers },
  });
  if (response.status === 204) return undefined as T;
  const result = await response.json();
  if (!response.ok) throw new Error(result.error ?? 'The request could not be completed.');
  return result as T;
}

export async function publicApi<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(apiBase + path, {
    ...init,
    headers: { 'Content-Type': 'application/json', ...init?.headers },
  });
  const result = await response.json();
  if (!response.ok) throw new Error(result.error ?? 'The request could not be completed.');
  return result as T;
}

export type Level = 'beginner' | 'intermediate' | 'advanced';
export type Profile = { display_name: string; goal: string; level: Level };
export type Concept = { id: string; label: string; notes: string; x: number; y: number };
export type Connection = { id: string; source: string; target: string; label?: string };
export type Graph = {
  id: string; name: string; revision: number;
  document: { nodes: Concept[]; edges: Connection[] };
};

export type Publication = {
  doi: string; url: string; title: string; authors: string[]; publication: string | null; year: number | null;
};

export type SavedResearch = Publication & {
  id: string; topic: string; notes: string; created_at: string;
};

export type StudySession = {
  id: string;
  kind: 'tutor' | 'debate' | 'quiz' | 'lab' | 'roadmap';
  topic: string;
  title: string;
  payload: Record<string, unknown>;
  score?: number | null;
  created_at: string;
};

export type LearningProgress = {
  id: string; concept: string; mastery: number; last_activity: string; updated_at: string;
};

export type CloudFlashcard = {
  id: string; question: string; answer: string; source_concept: string; due_at: string; streak: number;
};

export type SynthesisResponse = {
  mode: 'gemini' | 'structured';
  summary: string;
  themes: string[];
  openQuestions: string[];
  suggestedConcepts: { label: string; notes: string; relation: string }[];
};

export type ConceptExpandResponse = {
  mode: 'gemini' | 'structured';
  suggestions: { label: string; notes: string; relation: string }[];
};

export type TutorResponse = {
  mode: 'gemini' | 'structured';
  answer: string;
  example: string;
  pitfall: string;
  followUp: string;
  flashcard: { question: string; answer: string };
};

export type DebateResponse = {
  mode: 'gemini' | 'structured';
  reply: string;
  question: string;
  rubric: { clarity: number; evidence: number; reasoning: number };
  coachTip: string;
};

export type RoadmapResponse = {
  mode: 'gemini' | 'structured';
  overview: string;
  stages: { title: string; focus: string; actions: string[]; checkpoint: string }[];
};

export type QuizResponse = {
  mode: 'gemini' | 'structured';
  questions: { prompt: string; options: string[]; correctIndex: number; explanation: string }[];
};

export function readLocalList<T>(storageKey: string): T[] {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(storageKey) ?? '[]');
    return Array.isArray(parsed) ? (parsed as T[]) : [];
  } catch { return []; }
}

export function writeLocalList<T>(storageKey: string, items: T[]) {
  localStorage.setItem(storageKey, JSON.stringify(items));
}

export async function saveResearchToVault(
  token: string,
  owner: string,
  item: Publication & { topic: string; notes?: string },
): Promise<SavedResearch> {
  if (token) {
    return api<SavedResearch>('/research/saved', token, {
      method: 'POST',
      body: JSON.stringify({ ...item, notes: item.notes ?? '' }),
    });
  }
  const key = 'nexora-vault-research:' + owner;
  const current = readLocalList<SavedResearch>(key);
  const entry: SavedResearch = {
    ...item,
    id: current.find(r => r.doi === item.doi)?.id ?? crypto.randomUUID(),
    notes: item.notes ?? '',
    created_at: new Date().toISOString(),
  };
  writeLocalList(key, [entry, ...current.filter(r => r.doi !== item.doi)]);
  return entry;
}

export async function saveStudySession(
  token: string,
  owner: string,
  session: { kind: StudySession['kind']; topic: string; title: string; payload: Record<string, unknown>; score?: number | null },
): Promise<StudySession> {
  if (token) {
    return api<StudySession>('/sessions', token, {
      method: 'POST',
      body: JSON.stringify(session),
    });
  }
  const key = 'nexora-vault-sessions:' + owner;
  const entry: StudySession = {
    id: crypto.randomUUID(),
    ...session,
    created_at: new Date().toISOString(),
  };
  const current = readLocalList<StudySession>(key);
  writeLocalList(key, [entry, ...current].slice(0, 100));
  return entry;
}

export async function recordMasteryProgress(
  token: string,
  owner: string,
  concept: string,
  mastery: number,
  last_activity: string,
): Promise<LearningProgress> {
  const clamped = Math.max(0, Math.min(100, Math.round(mastery)));
  if (token) {
    return api<LearningProgress>('/progress', token, {
      method: 'PUT',
      body: JSON.stringify({ concept, mastery: clamped, last_activity }),
    });
  }
  const key = 'nexora-vault-progress:' + owner;
  const current = readLocalList<LearningProgress>(key);
  const existing = current.find(p => p.concept.toLowerCase() === concept.toLowerCase());
  const entry: LearningProgress = {
    id: existing?.id ?? crypto.randomUUID(),
    concept,
    mastery: clamped,
    last_activity,
    updated_at: new Date().toISOString(),
  };
  writeLocalList(key, [entry, ...current.filter(p => p.id !== entry.id)]);
  return entry;
}

export function addLocalFlashcard(owner: string, question: string, answer: string) {
  const key = 'nexora-flashcards:' + owner;
  const current = readLocalList<{ id: string; question: string; answer: string; due: number; streak: number }>(key);
  const next = [...current, { id: crypto.randomUUID(), question, answer, due: Date.now(), streak: 0 }];
  writeLocalList(key, next);
}
