import { useEffect, useId, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ArrowRight, BookOpen, Check, CircleHelp, Search, X } from 'lucide-react';
import { guides, type Guide } from './guides';
import { demoPractices, getGuideId, toolGuides, tutorialTargets, tutorialVersion, type Practice } from './helpRegistry';
import { tutorialProgressKey, useInterface } from './InterfacePreferences';

const workspaceGuides = [
  ['/overview', guides.overview], ['/graphs', guides.graphs], ['/graphs/sample', guides.editor],
  ['/graphs/sample', toolGuides.concepts], ['/graphs/sample', toolGuides.connections],
  ['/graphs', toolGuides.history], ['/graphs/sample', toolGuides.export], ['/research', guides.research],
  ['/research', toolGuides.sources], ['/tutor', guides.tutor], ['/debate', guides.debate],
  ['/labs', guides.labs], ['/learn', guides.learn], ['/vault', guides.vault],
  ['/flashcards', guides.flashcards], ['/login', guides.login], ['/register', guides.register],
  ['/reset-password', guides.reset], ['/update-password', guides.update], ['/settings', guides.settings],
  ['/onboarding', guides.onboarding], ['/settings', toolGuides.preferences], ['/', guides.landing],
] as const;

function completedGuides(): string[] {
  try {
    const value = JSON.parse(localStorage.getItem(tutorialProgressKey) ?? '[]');
    return Array.isArray(value) ? value.filter(entry => typeof entry === 'string') : [];
  } catch { return []; }
}

function QuickStartGuide({ guide }: { guide: Guide }) {
  return <>
    <ol className="quick-steps">{guide.steps.map(([name, detail]) =>
      <li key={name}><strong>{name}</strong><p>{detail}</p></li>
    )}</ol>
    <SupportDetails guide={guide}/>
  </>;
}

function SupportDetails({ guide }: { guide: Guide }) {
  return <details className="guide-example"><summary>Example and troubleshooting</summary>
    <p>{guide.example}</p><p>{guide.recovery}</p>
  </details>;
}

function InteractiveDemo({ practice, guide }: { practice?: Practice; guide: Guide }) {
  const [choice, setChoice] = useState('');
  const [checked, setChecked] = useState(false);
  const title = useId();
  if (!practice) return <div className="guide-stage">
    <strong>Example</strong><p>{guide.example}</p><SupportDetails guide={guide}/>
  </div>;
  const correct = checked && choice === practice.choices[1];
  return <div className="guide-stage demo-stage">
    <span className="guide-step-count">Practice with sample data</span>
    <p>{practice.instruction}</p>
    <form onSubmit={event => { event.preventDefault(); setChecked(true); }}>
      <label htmlFor={title}>{practice.label}</label>
      <select id={title} required value={choice} onChange={event => { setChoice(event.target.value); setChecked(false); }}>
        <option value="">Choose an option</option>
        {practice.choices.map(option => <option key={option}>{option}</option>)}
      </select>
      <div className="actions">
        <button className="primary" type="submit">Try it</button>
        <button className="subtle" type="button" onClick={() => { setChoice(''); setChecked(false); }}>Restart practice</button>
      </div>
    </form>
    {checked && <p role="status">{correct ? practice.response : 'Try another choice. Use the goal above to guide you.'}</p>}
        {correct && <div className="practice-result">
      <Check size={18} aria-hidden="true"/>
      {guide === toolGuides.connections || guide === guides.editor
        ? <span className="practice-connection"><span>Statistics</span><ArrowRight size={17} aria-label="connects to"/><span>Linear regression</span></span>
        : <span>{choice}</span>}
    </div>}
  </div>;
}

