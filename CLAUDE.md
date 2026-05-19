# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

- `npm run dev` — `concurrently` runs Vite (port 5173) + Electron pointing at it. Hot-reload for the renderer.
- `npm run build` — Vite → `dist/`. No `tsc` step in build (esbuild transpiles); use `npm run typecheck` separately.
- `npm test` — Vitest (jsdom env). MVP suite is 20 tests across `src/domain/{calc,format}` and `src/state/useScenario`.
- `npm run typecheck` — `tsc --noEmit`. Root tsconfig covers only `src/`.
- `npm run package` — electron-builder (NSIS for Windows, dmg for macOS). Unsigned by default.

## Architecture

**`src/domain/` is a hard boundary — keep it pure.** `calc.ts` (`simulate`/`summary`) and `format.ts` (`formatKRW`) must have zero non-type imports: no React, no Electron, no DOM, no module from outside `src/domain/`. This is intentional architectural lock-in. It enables direct unit testing of all business logic (no React Testing Library), and would let the domain layer move to a CLI/worker/web build without changes. Do not add side effects, framework imports, or even relative imports outside `src/domain/` here.

**State lives in `src/state/useScenario.ts`** as a `useReducer` hook. The reducer clamps writes through `RANGES[field]` so no component validates inputs. Four actions: `setField`, `takeSnapshot`, `clearSnapshot`, `restoreSnapshot`. `RANGES` and `DEFAULT_PARAMS` are exported so the UI can consume slider bounds without duplication.

**`src/components/` consumes both domain and state, never the reverse.** Components are presentational. `App.tsx` calls `useScenario()` once and threads `live`/`snapshot` plus dispatch callbacks downward. The split layout is fixed at 38% inputs / 62% chart+results.

**No UI rendering tests.** Per the original design spec §12, only domain and reducer logic is tested. `@testing-library/react` is installed but unused — drop or adopt deliberately.

## Recharts 3.x gotchas

`Tooltip.formatter` types its `value` as `ValueType | undefined` and `Tooltip.labelFormatter` types `label` as `ReactNode`. Do NOT annotate lambda params as `(v: number)` — drop the annotation and coerce: `formatter={(v) => formatKRW(Number(v))}`. `XAxis`/`YAxis` `tickFormatter` still accepts `(v: number) => ...` — no migration there.

`ResponsiveContainer` measures via `getBoundingClientRect()` synchronously on mount, *before* React commits layout. To silence the `width(-1) height(-1)` warning you need BOTH (a) parent CSS `.chart { min-height: 320px; }` AND (b) `<ResponsiveContainer minHeight={320}>`. Either alone is insufficient in dev (StrictMode double-invokes). Production has no double-invoke, so warnings disappear there even with just one.

## Vite + Vitest config

`vite.config.ts` MUST import `defineConfig` from `'vitest/config'`, not `'vite'`. The `'vite'` export doesn't type the `test:` block. The mistake is silent under `npm run typecheck` (root tsconfig only covers `src/`) but surfaces with `tsc -b` or direct typechecking of the config file.

`src/vite-env.d.ts` with `/// <reference types="vite/client" />` is required for CSS side-effect imports (`import './App.css'`). Without it, TypeScript reports `TS2882`. Do not add `"vite/client"` to `tsconfig.json` `compilerOptions.types` as a substitute — that disables automatic `@types/*` resolution.

## Windows dev-server cleanup

`npm run dev` spawns a process tree via `concurrently` → Vite (Node) + Electron. SIGINT to the npm parent does NOT propagate cleanly on Windows; ~4 orphaned processes survive each cycle. The reliable cleanup:

```bash
taskkill //F //IM electron.exe
# Then find any Node still holding :5173
netstat -ano | findstr :5173
taskkill //F //PID <pid>
```

This matters because `strictPort: true` makes the next `npm run dev` fail if 5173 is still bound. Check with `netstat -ano | findstr :5173` before re-launching.

## Docs

- `docs/superpowers/specs/2026-05-19-suikcalc-design.md` — 14-section design (authoritative for intent).
- `docs/superpowers/plans/2026-05-19-suikcalc-mvp.md` — 14-task implementation plan with verbatim code blocks (historical record; do not edit unless rebuilding).
