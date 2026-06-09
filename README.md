# MirrorMind

MirrorMind is an AI-powered debate and self-reflection platform that turns opinions into visual argument maps. It helps users inspect claims, hidden assumptions, evidence gaps, possible reasoning weaknesses, and the strongest opposing view before they continue.

## Features

- Argument analysis with strict JSON validation
- Local email/password authentication with signed HTTP-only session cookies
- Per-user personal workspaces plus classroom and debate-club spaces
- Workspace member invitations for collaborative reasoning review
- Hidden assumption and evidence gap detection
- Possible fallacy suggestions framed as non-definitive
- Strongest counterargument generation
- Visual argument maps with React Flow and automatic layered graph positioning
- Empathy Lock steelman evaluation
- Final reasoning report with scores
- Professional client-side PDF export and text download
- Real citation lookup from scholarly metadata APIs
- Claim Genome classification for factual, causal, prediction, value, policy, belief, and emotional claims
- Evidence Triangulation using only retrieved citation metadata
- Reasoning Risk Audit with reliability level and next-step guidance
- Reasoning Replay reconstructed from structured analysis data
- Revision Lab with linked child sessions and score deltas
- Dual-language reasoning support for English, Urdu, Roman Urdu, and mixed input
- Teacher / Rubric Mode with bounded marks and teacher-style feedback
- Perspective Arena for testing multiple opponent lenses
- Session dashboard with reopen and delete actions
- Dashboard search and auto-tags
- Multi-provider AI routing with transparent offline fallback
- Live provider health checks
- Redis REST rate limiting for horizontal scale, with local memory fallback
- Offline Reasoning Engine for no-key demos

## Tech Stack

- Next.js App Router
- TypeScript
- Tailwind CSS
- shadcn/ui-style reusable components
- React Flow
- Framer Motion
- Lucide React
- Prisma
- SQLite
- Gemini, Groq, OpenRouter, Mistral, OpenAI, Ollama, or Offline Reasoning Engine
- Zod
- Vitest

## Setup

