# DevGraph — Developer Skill & Collaboration Network

A graph-powered app that lets you explore developers, their skills, the projects
they've built, and how they're connected to other developers through shared
skills — including connections that would be genuinely painful to compute in SQL.

Built for the Wexa AI CognoDB assignment.

---

## What it does

- **Browse developers** — see each person's skills, projects, and companies.
- **Developer detail view** — skills color-coded by proficiency level, project
  history, and company info.
- **Network view (the graph part)** — for any developer, see who they're
  connected to through *shared skills* (a 2-hop traversal), ranked by how many
  skills they have in common.
- **Related skills** — "developers with X also know..." powered by a
  Skill → Developer → Skill traversal.

---

## Why a graph database?

The core question this app answers is:

> *"Find people connected through shared skills or projects within N hops,
> ranked by connection strength."*

In SQL, this needs a self-join per hop, or a recursive CTE that becomes
unreadable past 2 hops, and gets slower as the join count grows. In Cypher,
it's one readable pattern:

```cypher
(a)-[:HAS_SKILL]->(s)<-[:HAS_SKILL]-(b)-[:WORKED_ON]->(p)
```

Two other reasons graph fit better than relational here:

- **Relationships are first-class with their own properties.** `HAS_SKILL` carries
  a `level` (e.g. `"expert"`), which is a fact about the *connection*, not
  about either node — this doesn't map cleanly to a plain join table.
- **Traversal cost scales with relationships actually walked, not table size.**
  A 2-hop query stays cheap even as the developer/skill graph grows, unlike SQL
  joins, which get more expensive as you add more self-joins.

---

## Data model

```
(Developer)-[:HAS_SKILL {level}]->(Skill)
(Developer)-[:WORKED_ON]->(Project)-[:USES_SKILL]->(Skill)
(Project)-[:BUILT_AT]->(Company)
(Developer)-[:WORKED_AT]->(Company)
```

| Node        | Key properties     |
|-------------|---------------------|
| `Developer` | `id`, `name`        |
| `Skill`     | `name`               |
| `Project`   | `id`, `name`         |
| `Company`   | `id`, `name`         |

| Relationship  | Direction               | Properties |
|---------------|--------------------------|------------|
| `HAS_SKILL`   | Developer → Skill        | `level`    |
| `WORKED_ON`   | Developer → Project      | —          |
| `USES_SKILL`  | Project → Skill          | —          |
| `BUILT_AT`    | Project → Company        | —          |
| `WORKED_AT`   | Developer → Company      | —          |

---

## Tech stack

- **Backend:** Node.js, Express, TypeScript, `neo4j-driver`
- **Database:** CognoDB Cloud (Neo4j-compatible, accessed via Bolt protocol)
- **Frontend:** React, TypeScript, Vite, Tailwind CSS, MUI (Material UI)
- **Deployment:** Render (backend), Vercel (frontend)

---

## Project structure

```
devgraph/
  backend/
    src/
      db.ts             # CognoDB connection
      seed.ts           # seed script — creates sample data
      routes/
        developers.ts   # list, detail, 2-hop network query
        skills.ts        # related-skills query
      index.ts           # Express server entry
    .env                 # not committed — see setup below
    package.json
    tsconfig.json
  frontend/
    src/
      api.ts              # typed fetch wrapper
      theme.ts             # MUI dark theme
      hooks/
        useAsync.ts       # reusable loading/empty/error hook
      components/
        SkillChip.tsx     # skill chip, colored by level
      pages/
        DevelopersPage.tsx
        DeveloperDetailPage.tsx
      App.tsx
      main.tsx
```

---

## Setup instructions

### 1. CognoDB Cloud

