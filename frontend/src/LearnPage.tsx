import { useState, type FormEvent } from 'react';
import { BookmarkPlus, CheckCircle2, Compass, HelpCircle } from 'lucide-react';
import { FeatureHelpButton } from './FeatureHelp';
import { guides } from './guides';
import {
  publicApi,
  recordMasteryProgress,
  saveStudySession,
  type Level,
  type QuizResponse,
  type RoadmapResponse,
} from './services';

export default function LearnPage({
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
  const [goal, setGoal] = useState(defaultGoal || 'Understand machine learning foundations');
  const [level, setLevel] = useState<Level>(defaultLevel);
  const [conceptsInput, setConceptsInput] = useState('Statistics, Linear regression, Gradient descent');
  const [roadmap, setRoadmap] = useState<RoadmapResponse | null>(null);
  const [completedActions, setCompletedActions] = useState<string[]>([]);
  const [roadmapBusy, setRoadmapBusy] = useState(false);

  const [quizTopic, setQuizTopic] = useState('Linear regression');
  const [quiz, setQuiz] = useState<QuizResponse | null>(null);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [submittedQuiz, setSubmittedQuiz] = useState(false);
  const [quizBusy, setQuizBusy] = useState(false);
  const [status, setStatus] = useState('');

  async function buildRoadmap(event: FormEvent) {
    event.preventDefault();
    setRoadmapBusy(true);
    setStatus('');
    try {
      const concepts = conceptsInput.split(',').map(s => s.trim()).filter(Boolean).slice(0, 50);
      const res = await publicApi<RoadmapResponse>('/learn/roadmap', {
        method: 'POST',
        body: JSON.stringify({ goal: goal.trim(), level, concepts }),
      });
      setRoadmap(res);
      setCompletedActions([]);
    } catch (error) {
      setStatus((error as Error).message);
    } finally { setRoadmapBusy(false); }
  }

  function toggleAction(key: string) {
    setCompletedActions(current => current.includes(key) ? current.filter(i => i !== key) : [...current, key]);
  }

  async function startQuiz(event: FormEvent) {
    event.preventDefault();
    setQuizBusy(true);
    setSubmittedQuiz(false);
    setAnswers({});
    setStatus('');
    try {
      const res = await publicApi<QuizResponse>('/learn/quiz', {
        method: 'POST',
        body: JSON.stringify({ topic: quizTopic.trim(), level, count: 4 }),
      });
      setQuiz(res);
    } catch (error) {
      setStatus((error as Error).message);
    } finally { setQuizBusy(false); }
  }

  async function submitQuiz() {
    if (!quiz) return;
    setSubmittedQuiz(true);
    const correctCount = quiz.questions.filter((q, idx) => answers[idx] === q.correctIndex).length;
    const score = Math.round((correctCount / quiz.questions.length) * 100);
    try {
      await recordMasteryProgress(token, owner, quizTopic.trim(), score, 'concept-quiz');
      await saveStudySession(token, owner, {
        kind: 'quiz',
        topic: quizTopic.trim(),
        title: `Quiz: ${quizTopic.trim()} (${score}%)`,
        payload: { total: quiz.questions.length, correctCount },
        score,
      });
      setStatus(`Quiz scored ${score}% (${correctCount}/${quiz.questions.length}) and logged to Knowledge Vault.`);
    } catch (error) {
      setStatus((error as Error).message);
    }
  }

  async function saveRoadmap() {
    if (!roadmap) return;
    try {
      await saveStudySession(token, owner, {
        kind: 'roadmap',
        topic: goal.trim(),
        title: `Roadmap: ${goal.trim().slice(0, 50)}`,
        payload: { stages: roadmap.stages.length, completed: completedActions.length },
      });
      setStatus('Learning roadmap saved to Knowledge Vault.');
    } catch (error) {
      setStatus((error as Error).message);
    }
  }

  const totalActions = roadmap ? roadmap.stages.reduce((s, st) => s + st.actions.length, 0) : 0;

  return <section className="panel text-page">
    <div className="feature-heading"><h1>Adaptive Roadmap &amp; Assessments</h1><FeatureHelpButton guide={guides.learn}/></div>
    <p>Build a staged study roadmap aligned to your level and test your understanding with conceptual quizzes.</p>

    <h2>1. Adaptive study roadmap</h2>
    <form onSubmit={buildRoadmap}>
      <label>Learning goal<input value={goal} onChange={e => setGoal(e.target.value)} minLength={3} maxLength={500} required/></label>
      <div className="year-fields">
        <label>Current level<select value={level} onChange={e => setLevel(e.target.value as Level)}>
          <option value="beginner">Beginner</option>
          <option value="intermediate">Intermediate</option>
          <option value="advanced">Advanced</option>
        </select></label>
        <label>Focus concepts (comma-separated)<input value={conceptsInput} onChange={e => setConceptsInput(e.target.value)}/></label>
      </div>
      <div className="actions">
        <button className="primary" type="submit" disabled={roadmapBusy}><Compass size={16}/> {roadmapBusy ? 'Building…' : 'Generate roadmap'}</button>
        {roadmap && <button type="button" className="subtle" onClick={saveRoadmap}><BookmarkPlus size={15}/> Save roadmap</button>}
      </div>
    </form>

    {roadmap && <div className="studio-card" aria-label="Generated roadmap">
      <p>{roadmap.overview}</p>
      <p><strong>Progress:</strong> {completedActions.length} of {totalActions} actions completed</p>
      {roadmap.stages.map((stage, sIdx) => <div key={stage.title} style={{ marginTop: 14 }}>
        <h3>{stage.title}</h3>
        <p>{stage.focus}</p>
        <div className="interface-fields">
          {stage.actions.map((action, aIdx) => {
            const key = `${sIdx}:${aIdx}`;
            return <label key={key}>
              <input type="checkbox" checked={completedActions.includes(key)} onChange={() => toggleAction(key)}/>
              <span>{action}</span>
            </label>;
          })}
        </div>
        <small><strong>Checkpoint:</strong> {stage.checkpoint}</small>
      </div>)}
    </div>}

    <h2 style={{ marginTop: 26 }}>2. Concept assessment</h2>
    <form className="inline-form" onSubmit={startQuiz}>
      <label>Topic to assess<input value={quizTopic} onChange={e => setQuizTopic(e.target.value)} minLength={2} maxLength={200} required/></label>
      <button className="primary" type="submit" disabled={quizBusy}><HelpCircle size={16}/> {quizBusy ? 'Preparing…' : 'Start quiz'}</button>
    </form>

    {quiz && <div className="studio-card" aria-label="Concept quiz">
      {quiz.questions.map((q, qIdx) => <fieldset key={qIdx} className="quiz-question">
        <legend><strong>{qIdx + 1}. {q.prompt}</strong></legend>
        <div className="interface-fields">
          {q.options.map((opt, oIdx) => <label key={oIdx}>
            <input
              type="radio"
              name={`quiz-${qIdx}`}
              checked={answers[qIdx] === oIdx}
              disabled={submittedQuiz}
              onChange={() => setAnswers(current => ({ ...current, [qIdx]: oIdx }))}
            />
            <span>{opt}</span>
          </label>)}
        </div>
        {submittedQuiz && <p className={answers[qIdx] === q.correctIndex ? 'practice-result' : 'feedback'}>
          {answers[qIdx] === q.correctIndex ? 'Correct. ' : `Correct answer: "${q.options[q.correctIndex]}". `}
          {q.explanation}
        </p>}
      </fieldset>)}
      {!submittedQuiz && <button
        type="button"
        className="primary"
        disabled={Object.keys(answers).length < quiz.questions.length}
        onClick={submitQuiz}
      ><CheckCircle2 size={16}/> Submit answers</button>}
    </div>}

    {status && <p className="feedback" role="status">{status}</p>}
  </section>;
}
