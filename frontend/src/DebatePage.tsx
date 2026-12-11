import { useState, type FormEvent } from 'react';
import { BookmarkPlus, MessageSquare, RotateCcw } from 'lucide-react';
import { FeatureHelpButton } from './FeatureHelp';
import { guides } from './guides';
import { publicApi, recordMasteryProgress, saveStudySession, type DebateResponse } from './services';

const presetClaims = [
  'Simple interpretable models should be preferred before deep neural networks.',
  'Correlation is never enough on its own to justify a causal intervention.',
  'Automated summaries reduce understanding unless learners verify primary sources.',
];

type DebateEntry = { speaker: 'user' | 'socrates'; text: string; meta?: DebateResponse };

export default function DebatePage({ token = '', owner = 'guest' }: { token?: string; owner?: string }) {
  const [topic, setTopic] = useState(presetClaims[0]);
  const [stance, setStance] = useState<'for' | 'against'>('for');
  const [argument, setArgument] = useState('');
  const [turns, setTurns] = useState<DebateEntry[]>([]);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState('');

  const latestMeta = [...turns].reverse().find(t => t.meta)?.meta;

  async function submitTurn(event: FormEvent) {
    event.preventDefault();
    const text = argument.trim();
    if (text.length < 5) {
      setStatus('Write at least a brief argument (5+ characters) to challenge Socrates.');
      return;
    }
    setBusy(true);
    setStatus('');
    try {
      const response = await publicApi<DebateResponse>('/debate/turn', {
        method: 'POST',
        body: JSON.stringify({
          topic: topic.trim(),
          stance,
          argument: text,
          turns: turns.map(t => ({ speaker: t.speaker, text: t.text })).slice(-12),
        }),
      });
      setTurns(current => [
        ...current,
        { speaker: 'user', text },
        { speaker: 'socrates', text: `${response.reply} ${response.question}`, meta: response },
      ]);
      setArgument('');
      const avgPct = Math.round(((response.rubric.clarity + response.rubric.evidence + response.rubric.reasoning) / 30) * 100);
      await recordMasteryProgress(token, owner, topic.trim().slice(0, 80), avgPct, 'socratic-debate');
    } catch (error) {
      setStatus((error as Error).message);
    } finally { setBusy(false); }
  }

  async function saveDebate() {
    if (!turns.length) return;
    const score = latestMeta
      ? Math.round(((latestMeta.rubric.clarity + latestMeta.rubric.evidence + latestMeta.rubric.reasoning) / 30) * 100)
      : null;
    try {
      await saveStudySession(token, owner, {
        kind: 'debate',
        topic: topic.trim(),
        title: `Debate (${stance}): ${topic.trim().slice(0, 50)}`,
        payload: { stance, turns: turns.map(t => ({ speaker: t.speaker, text: t.text })) },
        score,
      });
      setStatus('Debate transcript saved to Knowledge Vault.');
    } catch (error) {
      setStatus((error as Error).message);
    }
  }

  return <section className="panel text-page">
    <div className="feature-heading"><h1>Socratic Debate</h1><FeatureHelpButton guide={guides.debate}/></div>
    <p>Stress-test an argument against Socratic counter-questions and track clarity, evidence, and reasoning.</p>

    <div className="actions" style={{ marginBottom: 10 }}>
      {presetClaims.map((claim, idx) => <button key={claim} type="button" className="subtle" onClick={() => { setTopic(claim); setTurns([]); }}>
        Topic {idx + 1}
      </button>)}
    </div>

    <form onSubmit={submitTurn}>
      <label>Debate claim<input value={topic} onChange={e => setTopic(e.target.value)} minLength={3} maxLength={240} required/></label>
      <label>Your stance<select value={stance} onChange={e => setStance(e.target.value as 'for' | 'against')}>
        <option value="for">Defending the claim (For)</option>
        <option value="against">Challenging the claim (Against)</option>
      </select></label>
      <label>Your argument<textarea value={argument} onChange={e => setArgument(e.target.value)} minLength={5} maxLength={1500} required placeholder="State your reasoning, evidence, or boundary condition…"/></label>
      <div className="actions">
        <button className="primary" type="submit" disabled={busy}><MessageSquare size={16}/> {busy ? 'Responding…' : 'Submit argument'}</button>
        {turns.length > 0 && <>
          <button type="button" className="subtle" onClick={saveDebate}><BookmarkPlus size={15}/> Save to Vault</button>
          <button type="button" className="subtle" onClick={() => setTurns([])}><RotateCcw size={15}/> Reset</button>
        </>}
      </div>
    </form>

    {status && <p className="feedback" role="status">{status}</p>}

    {latestMeta && <div className="metrics-grid" aria-label="Argument rubric">
      <div className="metric-tile"><strong>{latestMeta.rubric.clarity}/10</strong><span>Clarity</span></div>
      <div className="metric-tile"><strong>{latestMeta.rubric.evidence}/10</strong><span>Evidence</span></div>
      <div className="metric-tile"><strong>{latestMeta.rubric.reasoning}/10</strong><span>Reasoning</span></div>
    </div>}
    {latestMeta && <p className="feedback"><strong>Coach tip:</strong> {latestMeta.coachTip}</p>}

    {turns.map((turn, idx) => <article key={idx} className="studio-card">
      <strong>{turn.speaker === 'user' ? `You (${stance})` : 'Socrates'}</strong>
      <p>{turn.text}</p>
    </article>)}
  </section>;
}
