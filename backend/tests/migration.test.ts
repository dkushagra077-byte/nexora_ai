import { readFile } from 'node:fs/promises';
import { PGlite } from '@electric-sql/pglite';
import { expect, it } from 'vitest';

it('isolates private graphs and profiles across two identities', async () => {
  const db = new PGlite();
  try {
    await db.exec(`
      create schema auth;
      create schema extensions;
      create role anon;
      create role authenticated;
      create table auth.users (id uuid primary key);
      create function auth.uid() returns uuid language sql stable as $$
        select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid
      $$;
      grant usage on schema auth to authenticated;
    `);
    await db.exec(await readFile(new URL('../../supabase/migrations/202612100001_foundation.sql', import.meta.url), 'utf8'));
    await db.exec(await readFile(new URL('../../supabase/migrations/202612100003_graph_versions.sql', import.meta.url), 'utf8'));
    await db.exec(await readFile(new URL('../../supabase/migrations/202612100004_learning_modules.sql', import.meta.url), 'utf8'));
    const alice = crypto.randomUUID();
    const bob = crypto.randomUUID();
    await db.query('insert into auth.users values ($1), ($2)', [alice, bob]);
    await db.exec('set role authenticated');
    await db.query("select set_config('request.jwt.claim.sub', $1, false)", [alice]);
    await db.query("insert into public.profiles values ($1, 'Alice', 'Study math', 'beginner')", [alice]);
    const created = await db.query<{ id: string }>("insert into public.graphs (name) values ('Alice graph') returning id");
    const id = created.rows[0].id;
    await db.query("insert into public.flashcards (question, answer, source_concept) values ('Q1', 'A1', 'Statistics')");
    await db.query("insert into public.research_items (doi, url, title, topic) values ('10.1000/test', 'https://doi.org/10.1000/test', 'Test Paper', 'ML')");
    await db.query("insert into public.study_sessions (kind, topic, title, score) values ('debate', 'Overfitting', 'Debate #1', 85)");
    await db.query("insert into public.learning_progress (concept, mastery) values ('Linear regression', 75)");
    expect((await db.query('select * from public.graphs')).rows).toHaveLength(1);
    expect((await db.query('select revision from public.graph_versions')).rows).toEqual([{ revision: 0 }]);
    await db.query("update public.graphs set name = 'Revised', revision = 1 where id = $1 and revision = 0", [id]);
    expect((await db.query('select revision from public.graph_versions order by revision')).rows).toEqual([{ revision: 0 }, { revision: 1 }]);
    expect((await db.query("update public.graphs set revision = 1 where id = $1 and revision = 0 returning id", [id])).rows).toHaveLength(0);
    await db.query("select set_config('request.jwt.claim.sub', $1, false)", [bob]);
    expect((await db.query('select * from public.graphs')).rows).toHaveLength(0);
    expect((await db.query('select * from public.profiles')).rows).toHaveLength(0);
    expect((await db.query('select * from public.graph_versions')).rows).toHaveLength(0);
    expect((await db.query('select * from public.flashcards')).rows).toHaveLength(0);
    expect((await db.query('select * from public.research_items')).rows).toHaveLength(0);
    expect((await db.query('select * from public.study_sessions')).rows).toHaveLength(0);
    expect((await db.query('select * from public.learning_progress')).rows).toHaveLength(0);
    expect((await db.query("update public.graphs set name = 'Changed' where id = $1 returning id", [id])).rows).toHaveLength(0);
    await expect(db.query("insert into public.graphs (owner_id, name) values ($1, 'Forged')", [alice])).rejects.toThrow(/row-level security/i);
    await expect(db.query("insert into public.flashcards (owner_id, question, answer) values ($1, 'Q', 'A')", [alice])).rejects.toThrow(/row-level security/i);
    await db.exec('set role anon');
    await expect(db.query('select * from public.graphs')).rejects.toThrow(/permission denied/i);
    await expect(db.query('select * from public.flashcards')).rejects.toThrow(/permission denied/i);
  } finally { await db.close(); }
}, 30_000);
