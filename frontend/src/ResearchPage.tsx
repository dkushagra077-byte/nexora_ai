import { FeatureHelpButton } from './FeatureHelp';
import { guides } from './guides';
import { toolGuides } from './helpRegistry';
import { useInterface } from './InterfacePreferences';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Bookmark, Check, ExternalLink, LoaderCircle, Search, Sparkles, X } from 'lucide-react';
import { publicApi, saveResearchToVault, type Publication, type SynthesisResponse } from './services';

class PublicationSearchError extends Error { }

export default function ResearchPage({ token = '', owner = 'guest' }: { token?: string; owner?: string }) {
  const [params] = useSearchParams();
  const { preferences } = useInterface();
  const request = useRef<AbortController | null>(null);
  const [results, setResults] = useState<Publication[] | null>(null);
  const [submitted, setSubmitted] = useState('');
  const [message, setMessage] = useState('');
  const [pending, setPending] = useState(false);
  const [synthesizing, setSynthesizing] = useState(false);
  const [synthesis, setSynthesis] = useState<SynthesisResponse | null>(null);
  const [savedDois, setSavedDois] = useState<string[]>([]);
  useEffect(() => () => request.current?.abort(), []);

  async function search(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    request.current?.abort();
    const controller = new AbortController();
    request.current = controller;
    const form = new FormData(event.currentTarget);
    const searchParams = new URLSearchParams();
    for (const [key, value] of form) if (String(value).trim()) searchParams.set(key, String(value).trim());
    setPending(true);
    setResults(null);
    setSynthesis(null);
    setMessage('');
    setSubmitted(searchParams.get('query') ?? '');
    try {
      const url = (import.meta.env.VITE_API_URL ?? '') + '/api/v1/research/publications?' + searchParams;
      const response = await fetch(url, { signal: controller.signal });
      const result = await response.json();
      if (!response.ok) throw new PublicationSearchError(result.error ?? 'Publication search failed. Try a different topic or try again shortly.');
      if (!controller.signal.aborted) setResults(result.sources);
    } catch (error) {
      if (!controller.signal.aborted) {
        setMessage(error instanceof PublicationSearchError ? error.message : 'The search could not connect. Check your connection and choose Find publications to try again.');
      }
    } finally { if (request.current === controller) setPending(false); }
  }

  async function synthesize() {
    if (!results?.length) return;
    setSynthesizing(true);
    setMessage('');
    try {
      const result = await publicApi<SynthesisResponse>('/research/synthesize', {
        method: 'POST',
        body: JSON.stringify({ topic: submitted || 'Research topic', sources: results }),
      });
      setSynthesis(result);
    } catch (error) {
      setMessage((error as Error).message);
    } finally { setSynthesizing(false); }
  }

  async function saveSource(source: Publication) {
    try {
      await saveResearchToVault(token, owner, { ...source, topic: submitted });
      setSavedDois(current => [...new Set([...current, source.doi])]);
      setMessage(`Saved "${source.title}" to your Knowledge Vault.`);
    } catch (error) {
      setMessage((error as Error).message);
    }
  }

  return <section className="panel text-page research-page">
    <div className="feature-heading"><h1>Research Studio</h1><FeatureHelpButton guide={guides.research}/></div>
    <p>Search Crossref for publication titles, authors and DOI links. Searches are sent to Crossref.</p>
    <form onSubmit={search}>
      <label>Research topic<input data-tour="research-topic" name="query" defaultValue={params.get("query") ?? ""} minLength={3} maxLength={200} required placeholder="e.g. linear regression"/></label>
      <details className="advanced-controls" open={preferences.advanced}><summary>Filter by publication year</summary><div className="year-fields">
        <label>From year<input name="from" type="number" min={1000} max={2200}/></label>
        <label>To year<input name="to" type="number" min={1000} max={2200}/></label>
      </div></details>
      <div className="actions">
        <button className="primary" data-tour="research-submit" disabled={pending}><Search size={16}/> Find publications</button>
        {pending && <button className="subtle" type="button" onClick={() => {
          request.current?.abort();
          setMessage('Search canceled.');
        }}><X size={16}/> Cancel</button>}
      </div>
    </form>
    {pending && <p className="research-feedback" role="status"><LoaderCircle size={17} className="request-spinner" aria-hidden="true"/>Retrieving publication metadata…</p>}
    {message && <p className="research-feedback" role="status">{message}</p>}
    {results && <section className="research-results">
      <div className="feature-heading" data-tour="research-results"><h2>Publications for “{submitted}”</h2><FeatureHelpButton named guide={toolGuides.sources}/></div>
      <p>Crossref metadata. Full text and source claims require separate review.</p>
      {results.length > 0 && <div className="actions" style={{ margin: '10px 0 14px' }}>
        <button type="button" className="subtle" onClick={synthesize} disabled={synthesizing}>
          <Sparkles size={16}/> {synthesizing ? 'Synthesizing…' : 'Synthesize findings'}
        </button>
        <Link className="text-link" to="/vault">Open Vault</Link>
      </div>}
      {synthesis && <div className="studio-card" aria-label="Research synthesis">
        <h3>Evidence synthesis ({synthesis.mode === 'gemini' ? 'AI' : 'Structured'})</h3>
        <p>{synthesis.summary}</p>
        <strong>Key themes</strong>
        <ul>{synthesis.themes.map(theme => <li key={theme}>{theme}</li>)}</ul>
        <strong>Verification questions</strong>
        <ul>{synthesis.openQuestions.map(q => <li key={q}>{q}</li>)}</ul>
        <strong>Suggested concepts to explore</strong>
        <ul>{synthesis.suggestedConcepts.map(c => <li key={c.label}><strong>{c.label}</strong> ({c.relation}): {c.notes}</li>)}</ul>
      </div>}
      {results.length === 0 && <p>No publications matched the search.</p>}
      <ul className="publications">{results.map(source => {
        const saved = savedDois.includes(source.doi);
        return <li key={source.doi}>
          <a className="text-link" href={source.url} target="_blank" rel="noreferrer">{source.title} <ExternalLink size={15}/></a>
          <p>{[source.authors.join(', '), source.publication, source.year].filter(Boolean).join(' · ')}</p>
          <div className="actions" style={{ justifyContent: 'space-between', marginTop: 6 }}>
            <small>{source.doi}</small>
            <button type="button" className="subtle" onClick={() => saveSource(source)} disabled={saved}>
              {saved ? <><Check size={15}/> Saved to Vault</> : <><Bookmark size={15}/> Save to Vault</>}
            </button>
          </div>
        </li>;
      })}</ul>
    </section>}
  </section>;
}
