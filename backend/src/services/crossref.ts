import { z } from 'zod';

export const researchQuery = z.object({
  query: z.string().trim().min(3).max(200),
  from: z.coerce.number().int().min(1000).max(2200).optional(),
  to: z.coerce.number().int().min(1000).max(2200).optional(),
}).refine(value => !value.from || !value.to || value.from <= value.to, {
  message: 'The start year must be on or before the end year.',
});

const authors = z.array(z.object({ given: z.string().optional(), family: z.string().optional(), name: z.string().optional() }));
const item = z.object({
  DOI: z.string().regex(/^10\.\d{4,9}\/\S+$/),
  title: z.array(z.string()).optional(),
  author: authors.optional(),
  published: z.object({ 'date-parts': z.array(z.array(z.number().int())) }).optional(),
  'container-title': z.array(z.string()).optional(),
});
const payload = z.object({ message: z.object({ items: z.array(z.unknown()) }) });

export async function searchPublications(input: z.infer<typeof researchQuery>, signal: AbortSignal, retrieve = fetch) {
  const url = new URL('https://api.crossref.org/v1/works');
  url.searchParams.set('query.bibliographic', input.query);
  url.searchParams.set('rows', '8');
  url.searchParams.set('select', 'DOI,title,author,published,container-title');
  const filters = [
    input.from && 'from-pub-date:' + input.from + '-01-01',
    input.to && 'until-pub-date:' + input.to + '-12-31',
  ].filter(Boolean);
  if (filters.length) url.searchParams.set('filter', filters.join(','));
  if (process.env.CROSSREF_CONTACT_EMAIL) url.searchParams.set('mailto', process.env.CROSSREF_CONTACT_EMAIL);
  const response = await retrieve(url, { signal, redirect: 'error', headers: { Accept: 'application/json' } });
  if (!response.ok) throw new Error('Crossref availability error');
  const { message } = payload.parse(await response.json());
  const seen = new Set<string>();
  return message.items.flatMap(raw => {
    const parsed = item.safeParse(raw);
    if (!parsed.success) return [];
    const source = parsed.data;
    const doi = source.DOI.toLowerCase();
    const title = source.title?.[0]?.trim();
    if (!title || seen.has(doi)) return [];
    seen.add(doi);
    return [{
      doi: source.DOI,
      url: 'https://doi.org/' + source.DOI.split('/').map(encodeURIComponent).join('/'),
      title,
      authors: (source.author ?? []).map(author => author.name || [author.given, author.family].filter(Boolean).join(' ')).filter(Boolean),
      publication: source['container-title']?.[0] ?? null,
      year: source.published?.['date-parts'][0]?.[0] ?? null,
    }];
  });
}
