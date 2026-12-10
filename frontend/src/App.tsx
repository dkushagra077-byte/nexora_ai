import { lazy, Suspense, useEffect, useState, type FormEvent } from 'react';
import { Link, NavLink, Navigate, Route, Routes, useNavigate, useParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import type { Session } from '@supabase/supabase-js';
import { ArrowDownRight, ArrowRight, BookOpen, CircleHelp, Compass, FlaskConical, LayoutGrid, Menu, Moon, Network, Plus, Settings, Sparkles, Sun, X } from 'lucide-react';
import { api, auth, type Graph, type Profile } from './services';
import { sampleGraph } from './sample';
const GraphPreview = lazy(() => import('./GraphPreview').then(module => ({ default: module.GraphPreview })));

const AuthPage = lazy(() => import('./AuthPages'));
const ResearchPage = lazy(() => import('./ResearchPage'));
const GraphWorkspace = lazy(() => import('./GraphWorkspace'));
const nav = [
  ['/overview', 'Overview', LayoutGrid], ['/graphs', 'Knowledge Graph', Network],
  ['/research', 'Research Studio', FlaskConical],
  ['/settings', 'Settings', Settings], ['/help', 'Help Center', CircleHelp],
] as const;

export default function App() {
  const [session, setSession] = useState<Session | null>(null);
  const [ready, setReady] = useState(!auth);
  const [recovery, setRecovery] = useState(false);
  const [theme, setTheme] = useState(() => localStorage.getItem('nexora-theme') ?? 'dark');
  const [menu, setMenu] = useState(false);
  const [accountError, setAccountError] = useState('');
  const [concept, setConcept] = useState(sampleGraph.document.nodes[0]);
  const navigate = useNavigate();
  const cache = useQueryClient();
  const token = session?.access_token ?? '';
  const userId = session?.user.id;
  const profile = useQuery({ queryKey: ['profile', userId], queryFn: () => api<Profile | null>('/auth/profile', token),
    enabled: Boolean(token) && !recovery });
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
    document.documentElement.dataset.theme = theme;
    localStorage.setItem('nexora-theme', theme);
  }, [theme]);
  async function signOut() {
    const result = await auth?.auth.signOut();
    if (result?.error) { setAccountError(result.error.message); return; }
    setAccountError('');
    navigate('/overview');
  }
  const preview = <div className="overview">
    <section className="hero">
      <div className="hero-orbit" aria-hidden="true"><i/><i/><i/><span /><span /><span /></div>
      <div className="hero-content">
        <span className="eyebrow"><Sparkles size={15}/> YOUR LEARNING WORKSPACE</span>
        <h1>{profile.data ? 'Welcome, ' + profile.data.display_name : 'Follow your curiosity.'}</h1>
        <p>{profile.data?.goal ?? 'Turn what you learn into a connected map of ideas you can build on.'}</p>
        <Link className="primary" to={session ? "/graphs" : "/graphs/sample"}>{session ? 'Open your graphs' : 'Explore the sample graph'} <ArrowRight size={17}/></Link>
      </div>
    </section>
    {profile.error && <p className="feedback" role="alert">{profile.error.message} <button className="subtle" onClick={() => profile.refetch()}>Retry</button></p>}
    {session && profile.data === null && <section className="panel panel-head"><div><h2>Make this workspace yours</h2><p>Set a learning goal and choose your starting level.</p></div><Link className="subtle" to="/onboarding">Set up profile <ArrowRight size={16}/></Link></section>}
    <div className="section-title"><div><h2>Knowledge at a glance</h2><p>Explore a sample map of how machine learning concepts connect.</p></div><span className="tag">SAMPLE WORKSPACE</span></div>
    <div className="overview-grid">
      <section className="panel"><div className="panel-head"><div className="label-icon"><span className="icon-tile"><Network size={20}/></span><div><h3>Machine learning foundations</h3><p>{sampleGraph.document.nodes.length} concepts · {sampleGraph.document.edges.length} connections</p></div></div><Link className="icon-button" aria-label="Open sample graph" to="/graphs/sample"><ArrowDownRight size={18}/></Link></div>
        <div className="canvas overview-canvas"><Suspense fallback={<p className="feedback" role="status">Loading graph preview…</p>}><GraphPreview graph={sampleGraph} selected={concept.id} select={id => {
          const selected = sampleGraph.document.nodes.find(node => node.id === id);
          if (selected) setConcept(selected);
        }}/></Suspense></div>
      </section>
      <section className="panel concept-card"><span className="icon-tile cyan"><Compass size={21}/></span><h3>{concept.label}</h3><p>{concept.notes}</p>
        <label>Concept<select value={concept.id} onChange={event => {
          const selected = sampleGraph.document.nodes.find(node => node.id === event.target.value);
          if (selected) setConcept(selected);
        }}>{sampleGraph.document.nodes.map(node => <option value={node.id} key={node.id}>{node.label}</option>)}</select></label>
        <div className="concept-actions"><Link className="text-link" to="/graphs/sample">Open graph workspace <ArrowRight size={16}/></Link><Link className="text-link" to={"/research?query=" + encodeURIComponent(concept.label)}>Find related publications <ArrowRight size={16}/></Link></div>
      </section>
    </div>
    <Link className="panel help-strip" to="/help"><span className="icon-tile"><BookOpen size={19}/></span><div><h3>Get started with Nexora</h3><p>Learn how to build a graph, connect concepts and export your work.</p></div><ArrowRight size={19}/></Link>
  </div>;
  return <div className="shell">
    <a className="skip" href="#main">Skip to content</a>
    {menu && <button aria-label="Close navigation" className="backdrop" onClick={() => setMenu(false)}/>}
    <aside className={'sidebar' + (menu ? ' open' : '')}>
      <Link className="brand" to="/" onClick={() => setMenu(false)}><img src="/mark.svg" alt="" /><span>NEXORA <b>AI</b><small>Intelligence Beyond Learning</small></span></Link>
      <div className="workspace-label"><div className="workspace-icon"><Network size={15}/></div><span>{session ? 'Personal workspace' : 'Sample workspace'}</span></div>
      <nav aria-label="Workspace">{nav.map(([url, label, Icon]) => <NavLink key={url} to={url} onClick={() => setMenu(false)}><Icon size={18}/>{label}</NavLink>)}</nav>
      <div className="sidebar-bottom"><span className="icon-tile"><Sparkles size={17}/></span><div><strong>Nexora AI</strong><small>Explore connected knowledge</small></div></div>
    </aside>
    <div className="main-column">
      <header className="top"><div className="top-left">
        <button className="icon-button menu-button" aria-label={menu ? 'Close navigation' : 'Open navigation'} aria-expanded={menu} onClick={() => setMenu(!menu)}>{menu ? <X size={20}/> : <Menu size={20}/>}</button>
        <span>Workspace</span>
      </div><div className="actions">
        <button className="icon-button" aria-label={theme === 'dark' ? 'Use light theme' : 'Use dark theme'} onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}>{theme === 'dark' ? <Sun size={19}/> : <Moon size={19}/>}</button>
        {ready && (session ? <button className="subtle" onClick={signOut}>Sign out</button> : <Link className="subtle" to="/login">Sign in</Link>)}
      </div></header>
      <main id="main">
        {accountError && <p role="alert">{accountError}</p>}
        <Suspense fallback={<p role="status">Loading workspace…</p>}>
          <Routes>
            <Route path="/" element={<section className="hero landing"><div className="hero-orbit" aria-hidden="true"><i/><i/><i/><span/><span/><span/></div><div className="hero-content"><span className="eyebrow"><Sparkles size={15}/> INTELLIGENCE BEYOND LEARNING</span><h1>Don’t just learn.<br/>Discover, connect,<br/> question and create.</h1><p>Build a personal map of what you know and where you want to go next.</p><div className="actions"><Link className="primary" to="/overview">Open workspace <ArrowRight size={17}/></Link><Link className="subtle" to="/register">Create account</Link></div></div></section>}/>
            <Route path="/overview" element={recovery ? <Navigate to="/update-password" replace/> : preview}/>
            <Route path="/graphs/sample" element={<GraphWorkspace key="sample" graph={sampleGraph} token=""/>}/>
            <Route path="/graphs" element={<GraphList key={userId ?? 'sample'} token={recovery ? '' : token} ready={ready} userId={userId} />}/>
            <Route path="/graphs/:id" element={<PrivateGraph token={recovery ? '' : token} userId={userId} ready={ready}/>}/>
            <Route path="/research" element={<ResearchPage/>}/>
            <Route path="/login" element={<AuthPage key="login" mode="login" recovery={recovery}/>}/>
            <Route path="/register" element={<AuthPage key="register" mode="register" recovery={recovery}/>}/>
            <Route path="/reset-password" element={<AuthPage key="reset" mode="reset" recovery={recovery}/>}/>
            <Route path="/update-password" element={<AuthPage key="update" mode="update" recovery={recovery}/>}/>
            <Route path="/settings" element={<SettingsPage key={userId ?? 'sample'} token={recovery ? '' : token} ready={ready} userId={userId} profile={profile}/>}/>
            <Route path="/onboarding" element={<SettingsPage key={userId ?? 'sample'} token={recovery ? '' : token} ready={ready} userId={userId} profile={profile} onboarding/>}/>
            <Route path="/help" element={<section className="panel text-page"><h1>Help Center</h1><details open><summary>How to use the knowledge graph</summary><ol><li>Open the sample graph or sign in to create a private graph.</li><li>Add concepts and give each one a name and notes.</li><li>Drag between concept handles to connect them.</li><li>Save a private graph or export the current draft as JSON.</li></ol></details><details><summary>How to recover access to an account</summary><p>Request a password reset from the sign-in screen and open the email link in the same browser.</p><Link className="text-link" to="/reset-password">Reset password <ArrowRight size={16}/></Link></details></section>}/>
            <Route path="*" element={<section className="panel text-page"><h1>Page not found</h1><Link className="text-link" to="/overview">Return to overview <ArrowRight size={16}/></Link></section>}/>
          </Routes>
        </Suspense>
      </main>
    </div>
  </div>;
}

