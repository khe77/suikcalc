# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

- `npm run dev` — `concurrently` runs Vite (port 3000) + Electron pointing at it. Hot-reload for the renderer.
- `npm run build` — Vite → `dist/`. No `tsc` step in build (esbuild transpiles); use `npm run typecheck` separately.
- `npm test` — Vitest (jsdom env). 29 tests across `src/domain/{calc,format}`, `src/state/useScenario`, and `src/App.test.tsx`. The App smoke test requires a `ResizeObserver` no-op polyfill in `beforeAll` (Recharts `ResponsiveContainer` calls it on mount under jsdom).
- `npm run typecheck` — `tsc --noEmit`. Root tsconfig covers only `src/`.
- `npm run lint` — ESLint with `eslint-plugin-security`. 0-warning baseline enforced; run alongside `typecheck` before committing.
- `npm run licenses` — Regenerate `build/THIRD-PARTY-LICENSES.txt` from the current dep tree (license-checker, ~45 prod deps). Runs automatically inside `npm run package`; re-run manually after adding or removing a production dep.
- `npm run icon` — Rasterize `build/icon.svg` to `build/icon.png` (512px) and `build/icon.ico` (multi-size). Re-run after SVG changes; commit the resulting binaries.
- `npm run kill-dev` — Force-kill orphaned Electron/Vite processes after `npm run dev` (see Windows cleanup section below).
- `npm run package` — Runs `licenses` → `build` → electron-builder with `afterPack` flipping Electron Fuses on the binary. Produces NSIS installer + win-unpacked portable. Unsigned by default (Windows SmartScreen warning expected).

## Architecture

**`src/domain/` is a hard boundary — keep it pure.** `calc.ts` (`simulate`/`summary`) and `format.ts` (`formatKRW`) must have zero non-type imports: no React, no Electron, no DOM, no module from outside `src/domain/`. This is intentional architectural lock-in. It enables direct unit testing of all business logic (no React Testing Library), and would let the domain layer move to a CLI/worker/web build without changes. Do not add side effects, framework imports, or even relative imports outside `src/domain/` here.

**State lives in `src/state/useScenario.ts`** as a `useReducer` hook. The reducer clamps writes through `RANGES[field]` so no component validates inputs. Four actions: `setField`, `takeSnapshot`, `clearSnapshot`, `restoreSnapshot`. `RANGES` and `DEFAULT_PARAMS` are exported so the UI can consume slider bounds without duplication.

**`src/components/` consumes both domain and state, never the reverse.** Components are presentational. `App.tsx` calls `useScenario()` once and threads `live`/`snapshot` plus dispatch callbacks downward. The split layout is fixed at 38% inputs / 62% chart+results.

**Test surface is intentionally narrow.** Domain (`calc`, `format`) and reducer (`useScenario`) get full coverage. `src/App.test.tsx` is a single smoke test (4 card titles + snapshot button lifecycle) — it validates wiring without a full component test farm. Expand only when wiring complexity grows.

## Recharts 3.x gotchas

`Tooltip.formatter` types its `value` as `ValueType | undefined` and `Tooltip.labelFormatter` types `label` as `ReactNode`. Do NOT annotate lambda params as `(v: number)` — drop the annotation and coerce: `formatter={(v) => formatKRW(Number(v))}`. `XAxis`/`YAxis` `tickFormatter` still accepts `(v: number) => ...` — no migration there.

`ResponsiveContainer` measures via `getBoundingClientRect()` synchronously on mount, *before* React commits layout. To silence the `width(-1) height(-1)` warning you need BOTH (a) parent CSS `.chart { min-height: 320px; }` AND (b) `<ResponsiveContainer minHeight={320}>`. Either alone is insufficient in dev (StrictMode double-invokes). Production has no double-invoke, so warnings disappear there even with just one.

## Electron security commitments

These are load-bearing architectural decisions baked into either the runtime (`electron/main.cjs`), the build (`package.json` `build` block + `build/fuses.cjs`), or the renderer HTML (`index.html`). Do not relax them to work around a feature need — find an IPC-based path instead.

**Renderer hardening (`electron/main.cjs`):**
- `contextIsolation: true`, `nodeIntegration: false`, `sandbox: true` on every `BrowserWindow`.
- `setWindowOpenHandler` returns `{action: 'deny'}` — `window.open`/`target="_blank"`/middle-click all blocked. If you need to open an external URL, IPC to the main process and call `shell.openExternal()` there.
- `will-navigate` cancels any nav not matching the allowed-origin prefix (dev: `http://localhost:3000`, prod: `file://`). Adding an allowed origin requires editing the `ALLOWED_NAV_PREFIXES` array.
- `session.setPermissionRequestHandler` denies every Web API permission (camera, mic, notifications, geolocation, clipboard). The app currently needs none.