export function FeatureHelpButton({ guide, label = 'How to Use', detached = false, named = false }: {
  guide: Guide; label?: string; detached?: boolean; named?: boolean;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const initialScroll = useRef(0);
  const titleId = useId();
  const descriptionId = useId();
  const { preferences } = useInterface();
  const [step, setStep] = useState(0);
  const [open, setOpen] = useState(false);
  const [completed, setCompleted] = useState(false);
  const [mode, setMode] = useState<'quick' | 'tutorial' | 'example'>('quick');
  const [heading, detail] = guide.steps[step];
  const last = step === guide.steps.length - 1;
  const guideId = getGuideId(guide);
  const progressId = guideId + '@' + tutorialVersion;
  const targetId = guideId && open && mode === 'tutorial' && !detached ? tutorialTargets[guideId]?.[step] : undefined;

  useEffect(() => {
    if (!targetId) return;
    const target = document.querySelector<HTMLElement>('[data-tour="' + targetId + '"]');
    if (!target?.getClientRects().length || getComputedStyle(target).visibility === 'hidden') return;
    const panel = dialog.current;
    function updatePlacement() {
      if (!panel || !target) return;
      const bounds = target.getBoundingClientRect();
      panel.dataset.spotlight = bounds.left + bounds.width / 2 < window.innerWidth / 2 ? 'right' : 'left';
    }
    target.scrollIntoView({ block: window.innerWidth <= 720 ? 'start' : 'center', behavior: 'instant' });
    target.classList.add('tutorial-spotlight');
    updatePlacement();
    window.addEventListener('resize', updatePlacement);
    return () => {
      target.classList.remove('tutorial-spotlight');
      if (panel) delete panel.dataset.spotlight;
      window.removeEventListener('resize', updatePlacement);
    };
  }, [targetId]);

  function show() {
    initialScroll.current = window.scrollY;
    setStep(0);
    setCompleted(completedGuides().includes(progressId));
    setMode('quick');
    setOpen(true);
    dialog.current?.showModal();
  }
  function finish() {
    try {
      localStorage.setItem(tutorialProgressKey, JSON.stringify([...new Set([...completedGuides(), progressId])]));
    } catch {}
    setCompleted(true);
    dialog.current?.close();
  }
  return <>
    <button ref={trigger} className="subtle feature-help" type="button" onClick={show} aria-haspopup="dialog" aria-label={named ? label + " — " + guide.title : undefined}
      onPointerMove={event => {
        if (event.pointerType !== 'mouse') return;
        const bounds = event.currentTarget.getBoundingClientRect();
        event.currentTarget.style.setProperty('--help-x', (event.clientX - bounds.left) + 'px');
        event.currentTarget.style.setProperty('--help-y', (event.clientY - bounds.top) + 'px');
      }}>
      <CircleHelp size={17} aria-hidden="true"/>{label}
    </button>
    <dialog ref={dialog} className="guide-dialog" aria-labelledby={titleId} aria-describedby={descriptionId}
      onClose={() => { setOpen(false); window.scrollTo({ top: initialScroll.current, behavior: 'instant' }); trigger.current?.focus({ preventScroll: true }); }}
      onClick={event => {
        if (event.target === event.currentTarget) dialog.current?.close();
      }}>
      <div className="guide-content">
        <header className="guide-header">
          <span className="icon-tile" aria-hidden="true"><BookOpen size={22}/></span>
          <div><h2 id={titleId}>{guide.title}</h2><p id={descriptionId}>{guide.description}</p></div>
          <button autoFocus className="icon-button" type="button" aria-label="Close guide" onClick={() => dialog.current?.close()}><X size={18}/></button>
        </header>
        <div className="guide-modes" role="group" aria-label="Guide format">
          <button type="button" className="subtle" aria-pressed={mode === 'quick'} onClick={() => setMode('quick')}>Quick Guide</button>
          {preferences.walkthroughs && <button type="button" className="subtle" aria-pressed={mode === 'tutorial'} onClick={() => setMode('tutorial')}>Interactive Tutorial</button>}
          {preferences.demos && <button type="button" className="subtle" aria-pressed={mode === 'example'} onClick={() => setMode('example')}>View Example</button>}
        </div>
        {mode === 'quick' && <QuickStartGuide guide={guide}/>}
        {mode === 'example' && <InteractiveDemo practice={guideId ? demoPractices[guideId] : undefined} guide={guide}/>}
        {mode === 'tutorial' && <>
          {completed && <p className="tutorial-complete"><Check size={16}/> Tutorial previously completed</p>}
          <ol className="guide-steps" aria-label="Guide steps">{guide.steps.map(([name], index) =>
            <li key={name}><button type="button" aria-current={index === step ? 'step' : undefined}
              aria-label={'Step ' + (index + 1) + ': ' + name} onClick={() => setStep(index)}/></li>
          )}</ol>
          <div className="guide-stage" aria-live="polite" aria-atomic="true">
            <div className="guide-step" key={step}>
              <p className="guide-step-count">Step {step + 1} of {guide.steps.length}</p>
              <h3>{heading}</h3>
              <p>{detail}</p>
            </div>
          </div>
          <SupportDetails guide={guide}/>
          <footer className="guide-footer">
            <button className="subtle" type="button" disabled={step === 0} onClick={() => setStep(step - 1)}><ArrowLeft size={16}/> Back</button>
            <button className="primary" type="button" onClick={() => last ? finish() : setStep(step + 1)}>
              {last ? 'Done' : 'Next'}{!last && <ArrowRight size={16}/>}
            </button>
          </footer>
          <div className="guide-secondary">
            {step > 0 && <button type="button" className="text-link" onClick={() => setStep(0)}>Restart tutorial</button>}
            <button type="button" className="text-link" onClick={() => dialog.current?.close()}>Skip tutorial</button>
          </div>
        </>}
      </div>
    </dialog>
  </>;
}

export function HelpCenter() {
  const [search, setSearch] = useState('');
  const stopWords = new Set(['a', 'an', 'the', 'how', 'do', 'i', 'can', 'to', 'my', 'where', 'what', 'is']);
  const terms = (search.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? []).filter(term => !stopWords.has(term));
  const matches = workspaceGuides.filter(([, guide]) => {
    const keywords = [guide.title, guide.description, guide.steps.flat().join(' '), guide.example, guide.recovery].join(' ').toLowerCase();
    return terms.every(term => keywords.includes(term));
  });
  return <section className="panel text-page help-center">
    <div className="feature-heading"><h1>Help Center</h1><FeatureHelpButton guide={guides.help}/></div>
    <label htmlFor="guide-search"><span><Search size={16} aria-hidden="true"/> Search guides</span></label><p>Ask Nexora Guide a question such as “How do I export a graph?”</p>
    <input id="guide-search" type="search" value={search} onChange={event => setSearch(event.target.value)} />
    {matches.length ? <ul className="guide-list">{matches.map(([url, guide]) =>
      <li key={guide.title}><div><h3>{guide.title}</h3><p>{guide.description}</p><Link className="text-link" to={url}>Go to feature <ArrowRight size={16}/></Link></div>
        <FeatureHelpButton guide={guide} detached label={'Open guide: ' + guide.title}/></li>
    )}</ul> : <p role="status">No guides match your search. Try a short phrase such as graph export or password.</p>}
  </section>;
}
