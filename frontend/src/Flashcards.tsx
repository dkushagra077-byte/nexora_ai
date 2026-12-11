import { useEffect, useState, type FormEvent } from 'react';
import { Sparkles } from 'lucide-react';
import { FeatureHelpButton } from './FeatureHelp';
import { guides } from './guides';
import { api, publicApi, type CloudFlashcard, type TutorResponse } from './services';

type Card = { id: string; question: string; answer: string; due: number; streak: number; source_concept?: string };

const day = 86_400_000;

function readCards(key: string): Card[] {
  const stored: unknown = JSON.parse(localStorage.getItem(key) ?? '[]');
  if (!Array.isArray(stored)) throw new Error('Invalid flashcard data');
  for (const card of stored) {
    if (!card || typeof card.id !== 'string' || typeof card.question !== 'string' ||
      typeof card.answer !== 'string' || !Number.isFinite(card.due) ||
      !Number.isInteger(card.streak) || card.streak < 0) {
      throw new Error('Invalid flashcard data');
    }
  }
  return stored;
}

function fromCloud(card: CloudFlashcard): Card {
  return {
    id: card.id,
    question: card.question,
    answer: card.answer,
    source_concept: card.source_concept,
    due: Date.parse(card.due_at),
    streak: card.streak,
  };
}

