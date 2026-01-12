# Antitrust International Cooperation Database (Demo)

A **deploy-ready**, **static** (no-backend) demo for presenting an “Antitrust International Cooperation Database” module.

- Government-portal style UI (header + left navigation)
- Multi-module information architecture:
  - Cooperation instruments (MoUs / FTAs competition chapters / guidance)
  - Laws & regulations
  - Agencies
  - International organizations
  - Policy dynamics & reports
  - Major cases
  - Global search
  - Law comparison (2–3 items)
- Built-in CSV export (client-side)
- Data stored as local JSON under `data/` (public metadata + short summaries + source links)

> Note: This repo stores **metadata and short summaries only**. Full texts remain at their original sources.

## Quick start (local)

### Option A: Node static server (no dependencies)

```bash
node scripts/local-server.mjs
# then open http://localhost:4173
```

### Option B: Python

```bash
python3 -m http.server 4173
# open http://localhost:4173
```

## Validate demo dataset (no dependencies)

```bash
node scripts/validate-data.mjs
```

## Deploy to Vercel

1. Push this repository to GitHub
2. In Vercel: **New Project → Import Git Repository**
3. Framework preset: **Other**
4. Build command: **(leave empty)**
5. Output directory: **(leave empty)**  
   Vercel will serve static files and apply SPA rewrites via `vercel.json`.

## Data & docs

- `docs/data-dictionary.md` – data field definitions
- `docs/data-sources.md` – public source list for demo records
- `docs/governance-style-guide.md` – UI style guide / info architecture

## License

MIT
