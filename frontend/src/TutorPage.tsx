import { useState, type FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { BookmarkPlus, GraduationCap, Layers, Send } from 'lucide-react';
import { FeatureHelpButton } from './FeatureHelp';
import { guides } from './guides';
import {
  addLocalFlashcard,
  api,
  publicApi,
  recordMasteryProgress,
  saveStudySession,
  type Level,
  type TutorResponse,
} from './services';

type Turn = { question: string; response: TutorResponse };

export default function TutorPage({
  token = '',
  owner = 'guest',
  defaultGoal = '',
  defaultLevel = 'beginner',
}: {
  token?: string;
  owner?: string;
  defaultGoal?: string;
  defaultLevel?: Level;
}) {
  const [params] = useSearchParams();
  const [concept, setConcept] = useState(params.get('concept') ?? '');
  const [level, setLevel] = useState<Level>(defaultLevel);
  const [question, setQuestion] = useState('');
  const [turns, setTurns] = useState<Turn[]>([]);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState('');

  async function ask(event: FormEvent) {
    event.preventDefault();
    const prompt = question.trim();
    if (!prompt) return;
    setBusy(true);
    setStatus('');
    try {
      const history = turns.flatMap(t => [
        { role: 'user' as const, content: t.question },
        { role: 'assistant' as const, content: t.response.answer },
      ]).slice(-8);
      const response = await publicApi<TutorResponse>('/tutor/ask', {
        method: 'POST',
        body: JSON.stringify({
          question: prompt,
          concept: concept.trim() || undefined,
          goal: defaultGoal || undefined,
          level,
          history,
        }),
      });
      setTurns(current => [...current, { question: prompt, response }]);
      setQuestion('');
      await recordMasteryProgress(token, owner, concept.trim() || prompt.slice(0, 60), 45, 'tutor-session');
    } catch (error) {
      setStatus((error as Error).message);
    } finally { setBusy(false); }
  }

  async function saveCard(card: TutorResponse['flashcard']) {
    try {
      if (token) {
        await api('/flashcards', token, {
          method: 'POST',
          body: JSON.stringify({ ...card, source_concept: concept.trim() }),
        });
      } else {
        addLocalFlashcard(owner, card.question, card.answer);
      }
      setStatus('Flashcard added to your deck.');
    } catch (error) {
      setStatus((error as Error).message);
    }
  }

  async function saveSession(turn: Turn) {
    try {
      await saveStudySession(token, owner, {
        kind: 'tutor',
        topic: concept.trim() || turn.question.slice(0, 80),
        title: `Tutor: ${(concept.trim() || turn.question).slice(0, 60)}`,
        payload: { question: turn.question, answer: turn.response.answer, level },
      });
      setStatus('Tutor session saved to Knowledge Vault.');
    } catch (error) {
      setStatus((error as Error).message);
    }
  }

  return <section className="panel text-page">
    <div className="feature-heading"><h1>AI Tutor</h1><FeatureHelpButton guide={guides.tutor}/></div>
    <p>Ask focused questions, switch depth between beginner and advanced, and turn insights into flashcards.</p>
    <form onSubmit={ask}>
      <div className="year-fields">
        <label>Concept (optional)<input value={concept} onChange={e => setConcept(e.target.value)} maxLength={120} placeholder="e.g. Gradient descent"/></label>
        <label>Explanation depth<select value={level} onChange={e => setLevel(e.target.value as Level)}>
          <option value="beginner">Beginner</option>
          <option value="intermediate">Intermediate</option>
          <option value="advanced">Advanced</option>
        </select></label>
      </div>
      <label>Your question<textarea value={question} onChange={e => setQuestion(e.target.value)} minLength={2} maxLength={1000} required placeholder="What intuition or step would you like clarified?"/></label>
      <div className="actions">
        <button className="primary" type="submit" disabled={busy}><Send size={16}/> {busy ? 'Thinking…' : 'Ask Tutor'}</button>
        <Link className="text-link" to="/flashcards"><Layers size={15}/> Open Flashcards</Link>
      </div>
    </form>
    {status && <p className="feedback" role="status">{status}</p>}
    {turns.map((turn, idx) => <article key={idx} className="studio-card" aria-label={`Tutor response ${idx + 1}`}>
      <p><strong>You asked:</strong> {turn.question}</p>
      <h3>Explanation ({turn.response.mode === 'gemini' ? 'AI' : 'Structured'})</h3>
      <p>{turn.response.answer}</p>
      <p><strong>Worked example:</strong> {turn.response.example}</p>
      <p><strong>Watch out for:</strong> {turn.response.pitfall}</p>
      <p><strong>Check yourself:</strong> {turn.response.followUp}</p>
      <div className="actions">
        <button type="button" className="subtle" onClick={() => setQuestion(turn.response.followUp)}>
          <GraduationCap size={15}/> Answer follow-up
        </button>
        <button type="button" className="subtle" onClick={() => saveCard(turn.response.flashcard)}>
          <Layers size={15}/> Add flashcard
        </button>
        <button type="button" className="subtle" onClick={() => saveSession(turn)}>
          <BookmarkPlus size={15}/> Save to Vault
        </button>
      </div>
    </article>)}
  </section>;
}