function GraphList({ token, ready, userId }: { token: string; ready: boolean; userId?: string }) {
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
      await graphs.refetch();
      navigate('/graphs/' + graph.id);
    } catch (error) { setStatus((error as Error).message); }
    finally { setBusy(false); }
  }
  return <section className="panel text-page"><h1>Knowledge Graph</h1><p>Connect ideas and keep notes on what you learn.</p>
    {!ready ? <p role="status">Checking your session…</p> : token ? <>
      <form className="inline-form" onSubmit={create}><label>Graph name<input name="name" required maxLength={120}/></label>
        <button className="primary" disabled={busy}><Plus size={16}/> Create graph</button></form>
      {status && <p role="alert">{status}</p>}
      {graphs.isPending && <p role="status">Loading graphs…</p>}
      {graphs.error && <p role="alert">{graphs.error.message} <button className="subtle" onClick={() => graphs.refetch()}>Retry</button></p>}
      {graphs.data?.length === 0 && <p>Create a graph to organize your own concepts.</p>}
      {graphs.data?.map(graph => <p key={graph.id}><Link className="text-link" to={'/graphs/' + graph.id}>{graph.name} <ArrowRight size={16}/></Link></p>)}
    </> : <p><Link className="text-link" to="/login">Sign in</Link> to create and save private graphs.</p>}
    <Link className="text-link" to="/graphs/sample">Explore the sample graph <ArrowRight size={16}/></Link>
  </section>;
}


