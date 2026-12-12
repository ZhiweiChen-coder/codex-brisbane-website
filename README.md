# Codex Community Brisbane

A web app for the independent Brisbane community. The hero features an interactive 3D miniature of the Brisbane River and skyline, and the Events section embeds the 2026 Brisbane River meetup journey directly into the page.

## Run locally

Use Node 22.13 or newer with the pnpm version in `package.json`.

```sh
pnpm install --frozen-lockfile
pnpm dev
```

- `pnpm dev` runs the landing page (`/`) and admin portal (`/admin`) with a local `/api/*` backend backed by `.local-data/` (default dev admin password: `codex-admin-dev`).
- `pnpm test` runs content, asset, anchor, and admin backend API tests.
- `pnpm build` writes the production bundle to `dist/`.
- `pnpm preview` serves the production build locally along with the local API bridge.
- `pnpm offline` generates a single-file `Brisbane-preview.html` for offline review without a server.

## Admin backend & session decks (`/admin`)

Organisers can sign in at `/admin` to add, edit, publish/unpublish, preview, and delete **session deck URLs** (HTML slide decks, Vercel deployments, GitHub repositories, Google Slides, etc.).

- Published decks automatically appear in the **Artefacts → Session decks** section on the main site.
- HTML deck links include an inline **Preview HTML** modal on both the main site and inside `/admin`, plus a direct **Open in new tab** button (GitHub repositories open directly in a new tab).

### Deploy on Vercel

1. Use the Vite preset (`pnpm build`, output directory `dist`).
2. Attach a **Vercel Blob** store to your Vercel project (sets `BLOB_READ_WRITE_TOKEN`).
3. Set the following Environment Variables in Vercel (see `.env.example`):
   - `ADMIN_PASSWORD` — organiser password for `/admin`
   - `SESSION_SECRET` (optional) — secret for signing HttpOnly admin session cookies
   - `BLOB_READ_WRITE_TOKEN` — provided automatically by Vercel Blob

## Update static content

Edit [src/community.js](src/community.js), then rebuild.

- Add confirmed upcoming events to `upcoming` with `title`, `date`, `place` and an external registration `url` in Brisbane time.
- Keep `meetups` in chronological order (the four views in [src/river.js](src/river.js) correspond to July, September, October and November 2026).
- Edit `artefacts`, `organisers`, `safetyContacts`, `links` and `photos` in place. Local WebP images live in [public/images](public/images).
- The Code of Conduct links to the official Codex Community Google Document, and Safety Contacts list the Primary and Alternative Safety Contact emails.

## ChatGPT Sites build

Run `pnpm build:sites` to build the existing frontend and a Sites Worker at `dist/server/index.js`. The Sites deployment provisions the `DB` D1 binding and applies the SQL migration in `drizzle/`. Set the Sites runtime secret `ADMIN_EMAIL` to the authorised organiser's ChatGPT account email before deployment. The server requires both a Sites-authenticated identity and a matching email for admin access. A missing secret denies all admin access. Public visitors can read published decks only.

The Sites database is separate from `.local-data/`; existing local records are not migrated automatically. Local development currently retains the existing local API and password until a verified migration is completed.
