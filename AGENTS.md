# AGENTS.md

## Cursor Cloud specific instructions

### `liars-odds/` — Liar's Bar Odds Assistant (Node/Vite/React)

A self-contained probability & strategy calculator for *Liar's Bar*. It is a
manual-input study/analysis tool: it only ever uses public information the user
types in, and by design does not connect to, read, or modify any game and
cannot reveal hidden cards/dice. Keep it that way — do not add game-process
hooking, memory/screen scraping, or hidden-information features.

All commands run from `liars-odds/` (it has its own `package.json`; the
repository root does not). Standard scripts are defined in
`liars-odds/package.json`:

- `npm run dev` — Vite dev server on port 5173 (`host: true`). Long-running;
  start it in a tmux-backed terminal, not the update script.
- `npm test` — Vitest unit tests for the probability engine (`src/engine/`).
- `npm run lint` — ESLint (flat config).
- `npm run build` — `tsc -b` type-check + Vite production build.

Notes:
- The pure probability engine lives in `src/engine/` and is where correctness
  matters most; the `src/components/` UI is a thin layer over it. Prefer adding
  unit tests in `src/engine/*.test.ts` when changing the math.
- The pre-existing files at the repository root are unrelated pre-built static
  artifacts and are not part of this project's build.
