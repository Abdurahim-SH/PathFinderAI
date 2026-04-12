# PathFinder

PathFinder is an AI-powered scholarship assistant built with Next.js.
It helps students go from profile setup to scholarship discovery, planning, and essay improvement in one workflow.

## What this project does

PathFinder guides users through a practical application journey:

1. Create a profile in onboarding
2. Discover scholarships and related opportunities
3. Generate application prep tasks
4. Review and improve scholarship essays

## Core features

- `Onboarding`: Multi-step profile collection with local draft persistence.
- `Profile`: Student academic and goal details stored in client state/local storage.
- `Discover`: Opportunity matching UI with AI-assisted ranking.
- `Planner`: Scholarship-specific preparation plan generation.
- `Essay Review`: AI feedback with structured scoring and actionable improvements.
- `AI API routes`: Server routes under `src/app/api/ai/*` for match, plan, review, and test.

## Tech stack

- `Next.js 16` (App Router + Turbopack)
- `React 19`
- `TypeScript`
- `Tailwind CSS 4`
- `OpenAI Node SDK`
- `Lucide React`

## Quick start

### 1) Install dependencies

```bash
npm install
```

### 2) Configure environment variables

Create `.env.local` in the project root:

```bash
OPENAI_API_KEY=your_openai_api_key_here
```

### 3) Run locally

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## NPM scripts

```bash
npm run dev     # start development server
npm run build   # production build
npm run start   # run production server
npm run lint    # lint codebase
```

## Project structure

```text
src/
  app/
    (dashboard)/
      discover/
      essay-review/
      planner/
      profile/
    api/ai/
      match/route.ts
      plan/route.ts
      review/route.ts
      test/route.ts
    onboarding/
  components/
  context/
  lib/
```

## How AI flows work

- `POST /api/ai/match`: Produces ranked opportunities based on profile + available datasets.
- `POST /api/ai/plan`: Generates prioritized preparation tasks for a selected scholarship.
- `POST /api/ai/review`: Scores essay quality and returns strengths, improvements, and fixes.
- `GET /api/ai/test`: Basic connectivity check for OpenAI integration.

## Deployment notes

- PathFinder can be deployed on any Node-compatible Next.js host (for example Vercel, Coolify, Railway, Render).
- Always configure `OPENAI_API_KEY` in deployment environment variables.
- Run `npm run build` before deploy to catch type or runtime setup issues early.

## Troubleshooting

- **Build fails with missing OpenAI credentials**
  - Ensure `OPENAI_API_KEY` is set in the deploy environment (not only local `.env.local`).
- **AI routes return errors**
  - Verify the key is valid and has access to the requested models.
- **Unexpected UI state**
  - Clear `localStorage` keys used by onboarding/profile and retry.

## Roadmap ideas

- Authentication + user accounts
- Persistent database for profiles/tasks
- Saved essay versions and history
- Admin opportunity ingestion panel

---

If you are contributing, keep changes focused, run lint/build locally, and include clear PR notes for feature or API changes.