**CSP (`index.html`):** `default-src 'self'`; `connect-src 'self' ws://localhost:3000 http://localhost:3000` (the `ws:` is dev-only HMR — no effect in prod); `style-src 'self' 'unsafe-inline'` (React/Recharts inject inline styles); `object-src 'none'`; `base-uri 'self'`; `form-action 'none'`.

**Electron Fuses (`build/fuses.cjs`, hooked via `package.json` `build.afterPack`):** Flipped at package time on `suikcalc.exe`, permanently:
- `RunAsNode: false` — `ELECTRON_RUN_AS_NODE=1 suikcalc.exe …` won't give a Node shell. **This is intentional**; do not flip back.
- `EnableNodeOptionsEnvironmentVariable: false` — blocks `NODE_OPTIONS` injection from the user environment.
- `EnableNodeCliInspectArguments: false` — blocks `--inspect`/`--inspect-brk` debugger attach.
- `EnableCookieEncryption: true` — OS-bound encryption at rest (future-proof; app currently has no cookies).
- `EnableEmbeddedAsarIntegrityValidation` and `OnlyLoadAppFromAsar` are **NOT** flipped — they trigger boot failures on Windows in edge cases. Revisit when real code signing is set up.

## ESLint

Config is `eslint.config.js` (flat config, ESM). `eslint-plugin-security` is enabled, but two rules are off with rationale:

- `security/detect-object-injection` — fires on every `obj[var]` access, including TypeScript-constrained `RANGES[field]` where `field: keyof Params`. False-positive rate ~100% in TS code; disabled.
- `security/detect-non-literal-fs-filename` — fires on every `fs.readFileSync(path)` even when the path comes from a trusted source. Same class of TS false-positive; disabled.

Do not re-enable either without a concrete CVE rationale. All other security rules stay on. `npm run lint` must exit clean (0 warnings) before merging.

## build/ directory

`build/` is electron-builder's resource staging area, NOT application source. Contents:

- `icon.svg` (source), `icon.png` (512px, mac/Linux), `icon.ico` (multi-size, Windows) — consumed by electron-builder
- `generate-icon.cjs` — rasterizes the SVG to PNG/ICO via `npm run icon`
- `generate-licenses.cjs` — scans prod deps via license-checker, writes `THIRD-PARTY-LICENSES.txt`
- `THIRD-PARTY-NOTICES.txt` — hand-authored (FFmpeg LGPL §6 + Electron/Chromium/Node attribution); edit by hand
- `THIRD-PARTY-LICENSES.txt` — auto-generated; never hand-edit
- `fuses.cjs` — electron-builder `afterPack` hook that flips Electron Fuses on the packaged binary

The electron-builder config itself lives inside `package.json` (`"build"` block), not in a separate `electron-builder.config.js`. License files are shipped via `extraResources` (lands in `resources/` next to `app.asar` — user-discoverable in Explorer), NOT via the `files` glob (which would bundle into `app.asar` and hide them).

## Vite + Vitest config

`vite.config.ts` MUST import `defineConfig` from `'vitest/config'`, not `'vite'`. The `'vite'` export doesn't type the `test:` block. The mistake is silent under `npm run typecheck` (root tsconfig only covers `src/`) but surfaces with `tsc -b` or direct typechecking of the config file.

`src/vite-env.d.ts` with `/// <reference types="vite/client" />` is required for CSS side-effect imports (`import './App.css'`). Without it, TypeScript reports `TS2882`. Do not add `"vite/client"` to `tsconfig.json` `compilerOptions.types` as a substitute — that disables automatic `@types/*` resolution.

## Windows dev-server cleanup

`npm run dev` spawns a process tree via `concurrently` → Vite (Node) + Electron. SIGINT to the npm parent does NOT propagate cleanly on Windows; ~4 orphaned processes survive each cycle. The reliable cleanup:

The reliable cleanup is wrapped as a PowerShell script — just run:

```bash
npm run kill-dev
```

Implemented in `scripts/kill-dev.ps1`. It reaps every `electron.exe` then walks `Get-NetTCPConnection -LocalPort 3000` to kill whatever Node is still bound. Use it before re-launching `npm run dev` if a previous session was interrupted — `strictPort: true` makes Vite refuse to fall back to another port.

Manual equivalent (if PowerShell isn't available):

```bash
taskkill //F //IM electron.exe
netstat -ano | findstr :3000
taskkill //F //PID <pid>
```

## Docs

- `docs/superpowers/specs/2026-05-19-suikcalc-design.md` — 14-section design (authoritative for intent).
- `docs/superpowers/plans/2026-05-19-suikcalc-mvp.md` — 14-task implementation plan with verbatim code blocks (historical record; do not edit unless rebuilding).
