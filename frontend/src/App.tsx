import BeginnerGuide from './BeginnerGuide';
import { lazy, Suspense, useEffect, useLayoutEffect, useRef, useState, type FormEvent, type PointerEvent } from 'react';
import { Link, NavLink, Navigate, Route, Routes, useNavigate, useParams, useLocation } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import type { Session } from '@supabase/supabase-js';
import {
  Archive, ArrowRight, CircleHelp, Compass, FlaskConical, GraduationCap,
  LayoutGrid, Library, Menu, MessageSquare, Moon, Network, Plus, Settings, Sliders, Sun, X,
} from 'lucide-react';
import { api, auth, type Graph, type Profile } from './services';
import { sampleGraph } from './sample';
import { FeatureHelpButton, HelpCenter } from './FeatureHelp';
import { guides } from './guides';
import { toolGuides } from './helpRegistry';
import { InterfaceSettings } from './InterfacePreferences';

const GraphPreview = lazy(() => import('./GraphPreview').then(module => ({ default: module.GraphPreview })));
const AuthPage = lazy(() => import('./AuthPages'));
const ResearchPage = lazy(() => import('./ResearchPage'));
const loadGraphWorkspace = () => import('./GraphWorkspace');
const GraphWorkspace = lazy(loadGraphWorkspace);
const Flashcards = lazy(() => import('./Flashcards'));
const TutorPage = lazy(() => import('./TutorPage'));
const DebatePage = lazy(() => import('./DebatePage'));
const LabsPage = lazy(() => import('./LabsPage'));
const LearnPage = lazy(() => import('./LearnPage'));
const VaultPage = lazy(() => import('./VaultPage'));

const nav = [
  ['/overview', 'Overview', LayoutGrid],
  ['/graphs', 'Knowledge Graph', Network],
  ['/research', 'Research Studio', FlaskConical],
  ['/flashcards', 'Flashcards', Library],
  ['/settings', 'Settings', Settings],
  ['/help', 'Help Center', CircleHelp],
] as const;

const sidebarNav = [
  ['/overview', 'Overview', LayoutGrid],
  ['/graphs', 'Knowledge Graph', Network],
  ['/research', 'Research Studio', FlaskConical],
  ['/tutor', 'AI Tutor', GraduationCap],
  ['/debate', 'Socratic Debate', MessageSquare],
  ['/labs', 'Interactive Labs', Sliders],
  ['/learn', 'Roadmap & Quizzes', Compass],
  ['/flashcards', 'Flashcards', Library],
  ['/vault', 'Knowledge Vault', Archive],
  ['/settings', 'Settings', Settings],
  ['/help', 'Help Center', CircleHelp],
] as const;

const landscapeMotion = {
  onPointerMove(event: PointerEvent<HTMLElement>) {
    if (event.pointerType !== 'mouse') return;
    const scene = event.currentTarget;
    const bounds = scene.getBoundingClientRect();
    const x = (event.clientX - bounds.left) / bounds.width - 0.5;
    const y = (event.clientY - bounds.top) / bounds.height - 0.5;
    scene.style.setProperty('--landscape-x', (x * 26).toFixed(2) + 'px');
    scene.style.setProperty('--landscape-y', (y * 18).toFixed(2) + 'px');
  },
  onPointerLeave(event: PointerEvent<HTMLElement>) {
    event.currentTarget.style.removeProperty('--landscape-x');
    event.currentTarget.style.removeProperty('--landscape-y');
  },
};

