import { useEffect, useRef, useState } from 'react';
import { applyNodeChanges } from '@xyflow/react';
import { Plus, Save, Download, Search, Maximize, History } from 'lucide-react';
import { api, auth, type Graph } from './services';
import { GraphPreview } from './GraphPreview';

export default function GraphWorkspace({ graph, token }: { graph: Graph; token: string }) {
  const [draft, setDraft] = useState(graph);
  const [selected, setSelected] = useState<string>();
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [targetId, setTargetId] = useState('');
  const [saving, setSaving] = useState(false);
  const fullscreen = useRef<HTMLElement>(null);
  const versions = useRef<HTMLDialogElement>(null);
  const [history, setHistory] = useState<{ revision: number; created_at: string }[]>([]);
  const [historyStatus, setHistoryStatus] = useState('');
  const [remoteRevision, setRemoteRevision] = useState(graph.revision);
  useEffect(() => {
    if (!auth || !token) return;
    const client = auth;
    const channel = client.channel('graph:' + graph.id).on('postgres_changes', {
      event: 'UPDATE', schema: 'public', table: 'graphs', filter: 'id=eq.' + graph.id,
    }, event => {
      if (typeof event.new.revision === 'number') setRemoteRevision(current => Math.max(current, event.new.revision));
    }).subscribe();
    return () => { void client.removeChannel(channel); };
  }, [token, graph.id]);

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
  const node = draft.document.nodes.find(node => node.id === selected);
  const matches = draft.document.nodes.filter(node => node.label.toLowerCase().includes(search.toLowerCase()));
  function update(document: Graph['document']) {
    setDraft(current => ({ ...current, document }));
    setStatus('');
  }
  function addConnection(source: string, target: string) {
    if (!target || source === target || draft.document.edges.length >= 450 ||
      draft.document.edges.some(edge => edge.source === source && edge.target === target)) return;
    update({ ...draft.document, edges: [...draft.document.edges, { id: crypto.randomUUID(), source, target }] });
    setTargetId('');
  }
  async function save() {
    setSaving(true);
    try {
      const result = await api<Graph>('/graphs/' + draft.id, token, {
        method: 'PUT', body: JSON.stringify({ revision: draft.revision, document: draft.document }),
      });
      setDraft(current => ({ ...current, revision: result.revision }));
      setStatus('Graph saved.');
    } catch (error) {
      setStatus((error as Error).message);
    } finally { setSaving(false); }
  }
  function exportGraph() {
    const url = URL.createObjectURL(new Blob([JSON.stringify(draft, null, 2)], { type: 'application/json' }));
    const anchor = Object.assign(document.createElement('a'), { href: url, download: 'nexora-graph.json' });
    anchor.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  return <section ref={fullscreen} className="panel graph-editor">
    <div className="panel-head"><div><h2>{draft.name}</h2><p>{token ? 'Private graph' : 'Sample graph · edits reset when reopened'}</p></div>
      <div className="actions">
        <button className="subtle" onClick={() => {
          const id = crypto.randomUUID();
          update({ ...draft.document, nodes: [...draft.document.nodes, { id, label: 'New concept', notes: '', x: 100 + draft.document.nodes.length * 22, y: 120 }] });
          setSelected(id);
        }} disabled={draft.document.nodes.length >= 150}><Plus size={16}/> Concept</button>
        <button className="icon-button" aria-label="Toggle fullscreen" onClick={toggleFullscreen}><Maximize size={16}/></button>
        {token && <button className="subtle" onClick={showHistory}><History size={16}/> Versions</button>}
        <button className="subtle" onClick={exportGraph}><Download size={16}/> Export</button>
        {token && <button className="primary" onClick={save} disabled={saving}><Save size={16}/> {saving ? 'Saving…' : 'Save'}</button>}
      </div>
    </div>
    <div className="graph-grid">
      <div className="canvas editor-canvas"><GraphPreview graph={draft} selected={selected} select={id => { setSelected(id); setTargetId(''); }} editable
        move={(changes, nodes) => {
          if (!changes.some(change => change.type === 'position')) return;
          const positions = new Map(applyNodeChanges(changes, nodes).map(node => [node.id, node.position]));
          setDraft(current => ({ ...current, document: { ...current.document,
            nodes: current.document.nodes.map(node => ({ ...node, ...positions.get(node.id) })),
          } }));
        }}
        connect={addConnection}/></div>
      <aside className="graph-detail">
        <label><Search size={15}/> Find a concept<input value={search} onChange={event => setSearch(event.target.value)} /></label>
        <div className="concept-list">{matches.map(item => <button key={item.id} className={selected === item.id ? 'selected' : ''} onClick={() => { setSelected(item.id); setTargetId(''); }}>{item.label}</button>)}
          {!matches.length && <p>No matching concepts.</p>}</div>
        {node ? <>
          <label>Concept name<input maxLength={120} value={node.label} onChange={event => update({ ...draft.document,
            nodes: draft.document.nodes.map(item => item.id === node.id ? { ...item, label: event.target.value } : item),
          })}/></label>
          <label>Notes<textarea maxLength={2000} value={node.notes} onChange={event => update({ ...draft.document,
            nodes: draft.document.nodes.map(item => item.id === node.id ? { ...item, notes: event.target.value } : item),
          })}/></label>
          <form onSubmit={event => {
            event.preventDefault();
            addConnection(node.id, targetId);
          }}>
            <label>Connect to<select value={targetId} onChange={event => setTargetId(event.target.value)} required>
              <option value="">Choose a concept</option>
              {draft.document.nodes.filter(item => item.id !== node.id && !draft.document.edges.some(edge =>
                edge.source === node.id && edge.target === item.id)).map(item => <option key={item.id} value={item.id}>{item.label}</option>)}
            </select></label>
            <button className="subtle" disabled={!targetId || draft.document.edges.length >= 450}>Add connection</button>
          </form>
          <div className="concept-list">
            {draft.document.edges.filter(edge => edge.source === node.id || edge.target === node.id).map(edge => {
              const related = draft.document.nodes.find(item => item.id === (edge.source === node.id ? edge.target : edge.source));
              return <button key={edge.id} onClick={() => {
                if (window.confirm('Remove this connection from the draft?')) {
                  update({ ...draft.document, edges: draft.document.edges.filter(edgeItem => edgeItem.id !== edge.id) });
                }
              }}>Remove connection with {related?.label}</button>;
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
      <div className="panel-head"><h2>Graph versions</h2><button className="subtle" onClick={() => versions.current?.close()}>Close</button></div>
      {historyStatus && <p className="feedback" role="status">{historyStatus}</p>}
      <div className="version-list">{history.map(version => <button key={version.revision} className="subtle" onClick={() => loadVersion(version.revision)}>
        Version {version.revision} · {new Date(version.created_at).toLocaleString()}
      </button>)}</div>
    </dialog>
    {status && <p className="feedback" role="status">{status}</p>}
  </section>;
}
