# NEXORA AI

**Intelligence Beyond Learning**

Don’t Just Learn. Discover, Connect, Question and Create.

## Run locally on Windows

Open this folder in Google Antigravity and use its integrated PowerShell terminal. Use Node.js 24 LTS and npm. The npm.cmd executable works with PowerShell execution policies that block npm.ps1.

```powershell
npm.cmd ci
npm.cmd run dev
```

Open http://localhost:5173. Choose **Open workspace**, then **Explore the sample graph**. Select a concept, add one of your own, drag between node handles, and export the draft. Sample changes reset when you reopen the graph.

The Vite frontend proxies requests to the Express API at http://127.0.0.1:4000. Check the API independently with:

```powershell
Invoke-RestMethod http://localhost:4000/api/v1/health
```

## Enable accounts and private graphs

1. Create a Supabase project and apply the SQL files in supabase/migrations in order using the SQL editor or Supabase CLI.
2. Copy frontend/.env.example and backend/.env.example to .env in their respective folders. Set each project URL and publishable key. Keep the frontend API URL blank for local development.
3. Set the Supabase Auth Site URL to http://localhost:5173 and allow http://localhost:5173/overview and http://localhost:5173/update-password as redirect URLs. Keep email confirmation enabled. Configure the Google provider if you need Google sign-in.
4. Restart the dev servers. Register, confirm your email, sign in, and set a learning goal. Create a private graph, add a concept, save it, and reopen it to check persistence.

Supabase owns password storage, email confirmation, reset and OAuth. The browser uses its publishable key. The API forwards a verified user token so database row-level policies apply.

## Discover publications

Open Research Studio or select **Find related publications** from a concept on the overview. The search uses the Crossref public API and returns publication metadata and DOI links. Set CROSSREF_CONTACT_EMAIL on the API if you want to use the Crossref polite pool.

## Verify

```powershell
npm.cmd run build
npm.cmd test
npx.cmd playwright install chromium
npm.cmd run test:e2e
```

See [PROJECT_STATUS.md](PROJECT_STATUS.md), [ARCHITECTURE.md](ARCHITECTURE.md) and [KNOWN_LIMITATIONS.md](KNOWN_LIMITATIONS.md) for phase status and pending checks. [OpenAPI](docs/openapi.yaml) describes the current Express API.