export default function App() {
  const { pathname } = useLocation();
  useEffect(() => {
    const timer = window.setTimeout(() => { void loadGraphWorkspace().catch(() => {}); }, 300);
    return () => window.clearTimeout(timer);
  }, []);
  const [session, setSession] = useState<Session | null>(null);
  const [ready, setReady] = useState(!auth);
  const [recovery, setRecovery] = useState(false);
  const [themePreference, setThemePreference] = useState(() => localStorage.getItem('nexora-theme'));
  const [systemDark, setSystemDark] = useState(() => matchMedia('(prefers-color-scheme: dark)').matches);
  const theme = themePreference === 'dark' || themePreference === 'light' ? themePreference : systemDark ? 'dark' : 'light';
  const [menu, setMenu] = useState(false);
  const menuButton = useRef<HTMLButtonElement>(null);
  const sidebar = useRef<HTMLDialogElement>(null);
  const [accountError, setAccountError] = useState('');
  const [concept, setConcept] = useState(sampleGraph.document.nodes[0]);
  const navigate = useNavigate();
  const cache = useQueryClient();
  const token = session?.access_token ?? '';
  const userId = session?.user.id;
  const activeToken = recovery ? '' : token;
  const profile = useQuery({
    queryKey: ['profile', userId],
    queryFn: () => api<Profile | null>('/auth/profile', token),
    enabled: Boolean(token) && !recovery,
  });

  useEffect(() => {
    const listener = auth?.auth.onAuthStateChange((event, next) => {
      if (event === 'PASSWORD_RECOVERY') setRecovery(true);
      if (event === 'USER_UPDATED' || event === 'SIGNED_OUT') setRecovery(false);
      if (event === 'SIGNED_OUT') cache.clear();
      setSession(next);
      setReady(true);
    });
    return () => listener?.data.subscription.unsubscribe();
  }, [cache]);

  useEffect(() => {
    const preference = matchMedia('(prefers-color-scheme: dark)');
    const sync = () => setSystemDark(preference.matches);
    preference.addEventListener('change', sync);
    sync();
    return () => preference.removeEventListener('change', sync);
  }, []);

  useLayoutEffect(() => {
    const root = document.documentElement;
    root.dataset.theme = theme;
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', getComputedStyle(root).getPropertyValue('--bg').trim());
  }, [theme]);

  function openSidebar() {
    const drawer = sidebar.current;
    if (!drawer || drawer.open) return;
    drawer.showModal();
    setMenu(true);
    drawer.querySelector('a')?.focus();
  }
  function toggleTheme() {
    const next = theme === 'dark' ? 'light' : 'dark';
    setThemePreference(next);
    localStorage.setItem('nexora-theme', next);
  }
  async function signOut() {
    const result = await auth?.auth.signOut();
    if (result?.error) { setAccountError(result.error.message); return; }
    setAccountError('');
    navigate('/overview');
  }

  const preview = <div className="overview">
    <section className="workspace-intro live-landscape" {...landscapeMotion}>
      <div className="hero-art" aria-hidden="true"><i/><i/><i/><span/></div>
      <div className="feature-heading">
        <h1>{profile.data ? 'Welcome, ' + profile.data.display_name : 'Follow your curiosity.'}</h1>
        <FeatureHelpButton guide={guides.overview}/>
      </div>
      <p>{profile.data?.goal ?? 'Organize what you learn or find publications on a topic.'}</p>
      <div className="workspace-actions">
        <Link className="primary" to={session ? '/graphs' : '/graphs/sample'}><Network size={18}/>{session ? 'Open your graphs' : 'Explore the sample graph'} <ArrowRight size={17}/></Link>
        <Link className="subtle" to="/research"><FlaskConical size={18}/>Find publications</Link>
      </div>
    </section>
    {profile.error && <p className="feedback" role="alert">{profile.error.message} <button className="subtle" onClick={() => profile.refetch()}>Retry</button></p>}
    {session && profile.data === null && <section className="panel panel-head"><div><h2>Make this workspace yours</h2><p>Set a learning goal and choose your starting level.</p></div><Link className="subtle" to="/onboarding">Set up profile <ArrowRight size={16}/></Link></section>}
    <div className="panel overview-grid">
      <section><div className="panel-head"><div className="label-icon"><span className="icon-tile"><Network size={20}/></span><div><h2>Machine learning foundations</h2><p>Sample graph · {sampleGraph.document.nodes.length} concepts</p></div></div></div>
        <div className="canvas overview-canvas"><Suspense fallback={<p className="feedback" role="status">Loading graph preview…</p>}><GraphPreview graph={sampleGraph} selected={concept.id} select={id => {
          const selected = sampleGraph.document.nodes.find(node => node.id === id);
          if (selected) setConcept(selected);
        }}/></Suspense></div>
      </section>
      <section className="concept-card"><div className="concept-reveal" key={concept.id}><h3>{concept.label}</h3><p>{concept.notes}</p></div>
        <label data-tour="overview-concept">Concept<select value={concept.id} onChange={event => {
          const selected = sampleGraph.document.nodes.find(node => node.id === event.target.value);
          if (selected) setConcept(selected);
        }}>{sampleGraph.document.nodes.map(node => <option value={node.id} key={node.id}>{node.label}</option>)}</select></label>
        <div className="concept-actions">
          <Link className="text-link" to="/graphs/sample">Open graph workspace <ArrowRight size={16}/></Link>
          <Link data-tour="overview-research" className="text-link" to={'/research?query=' + encodeURIComponent(concept.label)}>Find related publications <ArrowRight size={16}/></Link>
          <Link className="text-link" to={'/tutor?concept=' + encodeURIComponent(concept.label)}>Ask AI Tutor about {concept.label} <ArrowRight size={16}/></Link>
        </div>
      </section>
    </div>
    <section className="panel" style={{ padding: 20 }} aria-label="Learning studios">
      <div className="panel-head" style={{ padding: '0 0 12px' }}>
        <div><h2>Learning Studios</h2><p>Question, experiment, assess, and archive everything you study.</p></div>
      </div>
      <div className="studio-links">
        <Link className="studio-tile" to="/tutor"><GraduationCap size={18}/><div><strong>AI Tutor</strong><p>Level-aware explanations &amp; flashcards</p></div></Link>
        <Link className="studio-tile" to="/debate"><MessageSquare size={18}/><div><strong>Socratic Debate</strong><p>Defend claims with rubric feedback</p></div></Link>
        <Link className="studio-tile" to="/labs"><Sliders size={18}/><div><strong>Interactive Labs</strong><p>Gradient descent, OLS &amp; Bayes sims</p></div></Link>
        <Link className="studio-tile" to="/learn"><Compass size={18}/><div><strong>Roadmap &amp; Quizzes</strong><p>Staged learning paths &amp; checks</p></div></Link>
        <Link className="studio-tile" to="/vault"><Archive size={18}/><div><strong>Knowledge Vault</strong><p>Saved papers, sessions &amp; analytics</p></div></Link>
      </div>
    </section>
  </div>;

  return <div className="app-shell">
    <a className="skip" href="#main">Skip to content</a>
    <header className="app-header">
      <div className="app-header-inner">
        <div className="app-header-start">
          <button ref={menuButton} className="icon-button sidebar-trigger" type="button" aria-controls="workspace-sidebar" aria-haspopup="dialog" aria-label="Open navigation" aria-expanded={menu} onClick={openSidebar}><Menu size={20}/></button>
          <Link className="brand" to="/"><img src="/mark.svg" alt="" /><span>NEXORA <b>AI</b></span></Link>
        </div>
        <nav className="workspace-nav" aria-label="Workspace">
          {nav.map(([url, label, Icon]) => <NavLink key={url} to={url}>
            <Icon size={17} aria-hidden="true"/>{label}
          </NavLink>)}
        </nav>
        <div className="actions app-header-actions">
          <button className="icon-button" data-tour="workspace-theme" aria-label={theme === 'dark' ? 'Use light theme' : 'Use dark theme'} onClick={toggleTheme}>{theme === 'dark' ? <Sun size={19}/> : <Moon size={19}/>}</button>
          {ready && (session ? <button className="subtle" onClick={signOut}>Sign out</button> : <Link className="subtle" to="/login">Sign in</Link>)}
        </div>
      </div>
    </header>
    <dialog id="workspace-sidebar" ref={sidebar} className="workspace-sidebar" aria-labelledby="workspace-sidebar-title"
      onClose={() => {
        setMenu(false);
        menuButton.current?.focus({ preventScroll: true });
      }}
      onClick={event => {
        if (event.target === event.currentTarget) sidebar.current?.close();
      }}>
      <div className="sidebar-content">
        <div className="sidebar-heading">
          <h2 id="workspace-sidebar-title">Workspace</h2>
          <button type="button" className="icon-button" aria-label="Close navigation" onClick={() => sidebar.current?.close()}><X size={19}/></button>
        </div>
        <nav className="sidebar-links" aria-label="Workspace pages">
          {sidebarNav.map(([url, label, Icon]) => <NavLink key={url} to={url} onClick={() => sidebar.current?.close()}>
            <Icon size={18} aria-hidden="true"/><span>{label}</span><ArrowRight className="sidebar-arrow" size={16} aria-hidden="true"/>
          </NavLink>)}
        </nav>
      </div>
    </dialog>
    <main id="main" className="workspace-main">
      {accountError && <p role="alert">{accountError}</p>}
      <div key={pathname} className="page-enter">
        <Suspense fallback={<p role="status">Loading workspace…</p>}>
          <Routes>
            <Route path="/" element={<><section className="hero landing live-landscape" {...landscapeMotion}>
              <div className="hero-art" aria-hidden="true"><i/><i/><i/><span/></div>
              <div className="hero-content">
                <h1>Research a topic.<br/>Connect what you learn.</h1>
                <p>Discover sources, map ideas, and practice what you learn. Start here for a guided introduction to your study workspace.</p>
                <div className="workspace-actions">
                  <Link className="primary" to="/overview">Open workspace <ArrowRight size={17}/></Link>
                  <FeatureHelpButton guide={guides.landing}/>
                </div>
                <a className="text-link intro-tour" href="#beginner-guide">New here? Read the beginner guide <ArrowRight size={16}/></a>
              </div>
            </section><BeginnerGuide/></>}/>
            <Route path="/overview" element={recovery ? <Navigate to="/update-password" replace/> : preview}/>
            <Route path="/graphs/sample" element={<GraphWorkspace key="sample" graph={sampleGraph} token=""/>}/>
            <Route path="/graphs" element={<GraphList key={userId ?? 'sample'} token={activeToken} ready={ready} userId={userId} />}/>
            <Route path="/graphs/:id" element={<PrivateGraph token={activeToken} userId={userId} ready={ready}/>}/>
            <Route path="/research" element={<ResearchPage token={activeToken} owner={userId ?? 'guest'}/>}/>
            <Route path="/tutor" element={<TutorPage token={activeToken} owner={userId ?? 'guest'} defaultGoal={profile.data?.goal} defaultLevel={profile.data?.level}/>}/>
            <Route path="/debate" element={<DebatePage token={activeToken} owner={userId ?? 'guest'}/>}/>
            <Route path="/labs" element={<LabsPage token={activeToken} owner={userId ?? 'guest'}/>}/>
            <Route path="/learn" element={<LearnPage token={activeToken} owner={userId ?? 'guest'} defaultGoal={profile.data?.goal} defaultLevel={profile.data?.level}/>}/>
            <Route path="/vault" element={<VaultPage token={activeToken} owner={userId ?? 'guest'}/>}/>
            <Route path="/flashcards" element={<Flashcards key={userId ?? 'guest'} owner={userId ?? 'guest'} token={activeToken}/>}/>
            <Route path="/login" element={<AuthPage key="login" mode="login" recovery={recovery}/>}/>
            <Route path="/register" element={<AuthPage key="register" mode="register" recovery={recovery}/>}/>
            <Route path="/reset-password" element={<AuthPage key="reset" mode="reset" recovery={recovery}/>}/>
            <Route path="/update-password" element={<AuthPage key="update" mode="update" recovery={recovery}/>}/>
            <Route path="/settings" element={<SettingsPage key={userId ?? 'sample'} token={activeToken} ready={ready} userId={userId} profile={profile}/>}/>
            <Route path="/onboarding" element={<SettingsPage key={userId ?? 'sample'} token={activeToken} ready={ready} userId={userId} profile={profile} onboarding/>}/>
            <Route path="/help" element={<HelpCenter/>}/>
            <Route path="*" element={<section className="panel text-page"><div className="feature-heading"><h1>Page not found</h1><FeatureHelpButton guide={guides.missing}/></div><Link className="text-link" to="/overview">Return to overview <ArrowRight size={16}/></Link></section>}/>
          </Routes>
        </Suspense>
      </div>
    </main>
  </div>;
}

