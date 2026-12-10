import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ExternalLink, Search, X } from 'lucide-react';

type Publication = {
  doi: string; url: string; title: string; authors: string[]; publication: string | null; year: number | null;
};

export default function ResearchPage() {
  const [params] = useSearchParams();
  const request = useRef<AbortController | null>(null);
  const [results, setResults] = useState<Publication[] | null>(null);
  const [submitted, setSubmitted] = useState('');
  const [message, setMessage] = useState('');
  const [pending, setPending] = useState(false);
  useEffect(() => () => request.current?.abort(), []);

  async function search(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    request.current?.abort();
    const controller = new AbortController();
    request.current = controller;
    const form = new FormData(event.currentTarget);
    const params = new URLSearchParams();
    for (const [key, value] of form) if (String(value).trim()) params.set(key, String(value).trim());
    setPending(true);
    setResults(null);
    setMessage('');
    setSubmitted(params.get('query') ?? '');
    try {
      const url = (import.meta.env.VITE_API_URL ?? '') + '/api/v1/research/publications?' + params;
      const response = await fetch(url, { signal: controller.signal });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? 'Publication search failed.');
      if (!controller.signal.aborted) setResults(result.sources);
    } catch (error) {
      if (!controller.signal.aborted) setMessage((error as Error).message);
    } finally { if (request.current === controller) setPending(false); }
  }
  return <section className="panel text-page research-page">
    <h1>Research Studio</h1>
    <p>Search Crossref for publication titles, authors and DOI links. Searches are sent to Crossref.</p>
    <form onSubmit={search}>
      <label>Research topic<input name="query" defaultValue={params.get("query") ?? ""} minLength={3} maxLength={200} required placeholder="e.g. linear regression"/></label>
      <div className="year-fields">
        <label>From year<input name="from" type="number" min={1000} max={2200}/></label>
        <label>To year<input name="to" type="number" min={1000} max={2200}/></label>
      </div>
      <div className="actions">
        <button className="primary" disabled={pending}><Search size={16}/> Find publications</button>
        {pending && <button className="subtle" type="button" onClick={() => {
          request.current?.abort();
          setMessage('Search canceled.');
        }}><X size={16}/> Cancel</button>}
      </div>
    </form>
    {pending && <p role="status">Retrieving publication metadata…</p>}
    {message && <p role="status">{message}</p>}
    {results && <>
      <h2>Publications for “{submitted}”</h2>
      <p>Crossref metadata. Full text and source claims require separate review.</p>
      {results.length === 0 && <p>No publications matched the search.</p>}
      <ul className="publications">{results.map(source => <li key={source.doi}>
        <a className="text-link" href={source.url} target="_blank" rel="noreferrer">{source.title} <ExternalLink size={15}/></a>
        <p>{[source.authors.join(', '), source.publication, source.year].filter(Boolean).join(' · ')}</p>
        <small>{source.doi}</small>
      </li>)}</ul>
    </>}
  </section>;
}
