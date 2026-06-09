# AGENTS.md

## Project

This repository contains MirrorMind, an AI-powered argument reflection and debate-mapping platform.

## Working Rules

- Use TypeScript everywhere.
- Prefer clean, readable code over clever code.
- Keep components small and reusable.
- Use Zod for API validation.
- Use Prisma for database access.
- Use the Offline Reasoning Engine when no configured model provider is available.
- Never expose OPENAI_API_KEY to the client.
- Run lint and tests before finalizing changes.
- Update README when setup or behavior changes.

## UI Rules

- Dark-mode-first design.
- No emojis.
- Premium, minimal, intellectual interface.
- Use shadcn/ui where suitable.
- Keep all text clear and professional.

## AI Rules

- AI responses must be parsed as strict JSON.
- Validate AI responses before saving.
- Fallacy detection must be framed as possible, not certain.
- Political topics must be handled neutrally.
- Relationship topics must avoid diagnosis or manipulation.
- Do not present the Offline Reasoning Engine as equivalent to an LLM.
