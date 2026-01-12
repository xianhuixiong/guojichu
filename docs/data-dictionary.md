# Data dictionary

This repository is a **demo** for an “Antitrust International Cooperation Database” module.
It intentionally stores **only metadata + short summaries** and links out to original full texts.

## Files

- `data/_meta.json` – dataset metadata
- `data/agreements.json` – bilateral MoUs / cooperation agreements / FTA competition chapters
- `data/laws.json` – major antitrust laws & regulations (by jurisdiction)
- `data/agencies.json` – competition authorities / enforcement bodies
- `data/organizations.json` – OECD/APEC/UNCTAD/ICN etc.
- `data/dynamics.json` – important policy dynamics, reports, updates
- `data/cases.json` – major cases (press releases / case pages)
- `data/topics.json` – topic tags used by UI

## Common fields (most records)

- `id` (string): unique identifier, URL-safe (used in routes)
- `title` / `titleZh` (string): bilingual titles for display
- `sourceUrl` (string): primary public source
- `attachments` (array): optional additional public links `{ label, url }`
- `tags` (array): tags for quick filtering/search
- `updatedAt` (YYYY-MM-DD): last edited time for the demo dataset

## Category-specific fields

### Agreements (`agreements.json`)
- `type`: `"Bilateral MOU" | "Bilateral Cooperation Agreement" | "FTA Competition Chapter" | "Bilateral Practical Guidance" | ...`
- `parties`: list of parties or institutions
- `signedDate`, `effectiveDate`, `status`
- `coveredTopics`, `summaryZh`, `keyProvisionsZh`

### Laws (`laws.json`)
- `jurisdiction`
- `citation`
- `enactedDate`
- `scopeZh`, `summaryZh`
- `keyTopics`
- `translationStatus`

### Agencies (`agencies.json`)
- `name`, `abbreviation`
- `jurisdiction`, `type`
- `website`
- `functionsZh`, `cooperationZh`

### Organizations (`organizations.json`)
- `name`, `abbreviation`, `type`
- `website`
- `mandateZh`, `cooperationZh`
- `keyDocuments`

### Dynamics (`dynamics.json`)
- `date`
- `type` (e.g., report / policy / update)
- `publisher`
- `jurisdictionOrOrg`
- `summaryZh`
- `related` (optional): `{ laws: [], cases: [], organizations: [] }`

### Cases (`cases.json`)
- `jurisdiction`, `authority`
- `caseNumber`
- `decisionDate`
- `conductType`, `industry`, `parties`
- `outcomeZh`, `remediesZh`, `significanceZh`
- `related` (optional)