```bash
npm install
cp .env.example .env
npx prisma generate
npx prisma migrate dev
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Environment Variables

```bash
DATABASE_URL="file:./dev.db"
AUTH_SECRET="change-this-long-random-secret"
AI_PROVIDER="auto"
GEMINI_API_KEY=""
GEMINI_MODEL="gemini-2.0-flash"
GEMINI_FALLBACK_MODELS="gemini-2.0-flash-lite,gemini-2.0-flash-lite-001,gemini-flash-lite-latest"
GROQ_API_KEY=""
GROQ_MODEL="llama-3.1-8b-instant"
OPENROUTER_API_KEY=""
OPENROUTER_MODEL="openrouter/free"
MISTRAL_API_KEY=""
MISTRAL_MODEL="mistral-small-latest"
OPENAI_API_KEY=""
OPENAI_MODEL="gpt-4o-mini"
OLLAMA_BASE_URL=""
OLLAMA_MODEL="llama3.1"
ANALYZE_RATE_LIMIT="12"
STEELMAN_RATE_LIMIT="30"
PROVIDER_HEALTH_RATE_LIMIT="10"
REDIS_REST_URL=""
REDIS_REST_TOKEN=""
SOURCE_LOOKUP_RATE_LIMIT="8"
SOURCE_LOOKUP_TIMEOUT_MS="4500"
SOURCE_LOOKUP_MAX_SOURCES="9"
CITATION_LOOKUP_ENABLED="true"
NEXT_PUBLIC_ENABLE_CLAIM_GENOME="true"
NEXT_PUBLIC_ENABLE_EVIDENCE_TRIANGULATION="true"
NEXT_PUBLIC_ENABLE_REVISION_TIMELINE="true"
NEXT_PUBLIC_ENABLE_REASONING_REPLAY="true"
NEXT_PUBLIC_ENABLE_REASONING_RISK_AUDIT="true"
NEXT_PUBLIC_ENABLE_BILINGUAL_MODE="true"
NEXT_PUBLIC_ENABLE_RUBRIC_MODE="true"
```

## AI Provider Modes

Set `AI_PROVIDER` to `auto`, `gemini`, `groq`, `openrouter`, `mistral`, `openai`, `ollama`, or `offline`.

In `auto` mode, MirrorMind tries available providers in this order:

1. Gemini API
2. Groq API
3. OpenRouter
4. Mistral API
5. OpenAI
6. Ollama local model
7. Offline Reasoning Engine

If no API key or local model is configured, MirrorMind uses the Offline Reasoning Engine. This is not mock AI. It is a deterministic, rule-based fallback that extracts claims and reasons, detects possible evidence/fallacy/tone/bias patterns, generates topic-based counterarguments, scores reasoning, and evaluates Empathy Lock attempts. It is useful for reflection but may miss nuance and does not verify factual sources.

## Scripts

```bash
npm run dev
npm run build
npm run start
npm run lint
npm run test
npm run prisma:generate
npm run prisma:generate:postgres
npm run prisma:migrate
npm run prisma:migrate:postgres
npm run prisma:studio
```

## Production Database

Local development uses `prisma/schema.prisma` with SQLite so the app runs easily on a laptop.
For production, use `prisma/schema.postgres.prisma` and `.env.production.example` with a
Postgres `DATABASE_URL`.

```bash
cp .env.production.example .env.production
npm run prisma:generate:postgres
npm run prisma:migrate:postgres
```

The production schema keeps the same app contract while adding useful indexes for
session history, mode filters, unlock status, and user ownership.

## Rate Limits

MirrorMind includes a rate-limit abstraction for costly AI and provider-health
routes. If `REDIS_REST_URL` and `REDIS_REST_TOKEN` are configured, the limiter
uses Redis over REST so limits work across multiple app instances. Without Redis,
it falls back to in-memory buckets for local development:

- `ANALYZE_RATE_LIMIT`, default `12` per hour per IP
- `STEELMAN_RATE_LIMIT`, default `30` per hour per IP
- `PROVIDER_HEALTH_RATE_LIMIT`, default `10` per hour per IP

For hosted production, use a managed Redis REST provider or replace
`lib/rate-limit.ts` with your platform's edge limiter.

## Authentication And Collaboration

MirrorMind includes local account auth suitable for prototypes, classroom demos,
and single-product deployments:

- Register/login/logout routes under `app/api/auth/*`
- Passwords are hashed with PBKDF2 and never stored in plaintext
- Session cookies are signed and HTTP-only
- New accounts receive a personal workspace automatically
- Users can create classroom or debate-club workspaces
- Workspace members can save shared sessions and add session comments

Set a strong `AUTH_SECRET` before deployment. For large public deployments,
consider adding email verification, password reset, and OAuth.

## Flagship Modules

New analyses are saved as `analysisVersion: 2`. Older sessions without flagship
fields are hydrated through the analysis normalizer so they still render safely.
The normalizer clamps scores to `0-100`, fills missing arrays, adds deterministic
fallbacks, and keeps the UI usable when a provider response, citation lookup, or
translation pass is partial.

Evidence features are intentionally cautious: MirrorMind retrieves and classifies
relevant evidence, but it does not prove a claim. Citation metadata is shown only
when it came from real source providers.

Feature flags can hide major modules without deleting the code path:

- `NEXT_PUBLIC_ENABLE_CLAIM_GENOME`
- `NEXT_PUBLIC_ENABLE_EVIDENCE_TRIANGULATION`
- `NEXT_PUBLIC_ENABLE_REVISION_TIMELINE`
- `NEXT_PUBLIC_ENABLE_REASONING_REPLAY`
- `NEXT_PUBLIC_ENABLE_REASONING_RISK_AUDIT`
- `NEXT_PUBLIC_ENABLE_BILINGUAL_MODE`
- `NEXT_PUBLIC_ENABLE_RUBRIC_MODE`

## Important Files

- `app/api/analyze/route.ts` creates analysis sessions.
- `app/api/auth/*` manages register, login, and logout.
- `app/api/workspaces/*` manages personal, classroom, and debate-club spaces.
- `app/api/sessions/[id]/comments/route.ts` powers collaborative session notes.
- `app/api/sessions/[id]/steelman/route.ts` evaluates Empathy Lock attempts.
- `app/api/sessions/[id]/revision/route.ts` creates linked revision sessions.
- `lib/analysis/analysis-enricher.ts` hydrates and enriches v2 analysis data.
- `lib/citations/*` retrieves, normalizes, dedupes, and scores real citations.
- `lib/ai/analysis.ts` contains provider routing and fallback behavior.
- `lib/reasoning-engine/analyzer.ts` contains the Offline Reasoning Engine.
- `lib/validation/schemas.ts` defines strict API and AI response schemas.
- `components/session/SessionAnalysis.tsx` renders the analysis workflow.
- `components/session/FlagshipPanels.tsx` renders v2 analysis sections.
- `lib/utils/pdf.ts` builds the professional PDF report.
- `components/session/ArgumentMap.tsx` renders the React Flow map.
- `lib/utils/argument-map.ts` computes automatic graph layout.
- `prisma/schema.prisma` defines the local database schema.

## Disclaimer

MirrorMind is a reasoning aid, not professional advice. AI analysis can be incomplete or mistaken. For legal, medical, financial, or mental health matters, consult a qualified professional.

## Future Improvements

- Add email verification, password reset, and OAuth providers.
- Add assignment templates and teacher review queues for classroom workspaces.
- Add richer member permissions for coaches, teachers, students, and observers.
- Add real-time collaboration with live cursors or WebSocket updates.
