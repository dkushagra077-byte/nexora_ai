# Feature help inventory

This inventory covers all implemented workspace modules and their contextual `How to Use` guides. Interactive practice uses isolated sample data, and interface preferences and tutorial progress are stored in the browser.

| Feature | Route | Local How to Use | Quick guide | Walkthrough | Interactive demonstration | Verification |
| --- | --- | --- | --- | --- | --- | --- |
| Getting started | / | Yes | Yes | Guided steps | Example | Route and focus check |
| Dashboard and quick actions | /overview | Yes | Yes | Live spotlight | Example | Route, focus, graph selection, studio links, and research navigation checks |
| Graph list and creation | /graphs | Yes | Yes | Spotlight when controls are available | Example | Sample navigation tested; private persistence tested via RLS & API |
| Sample & private knowledge graph | /graphs/sample, /graphs/:id | Yes | Yes | Live spotlight | Sample connection diagram | Concept edits, labeled edges, AI/structured expansion, import/export, and draft preservation checked |
| Research Studio & synthesis | /research | Yes | Yes | Live spotlight | Focused-search & source exercises | Crossref metadata, synthesis, and Vault saving tested in browser |
| AI Tutor | /tutor | Yes | Yes | Guided steps | Example | Level selection, structured explanation, flashcard creation, and Vault saving checked |
| Socratic Debate | /debate | Yes | Yes | Guided steps | Example | Stance selection, multi-turn counter-questions, rubric scoring, and Vault saving checked |
| Interactive Labs | /labs | Yes | Yes | Guided steps | Example | Gradient Descent, Linear Regression, and Bayesian Updating interactions + mastery logging checked |
| Adaptive Roadmap & Quizzes | /learn | Yes | Yes | Guided steps | Example | 4-stage roadmap generation, quiz completion, scoring, and mastery logging checked |
| Flashcards | /flashcards | Yes | Yes | Guided steps | Example | Creation, spaced repetition intervals, concept generation, deletion, and reload persistence checked |
| Knowledge Vault & Analytics | /vault | Yes | Yes | Guided steps | Example | Saved papers, study sessions, mastery bars, search filter, and JSON archive export checked |
| Authentication screens | /login, /register, /reset-password, /update-password | Yes | Yes | Guided steps | Examples | Guide routing and focus checked; live flows require hosted Supabase |
| Onboarding and profile settings | /onboarding, /settings | Yes | Yes | Guided steps | Examples | Guide routing, preferences, reduced motion, and reload persistence checked |
| Searchable Help Center | /help | Yes | Yes | Guided steps | Opens registered examples and exercises | Search and mobile guide navigation checked |
| Page not found | Unrecognized routes | Yes | Yes | Guided steps | Example | Route and focus check |