function GraphList({ token, ready, userId }: { token: string; ready: boolean; userId?: string }) {
  const cache = useQueryClient();
  function prefetchGraph(id: string) {
    void loadGraphWorkspace().catch(() => {});
    if (token) void cache.prefetchQuery({
      queryKey: ['graph', userId, id],
      queryFn: () => api<Graph>('/graphs/' + id, token),
      staleTime: 30_000,
    });
  }
  const navigate = useNavigate();
  const [status, setStatus] = useState('');
  const [busy, setBusy] = useState(false);
  const graphs = useQuery({ queryKey: ['graphs', userId], queryFn: () => api<Graph[]>('/graphs', token), enabled: !!token });
  async function create(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setStatus('');
    try {
      const name = new FormData(event.currentTarget).get('name');
      const graph = await api<Graph>('/graphs', token, { method: 'POST', body: JSON.stringify({ name }) });
      cache.setQueryData(['graph', userId, graph.id], graph);
      await graphs.refetch();
      navigate('/graphs/' + graph.id);
    } catch (error) { setStatus((error as Error).message); }
    finally { setBusy(false); }
  }
  return <section className="panel text-page"><div className="feature-heading"><h1>Knowledge Graph</h1><FeatureHelpButton guide={guides.graphs}/></div><p>Connect ideas and keep notes on what you learn.</p>
    {!ready ? <p role="status">Checking your session…</p> : token ? <>
      <form data-tour="graph-create" className="inline-form" onSubmit={create}><label>Graph name<input name="name" required maxLength={120}/></label>
        <button className="primary" disabled={busy}><Plus size={16}/> Create graph</button></form>
      {status && <p role="alert">{status}</p>}
      {graphs.isPending && <p role="status">Loading graphs…</p>}
      {graphs.error && <p role="alert">{graphs.error.message} <button className="subtle" onClick={() => graphs.refetch()}>Retry</button></p>}
      {graphs.data?.length === 0 && <p>Create a graph to organize your own concepts.</p>}
      {graphs.data?.map(graph => <p key={graph.id}><Link className="text-link" to={'/graphs/' + graph.id} onMouseEnter={() => prefetchGraph(graph.id)} onFocus={() => prefetchGraph(graph.id)} onTouchStart={() => prefetchGraph(graph.id)}>{graph.name} <ArrowRight size={16}/></Link></p>)}
    </> : <p><Link className="text-link" to="/login">Sign in</Link> to create and save private graphs.</p>}
    <Link data-tour="graph-sample" className="text-link" to="/graphs/sample">Explore the sample graph <ArrowRight size={16}/></Link>
  </section>;
}