export default function Flashcards({ owner, token = '' }: { owner: string; token?: string }) {
  const key = 'nexora-flashcards:' + owner;
  const [initial] = useState(() => {
    try { return { cards: readCards(key), error: '' }; }
    catch { return { cards: [], error: 'Saved flashcards could not be read in this browser.' }; }
  });
  const [cards, setCards] = useState<Card[]>(initial.cards);
  const [revealed, setRevealed] = useState<string>();
  const [message, setMessage] = useState(initial.error);
  const [now, setNow] = useState(Date.now);
  const [topic, setTopic] = useState('');
  const [generating, setGenerating] = useState(false);

  useEffect(() => {
    if (!token) return;
    let active = true;
    api<CloudFlashcard[]>('/flashcards', token).then(remote => {
      if (active) setCards(remote.map(fromCloud));
    }).catch(error => {
      if (active) setMessage((error as Error).message);
    });
    return () => { active = false; };
  }, [token]);

  const due = cards.filter(card => card.due <= now).sort((a, b) => a.due - b.due);
  const current = due[0];
  const nextDue = cards.reduce((next, card) => card.due > now ? Math.min(next, card.due) : next, Infinity);

  useEffect(() => {
    if (!Number.isFinite(nextDue)) return;
    const timer = window.setTimeout(() => setNow(Date.now()), Math.min(2_147_483_647, Math.max(1, nextDue - Date.now())));
    return () => window.clearTimeout(timer);
  }, [nextDue, now]);

  function save(change: (latest: Card[]) => Card[], confirmation: string) {
    try {
      const next = change(readCards(key));
      localStorage.setItem(key, JSON.stringify(next));
      setCards(next);
      setNow(Date.now());
      setMessage(confirmation);
      return true;
    } catch {
      setMessage('Flashcards could not be saved in this browser.');
      return false;
    }
  }

  async function addCard(question: string, answer: string, source_concept = '') {
    if (token) {
      const created = await api<CloudFlashcard>('/flashcards', token, {
        method: 'POST',
        body: JSON.stringify({ question, answer, source_concept }),
      });
      setCards(latest => [...latest, fromCloud(created)]);
      setNow(Date.now());
      setMessage('Flashcard saved to your account.');
      return true;
    }
    const card = { id: crypto.randomUUID(), question, answer, source_concept, due: Date.now(), streak: 0 };
    return save(latest => [...latest, card], 'Flashcard added.');
  }

  async function add(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const question = String(data.get('question') ?? '').trim();
    const answer = String(data.get('answer') ?? '').trim();
    if (!question || !answer) {
      setMessage('Enter both a question and an answer.');
      return;
    }
    try {
      if (await addCard(question, answer)) form.reset();
    } catch (error) { setMessage((error as Error).message); }
  }

  async function generateFromConcept(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!topic.trim()) return;
    setGenerating(true);
    setMessage('');
    try {
      const res = await publicApi<TutorResponse>('/tutor/ask', {
        method: 'POST',
        body: JSON.stringify({ question: `Summarize the key concept of ${topic.trim()}`, concept: topic.trim(), level: 'beginner' }),
      });
      await addCard(res.flashcard.question, res.flashcard.answer, topic.trim());
      setTopic('');
    } catch (error) {
      setMessage((error as Error).message);
    } finally { setGenerating(false); }
  }

  async function review(card: Card, remembered: boolean) {
    const nextStreak = remembered ? card.streak + 1 : 0;
    const delay = remembered ? Math.min(30, 2 ** (nextStreak - 1)) * day : 10 * 60_000;
    const nextDueAt = Date.now() + delay;

    if (token) {
      try {
        const updated = await api<CloudFlashcard>('/flashcards/' + card.id, token, {
          method: 'PATCH',
          body: JSON.stringify({ streak: nextStreak, due_at: new Date(nextDueAt).toISOString() }),
        });
        setCards(latest => latest.map(item => item.id === card.id ? fromCloud(updated) : item));
        setRevealed(undefined);
        setNow(Date.now());
        setMessage('Review recorded.');
      } catch (error) { setMessage((error as Error).message); }
      return;
    }

    function update(latest: Card[]) {
      return latest.map(item => {
        if (item.id !== card.id || item.due !== card.due) return item;
        return { ...item, streak: nextStreak, due: nextDueAt };
      });
    }
    if (save(update, 'Review recorded.')) setRevealed(undefined);
  }

  async function removeCard(card: Card) {
    if (!window.confirm('Delete this flashcard and its review schedule?')) return;
    if (token) {
      try {
        await api<void>('/flashcards/' + card.id, token, { method: 'DELETE' });
        setCards(latest => latest.filter(item => item.id !== card.id));
        setMessage('Flashcard deleted.');
      } catch (error) { setMessage((error as Error).message); }
      return;
    }
    save(latest => latest.filter(item => item.id !== card.id), 'Flashcard deleted.');
  }

  return <section className="panel text-page">
    <div className="feature-heading"><h1>Flashcards</h1><FeatureHelpButton guide={guides.flashcards}/></div>
    <p>{token ? 'Cards and spaced-repetition schedules are synced to your account.' : 'Cards and review schedules are saved in this browser. Remembered cards return after progressively longer intervals.'}</p>
    <form onSubmit={add}>
      <label>Question<input name="question" required maxLength={200}/></label>
      <label>Answer<textarea name="answer" required maxLength={2000}/></label>
      <button className="primary">Add flashcard</button>
    </form>
    <form className="inline-form" onSubmit={generateFromConcept}>
      <label>Generate card from concept<input value={topic} onChange={event => setTopic(event.target.value)} maxLength={120} placeholder="e.g. Gradient descent"/></label>
      <button className="subtle" type="submit" disabled={generating || !topic.trim()}><Sparkles size={15}/> {generating ? 'Generating…' : 'Generate card'}</button>
    </form>
    {message && <p className="feedback" role="status">{message}</p>}
    <section aria-label="Review flashcards">
      <h2>Review</h2>
      <p>{due.length} due · {cards.length} total</p>
      {current ? <div>
        <h3>{current.question}</h3>
        {revealed === current.id ? <>
          <p>{current.answer}</p>
          <div className="actions">
            <button className="subtle" onClick={() => review(current, false)}>Review again in 10 minutes</button>
            <button className="primary" onClick={() => review(current, true)}>Remembered</button>
          </div>
        </> : <button className="subtle" onClick={() => setRevealed(current.id)}>Show answer</button>}
      </div> : <p>{cards.length ? 'You’re caught up.' : 'Add a flashcard to start reviewing.'}</p>}
    </section>
    {cards.length > 0 && <details className="advanced-controls">
      <summary>Manage flashcards</summary>
      <ul className="publications">{cards.map(card => <li key={card.id}>
        <h3>{card.question}</h3>
        <p>{card.answer}</p>
        <p>Next review {new Date(card.due).toLocaleString()}</p>
        <button className="subtle" onClick={() => removeCard(card)}>Delete flashcard</button>
      </li>)}</ul>
    </details>}
  </section>;
}
