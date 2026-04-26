# Cellgenics Inventory & Sales

Single-page web app for the Cellgenics team to track inventory, storage
locations, and sales in one place. Phase 1 runs entirely in the browser
(localStorage); Phase 2 will swap the persistence layer for a real backend
without changing the UI.

## Run locally

```bash
npm install
npm run dev
```

Then open http://localhost:5173.

## Pages

- **Dashboard** — totals, low-stock alerts, recent sales, quick actions.
- **Inventory** — products, search, CSV import/export, per-location stock editor.
- **Locations** — manage places, view stock at each, transfer between locations.
- **Sales** — record sales (auto-decrements stock at the chosen location).
- **Reports** — stock value by location, top products, sales over time.
- **Integrations / API** — configure external endpoints and preview the JSON
  the future backend will expose (including a unified sales+inventory feed).

## Data

Seed data is loaded on first run and persisted to localStorage under
`cellgenics-inventory`. To reset: open DevTools → Application → Local Storage
and remove the key, or call `useStore.getState().resetToSeed()` from the
console.

## Phase 2 (later)

- Replace the Zustand `persist` middleware with API calls; the UI is unchanged.
- Backend: Node + Postgres (Prisma); the same Zod schemas validate server-side.
- Auth: Clerk or Auth.js, role-based.
