import { useEffect, useState, type FormEvent } from 'react';
import { Download, ExternalLink, Search, Trash2 } from 'lucide-react';
import { FeatureHelpButton } from './FeatureHelp';
import { guides } from './guides';
import {
  api,
  readLocalList,
  recordMasteryProgress,
  writeLocalList,
  type LearningProgress,
  type SavedResearch,
  type StudySession,
} from './services';

export default function VaultPage({ token = '', owner = 'guest' }: { token?: string; owner?: string }) {
  const [research, setResearch] = useState<SavedResearch[]>(() => readLocalList('nexora-vault-research:' + owner));
  const [sessions, setSessions] = useState<StudySession[]>(() => readLocalList('nexora-vault-sessions:' + owner));
  const [progress, setProgress] = useState<LearningProgress[]>(() => readLocalList('nexora-vault-progress:' + owner));
  const [filter, setFilter] = useState('');
  const [conceptName, setConceptName] = useState('');
  const [conceptMastery, setConceptMastery] = useState(60);
  const [status, setStatus] = useState('');

  useEffect(() => {
    if (!token) return;
    let active = true;
    Promise.all([
      api<SavedResearch[]>('/research/saved', token),
      api<StudySession[]>('/sessions', token),
      api<LearningProgress[]>('/progress', token),
    ]).then(([r, s, p]) => {
      if (!active) return;
      setResearch(r);
      setSessions(s);
      setProgress(p);
    }).catch(error => {
      if (active) setStatus((error as Error).message);
    });
    return () => { active = false; };
  }, [token]);

  const query = filter.trim().toLowerCase();
  const filteredResearch = research.filter(item =>
    !query || [item.title, item.topic, item.doi].join(' ').toLowerCase().includes(query),
  );
  const filteredSessions = sessions.filter(item =>
    !query || [item.kind, item.topic, item.title].join(' ').toLowerCase().includes(query),
  );

  const localCards = readLocalList<{ id: string; due: number }>('nexora-flashcards:' + owner);
  const avgMastery = progress.length
    ? Math.round(progress.reduce((sum, item) => sum + item.mastery, 0) / progress.length)
    : 0;
  const scoredSessions = sessions.filter(s => typeof s.score === 'number');
  const avgScore = scoredSessions.length
    ? Math.round(scoredSessions.reduce((sum, s) => sum + (s.score ?? 0), 0) / scoredSessions.length)
    : null;

  async function removeResearch(id: string) {
    if (token) {
      await api<void>('/research/saved/' + id, token, { method: 'DELETE' });
      setResearch(current => current.filter(item => item.id !== id));
      return;
    }
    const next = research.filter(item => item.id !== id);
    writeLocalList('nexora-vault-research:' + owner, next);
    setResearch(next);
  }

  async function removeSession(id: string) {
    if (token) {
      await api<void>('/sessions/' + id, token, { method: 'DELETE' });
      setSessions(current => current.filter(item => item.id !== id));
      return;
    }
    const next = sessions.filter(item => item.id !== id);
    writeLocalList('nexora-vault-sessions:' + owner, next);
    setSessions(next);
  }

  async function updateMastery(event: FormEvent) {
    event.preventDefault();
    if (!conceptName.trim()) return;
    try {
      const saved = await recordMasteryProgress(token, owner, conceptName.trim(), conceptMastery, 'vault-check');
      setProgress(current => [saved, ...current.filter(p => p.id !== saved.id)]);
      setConceptName('');
      setStatus(`Recorded ${saved.mastery}% mastery for "${saved.concept}".`);
    } catch (error) {
      setStatus((error as Error).message);
    }
  }

  async function exportAll() {
    try {
      const payload = token
        ? await api<Record<string, unknown>>('/account/export', token)
        : {
          exportedAt: new Date().toISOString(),
          mode: 'local-browser',
          research,
          sessions,
          progress,
          flashcards: localCards,
        };
      const url = URL.createObjectURL(new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' }));
      const anchor = Object.assign(document.createElement('a'), { href: url, download: 'nexora-workspace-export.json' });
      anchor.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      setStatus('Workspace export downloaded.');
    } catch (error) {
      setStatus((error as Error).message);
    }
  }

  return <section className="panel text-page">
    <div className="feature-heading"><h1>Knowledge Vault &amp; Analytics</h1><FeatureHelpButton guide={guides.vault}/></div>
    <p>Review saved publications, AI study sessions, concept mastery, and export your learning archive.</p>

    <div className="metrics-grid" aria-label="Learning analytics">
      <div className="metric-tile"><strong>{research.length}</strong><span>Saved papers</span></div>
      <div className="metric-tile"><strong>{sessions.length}</strong><span>Study sessions</span></div>
      <div className="metric-tile"><strong>{avgMastery}%</strong><span>Average mastery</span></div>
      <div className="metric-tile"><strong>{avgScore !== null ? avgScore + '%' : '—'}</strong><span>Assessment avg</span></div>
    </div>

    <div className="actions" style={{ margin: '14px 0' }}>
      <label style={{ flex: 1, minWidth: 220 }}><Search size={15}/> Filter vault<input type="search" value={filter} onChange={e => setFilter(e.target.value)} placeholder="Filter papers or sessions…"/></label>
      <button type="button" className="subtle" onClick={exportAll}><Download size={16}/> Export archive</button>
    </div>

    {status && <p className="feedback" role="status">{status}</p>}

    <h2>Concept mastery</h2>
    <form className="inline-form" onSubmit={updateMastery}>
      <label>Concept<input value={conceptName} onChange={e => setConceptName(e.target.value)} maxLength={120} placeholder="e.g. Linear regression" required/></label>
      <label>Mastery ({conceptMastery}%)<input type="range" min={0} max={100} value={conceptMastery} onChange={e => setConceptMastery(Number(e.target.value))}/></label>
      <button className="primary" type="submit">Log mastery</button>
    </form>
    {progress.length ? <ul className="publications">{progress.map(item => <li key={item.id}>
      <div className="actions" style={{ justifyContent: 'space-between' }}>
        <strong>{item.concept}</strong>
        <span>{item.mastery}% · {item.last_activity}</span>
      </div>
      <div className="mastery-bar" aria-hidden="true"><span style={{ width: item.mastery + '%' }}/></div>
    </li>)}</ul> : <p>Complete quizzes, labs, or log a concept above to track mastery.</p>}

    <h2 style={{ marginTop: 22 }}>Saved publications</h2>
    {filteredResearch.length ? <ul className="publications">{filteredResearch.map(item => <li key={item.id}>
      <a className="text-link" href={item.url} target="_blank" rel="noreferrer">{item.title} <ExternalLink size={15}/></a>
      <p>{[item.authors.join(', '), item.publication, item.year, item.topic].filter(Boolean).join(' · ')}</p>
      <div className="actions" style={{ justifyContent: 'space-between' }}>
        <small>{item.doi}</small>
        <button type="button" className="subtle" onClick={() => removeResearch(item.id)}><Trash2 size={14}/> Remove</button>
      </div>
    </li>)}</ul> : <p>No saved publications yet. Save papers from Research Studio.</p>}

    <h2 style={{ marginTop: 22 }}>Study sessions</h2>
    {filteredSessions.length ? <ul className="publications">{filteredSessions.map(item => <li key={item.id}>
      <div className="actions" style={{ justifyContent: 'space-between' }}>
        <div><strong>{item.title}</strong> <small>({item.kind}{typeof item.score === 'number' ? ` · ${item.score}%` : ''})</small></div>
        <button type="button" className="subtle" onClick={() => removeSession(item.id)}><Trash2 size={14}/> Remove</button>
      </div>
      <p>{item.topic} · {new Date(item.created_at).toLocaleString()}</p>
    </li>)}</ul> : <p>No saved study sessions yet. Save notes from Tutor, Debate, or Roadmap &amp; Quizzes.</p>}
  </section>;
}