function PrivateGraph({ token, userId, ready }: { token: string; userId?: string; ready: boolean }) {
  const { id } = useParams();
  const result = useQuery({ queryKey: ['graph', userId, id], queryFn: () => api<Graph>('/graphs/' + id, token),
    enabled: !!token, staleTime: 30_000, gcTime: 300_000, refetchOnWindowFocus: false, refetchOnReconnect: false });
  if (!ready) return <p role="status">Checking your session…</p>;
  if (!token) return <Navigate to="/login" replace/>;
  if (result.error) return <p role="alert">{result.error.message} <Link to="/graphs">Back to graphs</Link></p>;
  if (!result.data) return <p role="status">Loading graph…</p>;
  return <GraphWorkspace key={userId + ':' + result.data.id} graph={result.data} token={token} userId={userId}/>;
}

function SettingsPage({ profile, token, ready, userId, onboarding }: {
  profile: { data?: Profile | null; isPending: boolean; error: Error | null; refetch: () => unknown };
  token: string; ready: boolean; userId?: string; onboarding?: boolean;
}) {
  const [status, setStatus] = useState('');
  const [busy, setBusy] = useState(false);
  const navigate = useNavigate();
  const cache = useQueryClient();

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const input = Object.fromEntries(new FormData(event.currentTarget));
    setBusy(true);
    setStatus('');
    try {
      const updated = await api<Profile>('/auth/profile', token, { method: 'PUT', body: JSON.stringify(input) });
      cache.setQueryData(['profile', userId], updated);
      if (onboarding) navigate('/overview');
      else setStatus('Profile saved.');
    } catch (error) { setStatus((error as Error).message); }
    finally { setBusy(false); }
  }

  async function exportAccountData() {
    try {
      const payload = await api<Record<string, unknown>>('/account/export', token);
      const url = URL.createObjectURL(new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' }));
      const anchor = Object.assign(document.createElement('a'), { href: url, download: 'nexora-account-export.json' });
      anchor.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      setStatus('Account export downloaded.');
    } catch (error) { setStatus((error as Error).message); }
  }

  async function clearAccountData() {
    if (!window.confirm('Delete all private graphs, flashcards, saved research, and study sessions?')) return;
    try {
      await api<void>('/account/data', token, { method: 'DELETE' });
      cache.invalidateQueries();
      setStatus('Private workspace data cleared.');
    } catch (error) { setStatus((error as Error).message); }
  }

  return <section className="panel text-page"><div className="feature-heading"><h1>{onboarding ? 'Set up your profile' : 'Settings'}</h1><FeatureHelpButton guide={onboarding ? guides.onboarding : guides.settings}/></div>
    {onboarding && <div className="onboarding-intro">
      <p>Research a topic, connect ideas, and keep track of what you learn.</p>
      <div className="actions"><Link className="primary" to="/research">Find your first publication <ArrowRight size={16}/></Link>
        <Link className="text-link" to="/graphs/sample">Practice with a graph</Link><Link className="text-link" to="/overview">Skip introduction</Link></div>
    </div>}
    {!ready ? <p role="status">Checking your session…</p> : !token ? <p><Link className="text-link" to="/login">Sign in</Link> to edit your learning profile.</p>
    : profile.isPending ? <p role="status">Loading profile…</p>
    : profile.error ? <p role="alert">{profile.error.message} <button className="subtle" onClick={() => profile.refetch()}>Retry</button></p>
    : <>
      <form onSubmit={save}>
        <label>Display name<input name="display_name" maxLength={80} defaultValue={profile.data?.display_name} required/></label>
        <label>Learning goal<textarea name="goal" maxLength={500} defaultValue={profile.data?.goal} required/></label>
        <label>Starting level<select name="level" defaultValue={profile.data?.level ?? 'beginner'}><option value="beginner">Beginner</option><option value="intermediate">Intermediate</option><option value="advanced">Advanced</option></select></label>
        <button className="primary" disabled={busy}>{busy ? 'Saving…' : 'Save profile'}</button>
      </form>
      {!onboarding && <div className="actions" style={{ marginTop: 12 }}>
        <button type="button" className="subtle" onClick={exportAccountData}>Export account data</button>
        <button type="button" className="subtle" onClick={clearAccountData}>Clear workspace data</button>
      </div>}
    </>}
    {status && <p role="status">{status}</p>}
    {!onboarding && <div className="pref-section"><div className="feature-heading"><h2>Appearance and help</h2><FeatureHelpButton named guide={toolGuides.preferences}/></div><InterfaceSettings/></div>}
  </section>;
}