function PrivateGraph({ token, userId, ready }: { token: string; userId?: string; ready: boolean }) {
  const { id } = useParams();
  const result = useQuery({ queryKey: ['graph', userId, id], queryFn: () => api<Graph>('/graphs/' + id, token),
    enabled: !!token, gcTime: 0, refetchOnWindowFocus: false, refetchOnReconnect: false });
  if (!ready) return <p role="status">Checking your session…</p>;
  if (!token) return <Navigate to="/login" replace/>;
  if (result.error) return <p role="alert">{result.error.message} <Link to="/graphs">Back to graphs</Link></p>;
  if (!result.data) return <p role="status">Loading graph…</p>;
  return <GraphWorkspace key={userId + ':' + result.data.id} graph={result.data} token={token}/>;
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
  return <section className="panel text-page"><h1>{onboarding ? 'Set up your profile' : 'Settings'}</h1>
    {!ready ? <p role="status">Checking your session…</p> : !token ? <p><Link className="text-link" to="/login">Sign in</Link> to edit your learning profile.</p>
    : profile.isPending ? <p role="status">Loading profile…</p>
    : profile.error ? <p role="alert">{profile.error.message} <button className="subtle" onClick={() => profile.refetch()}>Retry</button></p>
    : <form onSubmit={save}>
      <label>Display name<input name="display_name" maxLength={80} defaultValue={profile.data?.display_name} required/></label>
      <label>Learning goal<textarea name="goal" maxLength={500} defaultValue={profile.data?.goal} required/></label>
      <label>Starting level<select name="level" defaultValue={profile.data?.level ?? 'beginner'}><option value="beginner">Beginner</option><option value="intermediate">Intermediate</option><option value="advanced">Advanced</option></select></label>
      <button className="primary" disabled={busy}>{busy ? 'Saving…' : 'Save profile'}</button>
    </form>}
    {status && <p role="status">{status}</p>}
  </section>;
}
