# Architecture

The React and Vite frontend owns rendering, routing, graph interactions and Supabase Auth sessions. TanStack Query fetches private resources from the versioned Express API. Express validates request bodies with Zod, verifies bearer tokens with Supabase Auth and uses a request-scoped client for data access. The database enforces ownership through row-level security.

The graph document stores nodes and connections together so each save is atomic. The API checks that relationship endpoints exist and requires the current revision when saving, preventing an outdated editor from silently replacing a newer save. The current schema uses private ownership as its workspace boundary.

```mermaid
erDiagram
  AUTH_USERS ||--o| PROFILES : "has"
  AUTH_USERS ||--o{ GRAPHS : "owns"
  AUTH_USERS { uuid id PK }
  PROFILES {
    uuid id PK,FK
    text display_name
    text goal
    text level
  }
  GRAPHS {
    uuid id PK
    uuid owner_id FK
    text name
    int revision
    jsonb document
    timestamptz updated_at
  }
```

The seeded example graph resides in the frontend and requires no account. Private graph documents live in Postgres. pgvector is enabled by the migration as a prerequisite for a future retrieval layer.

