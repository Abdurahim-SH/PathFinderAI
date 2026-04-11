# PathFinder

Scholarship management MVP: build an academic profile, browse opportunities, plan applications with per-scholarship tasks, and get essay feedback—all in one Next.js app.

## Features

- **Onboarding** — Login / sign-up UI (client-side validation only; no backend auth). Guest flow goes straight to the app.
- **Profile** — Multi-step profile (identity, academics, tests, goals). Saved in the browser via `localStorage`.
- **Discover** — Curated scholarships, programs, competitions, and fellowships from static demo data.
- **Planner** — Kanban-style tasks per scholarship, readiness scoring, and AI-style prep plans (demo logic on the client).
- **Essay Review** — Structured feedback scores and suggestions (demo / mock pipeline).

`/api/ai/*` routes exist as stubs; matching, plans, and essay review are driven by client-side demo behavior for the MVP.

## Tech stack

- [Next.js](https://nextjs.org) 16 (App Router), React 19, TypeScript
- [Tailwind CSS](https://tailwindcss.com) 4
- [Lucide React](https://lucide.dev) icons

## Getting started

Install dependencies and run the dev server:

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). The home route redirects to `/onboarding`; after login, sign-up, or “Continue as guest”, you land on `/profile`.

Other scripts:

```bash
npm run build   # production build
npm run start   # run production server
npm run lint    # ESLint
```

## Project layout

- `src/app/` — Routes (`/onboarding`, `/profile`, `/discover`, `/planner`, `/essay-review`) and API route handlers under `src/app/api/ai/`
- `src/components/` — Shared UI (`ui`, shell, overlays)
- `src/context/` — Global app state (profile, planner, toasts, demo AI actions)
- `src/lib/` — Types, demo data, utilities

## Deploy

You can deploy like any Next.js app (for example [Vercel](https://vercel.com)). Ensure `next build` passes before deploying.