1. Sign up at [console.cognodb.com](https://console.cognodb.com/signup).
2. Create a free `c0` instance in the nearest region.
3. Copy the connection URI (`bolt+s://<instance-id>.databases.cognodb.cloud`)
   and the generated password — **it's shown once**, save it immediately.

### 2. Backend

```bash
cd backend
npm install
```

Create `backend/.env`:

```
COGNODB_URI=bolt+s://<your-instance-id>.databases.cognodb.cloud
COGNODB_USER=cognodb
COGNODB_PASSWORD=<your-password>
PORT=4000
```

Seed the database with sample data:

```bash
npm run seed
```

Start the API:

```bash
npm run dev
```

Verify it's working:

```bash
curl http://localhost:4000/health
curl http://localhost:4000/api/developers
```

### 3. Frontend

```bash
cd frontend
npm install
```

Create `frontend/.env`:

```
VITE_API_URL=http://localhost:4000/api
```

Start the dev server:

```bash
npm run dev
```

Open the printed local URL (usually `http://localhost:5173`).

---

## API routes

| Method | Route                              | What it does |
|--------|--------------------------------------|---------------|
| GET    | `/health`                            | Basic health check |
| GET    | `/api/developers`                    | List all developers with their skills |
| GET    | `/api/developers/:id`                | Single developer: skills, projects, companies |
| GET    | `/api/developers/:id/network`        | **2-hop traversal** — other developers connected through shared skills, ranked by connection strength |
| GET    | `/api/skills`                        | List all skills |
| GET    | `/api/skills/:name/related`          | **Multi-hop** — skills that co-occur with a given skill across developers |

### The queries worth reading

**2-hop network** (`/api/developers/:id/network`):
```cypher
MATCH (me:Developer {id: $id})-[:HAS_SKILL]->(shared:Skill)<-[:HAS_SKILL]-(other:Developer)
WHERE other.id <> me.id
WITH other, collect(DISTINCT shared.name) AS sharedSkills, count(shared) AS strength
RETURN other.id AS id, other.name AS name, sharedSkills, strength
ORDER BY strength DESC
```
This is the query that's awkward in SQL — it needs a self-join through an
intermediate join table, deduplication of self-matches, and an aggregate count,
all of which Cypher expresses in a single readable pattern.

**Skill co-occurrence** (`/api/skills/:name/related`):
```cypher
MATCH (s:Skill {name: $name})<-[:HAS_SKILL]-(d:Developer)-[:HAS_SKILL]->(other:Skill)
WHERE other.name <> s.name
RETURN other.name AS skill, count(DISTINCT d) AS developerCount
ORDER BY developerCount DESC
LIMIT 10
```

---

## Error handling

- The backend returns `503` with a descriptive JSON error whenever CognoDB is
  unreachable, rather than crashing or hanging.
- The frontend's `useAsync` hook standardizes loading / empty / error states
  across every page, so no view silently shows blank data.

---

## Deployment

**Backend (Render):**
1. Push `backend/` to GitHub.
2. Create a new Web Service on [render.com](https://render.com), connect the repo.
3. Build command: `npm install && npm run build`
4. Start command: `npm start`
5. Add `COGNODB_URI`, `COGNODB_USER`, `COGNODB_PASSWORD` as environment
   variables in Render's dashboard (never commit these).

**Frontend (Vercel):**
1. Push `frontend/` to GitHub (or same repo, subfolder).
2. Import into [vercel.com](https://vercel.com), set root directory to `frontend`.
3. Add environment variable `VITE_API_URL` = your Render backend URL + `/api`.

**Live demo:** `<add your deployed frontend URL here>`
**Screen recording:** `<add your recording link here>`

---

## Design decisions (for interview follow-up)

- **`HAS_SKILL` is a relationship with a `level` property**, not a
  `Skill {level}` node, because proficiency is a fact about the *connection*
  between a developer and a skill — a relationship property models that
  directly, whereas a node would force one skill node per level per developer.
- **The network query filters `other.id <> me.id`** and uses
  `collect(DISTINCT ...)` to avoid self-matches and duplicate skill entries
  when a developer shares multiple skills with the same person.
- **CognoDB unreachable → `503`, not a crash.** The frontend surfaces this
  through the same `useAsync` error state used everywhere else, so a database
  outage degrades gracefully instead of breaking the UI.

---

## License

MIT (or update as required by the assignment).# DevGraph — Developer Skill & Collaboration Network

A graph-powered app that lets you explore developers, their skills, the projects
they've built, and how they're connected to other developers through shared
skills — including connections that would be genuinely painful to compute in SQL.

Built for the Wexa AI CognoDB assignment.

---

## What it does

- **Browse developers** — see each person's skills, projects, and companies.
- **Developer detail view** — skills color-coded by proficiency level, project
  history, and company info.
- **Network view (the graph part)** — for any developer, see who they're
  connected to through *shared skills* (a 2-hop traversal), ranked by how many
  skills they have in common.
- **Related skills** — "developers with X also know..." powered by a
  Skill → Developer → Skill traversal.

---

## Why a graph database?

The core question this app answers is:

> *"Find people connected through shared skills or projects within N hops,
> ranked by connection strength."*

In SQL, this needs a self-join per hop, or a recursive CTE that becomes
unreadable past 2 hops, and gets slower as the join count grows. In Cypher,
it's one readable pattern:

```cypher
(a)-[:HAS_SKILL]->(s)<-[:HAS_SKILL]-(b)-[:WORKED_ON]->(p)
```

Two other reasons graph fit better than relational here:

- **Relationships are first-class with their own properties.** `HAS_SKILL` carries
  a `level` (e.g. `"expert"`), which is a fact about the *connection*, not
  about either node — this doesn't map cleanly to a plain join table.
- **Traversal cost scales with relationships actually walked, not table size.**
  A 2-hop query stays cheap even as the developer/skill graph grows, unlike SQL
  joins, which get more expensive as you add more self-joins.

---

## Data model

```
(Developer)-[:HAS_SKILL {level}]->(Skill)
(Developer)-[:WORKED_ON]->(Project)-[:USES_SKILL]->(Skill)
(Project)-[:BUILT_AT]->(Company)
(Developer)-[:WORKED_AT]->(Company)
```

| Node        | Key properties     |
|-------------|---------------------|
| `Developer` | `id`, `name`        |
| `Skill`     | `name`               |
| `Project`   | `id`, `name`         |
| `Company`   | `id`, `name`         |

| Relationship  | Direction               | Properties |
|---------------|--------------------------|------------|
| `HAS_SKILL`   | Developer → Skill        | `level`    |
| `WORKED_ON`   | Developer → Project      | —          |
| `USES_SKILL`  | Project → Skill          | —          |
| `BUILT_AT`    | Project → Company        | —          |
| `WORKED_AT`   | Developer → Company      | —          |

---

## Tech stack

- **Backend:** Node.js, Express, TypeScript, `neo4j-driver`
- **Database:** CognoDB Cloud (Neo4j-compatible, accessed via Bolt protocol)
- **Frontend:** React, TypeScript, Vite, Tailwind CSS, MUI (Material UI)
- **Deployment:** Render (backend), Vercel (frontend)

---

## Project structure

```
devgraph/
  backend/
    src/
      db.ts             # CognoDB connection
      seed.ts           # seed script — creates sample data
      routes/
        developers.ts   # list, detail, 2-hop network query
        skills.ts        # related-skills query
      index.ts           # Express server entry
    .env                 # not committed — see setup below
    package.json
    tsconfig.json
  frontend/
    src/
      api.ts              # typed fetch wrapper
      theme.ts             # MUI dark theme
      hooks/
        useAsync.ts       # reusable loading/empty/error hook
      components/
        SkillChip.tsx     # skill chip, colored by level
      pages/
        DevelopersPage.tsx
        DeveloperDetailPage.tsx
      App.tsx
      main.tsx
```

---

## Setup instructions

### 1. CognoDB Cloud

1. Sign up at [console.cognodb.com](https://console.cognodb.com/signup).
2. Create a free `c0` instance in the nearest region.
3. Copy the connection URI (`bolt+s://<instance-id>.databases.cognodb.cloud`)
   and the generated password — **it's shown once**, save it immediately.

### 2. Backend

```bash
cd backend
npm install
```

Create `backend/.env`:

```
COGNODB_URI=bolt+s://<your-instance-id>.databases.cognodb.cloud
COGNODB_USER=cognodb
COGNODB_PASSWORD=<your-password>
PORT=4000
```

Seed the database with sample data:

```bash
npm run seed
```

Start the API:

```bash
npm run dev
```

Verify it's working:

```bash
curl http://localhost:4000/health
curl http://localhost:4000/api/developers
```

### 3. Frontend

```bash
cd frontend
npm install
```

Create `frontend/.env`:

```
VITE_API_URL=http://localhost:4000/api
```

Start the dev server:

```bash
npm run dev
```

Open the printed local URL (usually `http://localhost:5173`).

---

## API routes

| Method | Route                              | What it does |
|--------|--------------------------------------|---------------|
| GET    | `/health`                            | Basic health check |
| GET    | `/api/developers`                    | List all developers with their skills |
| GET    | `/api/developers/:id`                | Single developer: skills, projects, companies |
| GET    | `/api/developers/:id/network`        | **2-hop traversal** — other developers connected through shared skills, ranked by connection strength |
| GET    | `/api/skills`                        | List all skills |
| GET    | `/api/skills/:name/related`          | **Multi-hop** — skills that co-occur with a given skill across developers |

### The queries worth reading

**2-hop network** (`/api/developers/:id/network`):
```cypher
MATCH (me:Developer {id: $id})-[:HAS_SKILL]->(shared:Skill)<-[:HAS_SKILL]-(other:Developer)
WHERE other.id <> me.id
WITH other, collect(DISTINCT shared.name) AS sharedSkills, count(shared) AS strength
RETURN other.id AS id, other.name AS name, sharedSkills, strength
ORDER BY strength DESC
```
This is the query that's awkward in SQL — it needs a self-join through an
intermediate join table, deduplication of self-matches, and an aggregate count,
all of which Cypher expresses in a single readable pattern.

**Skill co-occurrence** (`/api/skills/:name/related`):
```cypher
MATCH (s:Skill {name: $name})<-[:HAS_SKILL]-(d:Developer)-[:HAS_SKILL]->(other:Skill)
WHERE other.name <> s.name
RETURN other.name AS skill, count(DISTINCT d) AS developerCount
ORDER BY developerCount DESC
LIMIT 10
```

---

## Error handling

- The backend returns `503` with a descriptive JSON error whenever CognoDB is
  unreachable, rather than crashing or hanging.
- The frontend's `useAsync` hook standardizes loading / empty / error states
  across every page, so no view silently shows blank data.

---

## Deployment

**Backend (Render):**
1. Push `backend/` to GitHub.
2. Create a new Web Service on [render.com](https://render.com), connect the repo.
3. Build command: `npm install && npm run build`
4. Start command: `npm start`
5. Add `COGNODB_URI`, `COGNODB_USER`, `COGNODB_PASSWORD` as environment
   variables in Render's dashboard (never commit these).

**Frontend (Vercel):**
1. Push `frontend/` to GitHub (or same repo, subfolder).
2. Import into [vercel.com](https://vercel.com), set root directory to `frontend`.
3. Add environment variable `VITE_API_URL` = your Render backend URL + `/api`.

**Live demo:** `<add your deployed frontend URL here>`
**Screen recording:** `<add your recording link here>`

---

## Design decisions (for interview follow-up)

- **`HAS_SKILL` is a relationship with a `level` property**, not a
  `Skill {level}` node, because proficiency is a fact about the *connection*
  between a developer and a skill — a relationship property models that
  directly, whereas a node would force one skill node per level per developer.
- **The network query filters `other.id <> me.id`** and uses
  `collect(DISTINCT ...)` to avoid self-matches and duplicate skill entries
  when a developer shares multiple skills with the same person.
- **CognoDB unreachable → `503`, not a crash.** The frontend surfaces this
  through the same `useAsync` error state used everywhere else, so a database
  outage degrades gracefully instead of breaking the UI.

---

## License

MIT (or update as required by the assignment).