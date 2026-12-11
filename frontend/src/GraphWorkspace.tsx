import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { applyNodeChanges } from '@xyflow/react';
import { Plus, Save, Download, Search, Maximize, History, Sparkles, Upload, Trash2, ArrowRight } from 'lucide-react';
import { api, auth, publicApi, type ConceptExpandResponse, type Graph } from './services';
import { GraphPreview } from './GraphPreview';
import { FeatureHelpButton } from './FeatureHelp';
import { guides } from './guides';
import { toolGuides } from './helpRegistry';
import { useInterface } from './InterfacePreferences';
import { useQueryClient } from '@tanstack/react-query';

const relationPresets = ['builds on', 'requires', 'evaluates', 'applies to', 'contrasts with'];

export default function GraphWorkspace({ graph, token, userId }: { graph: Graph; token: string; userId?: string }) {
  const cache = useQueryClient();
  const navigate = useNavigate();
  const [draft, setDraft] = useState(graph);
  const [selected, setSelected] = useState<string>();
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [targetId, setTargetId] = useState('');
  const [edgeLabel, setEdgeLabel] = useState('');
  const [saving, setSaving] = useState(false);
  const [expanding, setExpanding] = useState(false);
  const [suggestions, setSuggestions] = useState<ConceptExpandResponse['suggestions']>([]);
  const { preferences } = useInterface();
  const fullscreen = useRef<HTMLElement>(null);
  const versions = useRef<HTMLDialogElement>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const [history, setHistory] = useState<{ revision: number; created_at: string }[]>([]);
  const [historyStatus, setHistoryStatus] = useState('');
  const [remoteRevision, setRemoteRevision] = useState(graph.revision);

  useEffect(() => {
    if (!auth || !token) return;
    const client = auth;
    const channel = client.channel('graph:' + graph.id).on('postgres_changes', {
      event: 'UPDATE', schema: 'public', table: 'graphs', filter: 'id=eq.' + graph.id,
    }, event => {
      if (typeof event.new.revision === 'number') {
        setRemoteRevision(current => Math.max(current, event.new.revision));
        void cache.invalidateQueries({ queryKey: ['graph', userId, graph.id], refetchType: 'none' });
      }
    }).subscribe();
    return () => { void client.removeChannel(channel); };
  }, [token, graph.id, userId, cache]);

  async function showHistory() {
    setHistoryStatus('Loading versions…');
    versions.current?.showModal();
    try {
      setHistory(await api<typeof history>('/graphs/' + draft.id + '/versions', token));
      setHistoryStatus('');
    } catch (error) { setHistoryStatus((error as Error).message); }
  }
  async function loadVersion(revision: number) {
    if (!window.confirm('Replace this draft with version ' + revision + '?')) return;
    try {
      const result = await api<Pick<Graph, 'document'>>('/graphs/' + draft.id + '/versions/' + revision, token);
      update(result.document);
      setSelected(undefined);
      versions.current?.close();
      setStatus('Version loaded as a draft. Save to create a new revision.');
    } catch (error) { setHistoryStatus((error as Error).message); }
  }
  async function toggleFullscreen() {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await fullscreen.current?.requestFullscreen();
    } catch { setStatus('Fullscreen is unavailable in this browser.'); }
  }

  const node = draft.document.nodes.find(item => item.id === selected);
  const expansionInput = {
    concept: node?.label ?? '',
    notes: node?.notes ?? '',
    existingConcepts: draft.document.nodes.map(item => item.label),
  };
  const expansionKey = JSON.stringify(expansionInput);
  function expansionQuery() {
    return {
      queryKey: ['concept-expansion', userId ?? 'guest', graph.id, expansionKey],
      queryFn: () => publicApi<ConceptExpandResponse>('/ai/expand-concept', {
        method: 'POST', body: expansionKey,
      }),
      staleTime: 300_000,
      gcTime: 300_000,
    };
  }
  useEffect(() => {
    if (!selected || !JSON.parse(expansionKey).concept.trim()) return;
    const timer = window.setTimeout(() => {
      void cache.prefetchQuery({
        queryKey: ['concept-expansion', userId ?? 'guest', graph.id, expansionKey],
        queryFn: () => publicApi<ConceptExpandResponse>('/ai/expand-concept', {
          method: 'POST', body: expansionKey,
        }),
        staleTime: 300_000,
        gcTime: 300_000,
      });
    }, 800);
    return () => window.clearTimeout(timer);
  }, [cache, selected, userId, graph.id, expansionKey]);
  const matches = draft.document.nodes.filter(item => item.label.toLowerCase().includes(search.toLowerCase()));

  function update(document: Graph['document']) {
    setDraft(current => ({ ...current, document }));
    setStatus('');
  }
  function addConnection(source: string, target: string, label?: string) {
    if (!target || source === target || draft.document.edges.length >= 450 ||
      draft.document.edges.some(edge => edge.source === source && edge.target === target)) return;
    const cleanLabel = label?.trim() || undefined;
    update({
      ...draft.document,
      edges: [...draft.document.edges, { id: crypto.randomUUID(), source, target, ...(cleanLabel ? { label: cleanLabel } : {}) }],
    });
    setTargetId('');
    setEdgeLabel('');
  }
  async function save() {
    setSaving(true);
    try {
      const result = await api<Graph>('/graphs/' + draft.id, token, {
        method: 'PUT', body: JSON.stringify({ revision: draft.revision, document: draft.document }),
      });
      setDraft(current => ({ ...current, revision: result.revision }));
      cache.setQueryData(['graph', userId, graph.id], result);
      setStatus('Graph saved.');
    } catch (error) {
      setStatus((error as Error).message);
    } finally { setSaving(false); }
  }
  async function deletePrivateGraph() {
    if (!token || !window.confirm('Delete this private graph permanently?')) return;
    try {
      await api<void>('/graphs/' + draft.id, token, { method: 'DELETE' });
      cache.removeQueries({ queryKey: ['graph', userId, graph.id], exact: true });
      navigate('/graphs');
    } catch (error) { setStatus((error as Error).message); }
  }
  function exportGraph() {
    const url = URL.createObjectURL(new Blob([JSON.stringify(draft, null, 2)], { type: 'application/json' }));
    const anchor = Object.assign(document.createElement('a'), { href: url, download: 'nexora-graph.json' });
    anchor.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  async function importGraph(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    try {
      const parsed = JSON.parse(await file.text()) as { document?: Graph['document'] };
      const doc = parsed.document;
      if (!doc || !Array.isArray(doc.nodes) || !Array.isArray(doc.edges)) {
        throw new Error('Invalid graph JSON file.');
      }
      const idSet = new Set(doc.nodes.map(n => n.id));
      if (doc.nodes.length > 150 || doc.edges.length > 450 ||
        doc.edges.some(e => !idSet.has(e.source) || !idSet.has(e.target) || e.source === e.target)) {
        throw new Error('Graph JSON contains invalid concepts or connections.');
      }
      update(doc);
      setSelected(doc.nodes[0]?.id);
      setStatus('Imported draft JSON. Save to persist private graphs.');
    } catch (error) {
      setStatus((error as Error).message);
    }
  }
  async function suggestConcepts() {
    if (!node) return;
    setExpanding(true);
    setSuggestions([]);
    try {
      const result = await cache.fetchQuery(expansionQuery());
      setSuggestions(result.suggestions);
    } catch (error) {
      setStatus((error as Error).message);
    } finally { setExpanding(false); }
  }
  function acceptSuggestion(suggestion: ConceptExpandResponse['suggestions'][number], index: number) {
    if (!node || draft.document.nodes.length >= 150) return;
    const newId = crypto.randomUUID();
    const angle = (index - 1) * 0.7;
    const newNode = {
      id: newId,
      label: suggestion.label.slice(0, 120),
      notes: suggestion.notes.slice(0, 2000),
      x: Math.round(node.x + 210 * Math.cos(angle)),
      y: Math.round(node.y + 130 * Math.sin(angle)),
    };
    const newEdge = {
      id: crypto.randomUUID(),
      source: node.id,
      target: newId,
      label: suggestion.relation.slice(0, 80),
    };
    update({
      nodes: [...draft.document.nodes, newNode],
      edges: draft.document.edges.length < 450 ? [...draft.document.edges, newEdge] : draft.document.edges,
    });
    setSuggestions(current => current.filter(item => item.label !== suggestion.label));
    setStatus(`Added "${newNode.label}" connected with "${newEdge.label}".`);
  }

  return <section ref={fullscreen} className="panel graph-editor">
    <div className="panel-head"><div><h2>{draft.name}</h2><p>{token ? 'Private graph' : 'Sample graph · edits reset when reopened'}</p></div>
      <div className="actions">
        <FeatureHelpButton guide={guides.editor}/>
        <button data-tour="concept-create" className="subtle" onClick={() => {
          const id = crypto.randomUUID();
          update({ ...draft.document, nodes: [...draft.document.nodes, { id, label: 'New concept', notes: '', x: 100 + draft.document.nodes.length * 22, y: 120 }] });
          setSelected(id);
          setSuggestions([]);
        }} disabled={draft.document.nodes.length >= 150}><Plus size={16}/> Concept</button>
        <details data-tour="graph-tools" className="advanced-controls graph-more" open={preferences.advanced}><summary>More graph tools</summary><div className="actions">
          <button title="Expand the graph to fill the screen" className="icon-button" aria-label="Toggle fullscreen" onClick={toggleFullscreen}><Maximize size={16}/></button>
          {token && <button data-tour="graph-versions" className="subtle" onClick={showHistory}><History size={16}/> Versions</button>}
          <button data-tour="graph-export" className="subtle" onClick={exportGraph}><Download size={16}/> Export</button>
          <button className="subtle" type="button" onClick={() => fileInput.current?.click()}><Upload size={16}/> Import</button>
          <input ref={fileInput} type="file" accept="application/json,.json" hidden onChange={importGraph}/>
          {token && <button className="subtle" type="button" onClick={deletePrivateGraph}><Trash2 size={16}/> Delete graph</button>}
          <FeatureHelpButton named guide={toolGuides.export}/>
        </div></details>
        {token && <button className="primary" onClick={save} disabled={saving}><Save size={16}/> {saving ? 'Saving…' : 'Save'}</button>}
      </div>
    </div>
    <div className="graph-grid">
      <div data-tour="graph-canvas" className="canvas editor-canvas"><GraphPreview graph={draft} selected={selected} select={id => { setSelected(id); setTargetId(''); setSuggestions([]); }} editable
        move={(changes, nodes) => {
          if (!changes.some(change => change.type === 'position')) return;
          const positions = new Map(applyNodeChanges(changes, nodes).map(node => [node.id, node.position]));
          setDraft(current => ({ ...current, document: { ...current.document,
            nodes: current.document.nodes.map(node => ({ ...node, ...positions.get(node.id) })),
          } }));
        }}
        connect={(s, t) => addConnection(s, t)}/></div>
      <aside className="graph-detail"><div className="feature-heading"><h3>Concepts</h3><FeatureHelpButton named guide={toolGuides.concepts}/></div>
        <label><Search size={15}/> Find a concept<input data-tour="concept-find" value={search} onChange={event => setSearch(event.target.value)} /></label>
        <div className="concept-list">{matches.map(item => <button key={item.id} className={selected === item.id ? 'selected' : ''} onClick={() => { setSelected(item.id); setTargetId(''); setSuggestions([]); }}>{item.label}</button>)}
          {!matches.length && <p>No matching concepts.</p>}</div>
        {node ? <>
          <label>Concept name<input maxLength={120} value={node.label} onChange={event => update({ ...draft.document,
            nodes: draft.document.nodes.map(item => item.id === node.id ? { ...item, label: event.target.value } : item),
          })}/></label>
          <label>Notes<textarea maxLength={2000} value={node.notes} onChange={event => update({ ...draft.document,
            nodes: draft.document.nodes.map(item => item.id === node.id ? { ...item, notes: event.target.value } : item),
          })}/></label>
          <div className="actions" style={{ marginBottom: 12 }}>
            <button type="button" className="subtle" onClick={suggestConcepts} disabled={expanding || draft.document.nodes.length >= 150}>
              <Sparkles size={15}/> {expanding ? 'Suggesting…' : 'Suggest related concepts'}
            </button>
            <Link className="text-link" to={'/tutor?concept=' + encodeURIComponent(node.label)}>Ask Tutor <ArrowRight size={15}/></Link>
          </div>
          {suggestions.length > 0 && <div className="suggestion-box">
            <strong>Suggested expansions</strong>
            <ul className="publications">{suggestions.map((item, idx) => <li key={item.label}>
              <strong>{item.label}</strong> <small>({item.relation})</small>
              <p>{item.notes}</p>
              <button type="button" className="subtle" onClick={() => acceptSuggestion(item, idx)}>Add to graph</button>
            </li>)}</ul>
          </div>}
          <form onSubmit={event => {
            event.preventDefault();
            addConnection(node.id, targetId, edgeLabel);
          }}>
            <div className="feature-heading"><h3>Connections</h3><FeatureHelpButton named guide={toolGuides.connections}/></div>
            <label>Connect to<select data-tour="concept-connect" value={targetId} onChange={event => setTargetId(event.target.value)} required>
              <option value="">Choose a concept</option>
              {draft.document.nodes.filter(item => item.id !== node.id && !draft.document.edges.some(edge =>
                edge.source === node.id && edge.target === item.id)).map(item => <option key={item.id} value={item.id}>{item.label}</option>)}
            </select></label>
            <label>Relationship label (optional)<input list="relation-presets" maxLength={80} value={edgeLabel} onChange={event => setEdgeLabel(event.target.value)} placeholder="e.g. builds on"/></label>
            <datalist id="relation-presets">{relationPresets.map(preset => <option key={preset} value={preset}/>)}</datalist>
            <button className="subtle" disabled={!targetId || draft.document.edges.length >= 450}>Add connection</button>
          </form>
          <div className="concept-list">
            {draft.document.edges.filter(edge => edge.source === node.id || edge.target === node.id).map(edge => {
              const related = draft.document.nodes.find(item => item.id === (edge.source === node.id ? edge.target : edge.source));
              return <button key={edge.id} onClick={() => {
                if (window.confirm('Remove this connection from the draft?')) {
                  update({ ...draft.document, edges: draft.document.edges.filter(edgeItem => edgeItem.id !== edge.id) });
                }
              }}>Remove connection with {related?.label}{edge.label ? ` (${edge.label})` : ''}</button>;
            })}
          </div>
          <button className="subtle" onClick={() => {
            if (!window.confirm('Remove this concept and its connections from the draft?')) return;
            update({ nodes: draft.document.nodes.filter(item => item.id !== node.id),
              edges: draft.document.edges.filter(edge => edge.source !== node.id && edge.target !== node.id) });
            setSelected(undefined);
          }}>Remove concept</button>
        </> : <p>Select a concept to read or edit its notes.</p>}
      </aside>
    </div>
    {remoteRevision > draft.revision && <p role="status" className="feedback">A newer revision is available. Export any unsaved changes before reopening this graph.</p>}
    <dialog ref={versions} className="panel version-dialog" aria-label="Graph versions">
      <div className="panel-head"><h2>Graph versions</h2><FeatureHelpButton named guide={toolGuides.history}/><button className="subtle" onClick={() => versions.current?.close()}>Close</button></div>
      {historyStatus && <p className="feedback" role="status">{historyStatus}</p>}
      <div className="version-list">{history.map(version => <button key={version.revision} className="subtle" onClick={() => loadVersion(version.revision)}>
        Version {version.revision} · {new Date(version.created_at).toLocaleString()}
      </button>)}</div>
    </dialog>
    {status && <p className="feedback" role="status">{status}</p>}
  </section>;
}
