# Known limitations

- Email verification, password recovery, Google sign-in, Realtime revision delivery, and multi-device Postgres persistence require configuring a live Supabase project (`SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`) and applying `supabase/migrations/`.
- When `GEMINI_API_KEY` is not set on the backend, AI Tutor, Socratic Debate, Research Synthesis, Concept Expansion, Adaptive Roadmap, and Concept Quiz operate using the built-in structured pedagogical fallback engine (`mode: "structured"`) rather than live Gemini LLM generation (`mode: "gemini"`).
- Research Studio retrieves Crossref bibliographic metadata (not full-text PDFs); learners should inspect the primary DOI source before citing claims.
- Account data deletion clears user-owned Postgres rows via RLS; deleting the underlying `auth.users` identity record requires Supabase Admin/Dashboard or an explicit service-role action.
- Automated Playwright accessibility checks cover keyboard focus/dismissal, landmark roles, reduced motion, and mobile viewports, and do not substitute for a formal third-party WCAG 2.2 AA audit.
