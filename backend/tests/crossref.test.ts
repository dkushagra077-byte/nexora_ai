import { expect, it, vi } from 'vitest';
import { researchQuery, searchPublications } from '../src/services/crossref.js';

it('builds a bounded Crossref search and maps only actual DOI records', async () => {
  const match = {
    DOI: '10.1234/Example',
    title: ['An example record'],
    author: [{ given: 'A.', family: 'Author' }],
    published: { 'date-parts': [[2024, 6]] },
    URL: 'https://untrusted.example',
  };
  const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(Response.json({
    message: { items: [match, { ...match, DOI: '10.1234/example' }, { title: ['Missing DOI'] }] },
  }));
  const items = await searchPublications({ query: 'linear regression', from: 2020, to: 2024 }, new AbortController().signal, fetchMock);
  const url = fetchMock.mock.calls[0][0] as URL;
  expect(url.hostname).toBe('api.crossref.org');
  expect(url.searchParams.get('filter')).toBe('from-pub-date:2020-01-01,until-pub-date:2024-12-31');
  expect(items).toEqual([{
    doi: '10.1234/Example', url: 'https://doi.org/10.1234/Example', title: 'An example record',
    authors: ['A. Author'], year: 2024, publication: null,
  }]);
});

it('rejects reversed year windows and provider errors', async () => {
  expect(researchQuery.safeParse({ query: 'regression', from: 2025, to: 2024 }).success).toBe(false);
  const upstream = vi.fn<typeof fetch>().mockResolvedValue(new Response(null, { status: 429 }));
  await expect(searchPublications({ query: 'regression' }, new AbortController().signal, upstream)).rejects.toThrow();
});
