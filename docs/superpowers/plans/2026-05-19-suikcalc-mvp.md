# suikcalc MVP Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a Windows/macOS desktop app where a user adjusts 4 sliders (initial principal, monthly contribution, annual return %, years) and sees the projected balance, contribution/interest breakdown, and growth chart update in real time, with the ability to freeze one snapshot scenario for overlay comparison.

**Architecture:** Electron shell hosts a Vite + React + TypeScript renderer. All calculation lives in a pure `domain/calc.ts` module (zero React/DOM/Electron knowledge). A single `useScenario` reducer hook owns the state; components are dumb consumers. No external network, no persistence between sessions.

**Tech Stack:** Electron, Vite, React 18, TypeScript (strict), Recharts, Vitest. `concurrently` + `wait-on` for the dev launcher. `electron-builder` for packaging.

**Spec:** `docs/superpowers/specs/2026-05-19-suikcalc-design.md`

---

## File Structure

```
suikcalc/
├── electron/
│   ├── main.cjs              # BrowserWindow + lifecycle
│   └── preload.cjs           # empty placeholder
├── src/
│   ├── main.tsx              # React entry
│   ├── App.tsx               # Split layout, wires useScenario
│   ├── App.css               # Global + layout styles
│   ├── components/
│   │   ├── Inputs.tsx        # 4 sliders panel
│   │   ├── Slider.tsx        # Reusable labeled slider+number
│   │   ├── SnapshotBar.tsx   # 3 buttons (save/clear/restore)
│   │   ├── Results.tsx       # 3 result cards with Δ
│   │   └── GrowthChart.tsx   # Recharts LineChart, 2 series
│   ├── domain/
│   │   ├── calc.ts           # simulate(), summary() — pure
│   │   ├── calc.test.ts
│   │   ├── format.ts         # 만/억 formatter — pure
│   │   └── format.test.ts
│   └── state/
│       ├── useScenario.ts    # useReducer hook
│       └── useScenario.test.ts
├── index.html                # Vite entry
├── vite.config.ts
├── tsconfig.json
├── tsconfig.node.json
├── package.json
└── .gitignore                # already present
```

Tests sit next to source. The `domain/` boundary is the lock-in for testability — it must never import React, Electron, or DOM globals.

---

## Task 1: Project scaffold — package.json, dependencies, tsconfig

**Files:**
- Create: `package.json`
- Create: `tsconfig.json`
- Create: `tsconfig.node.json`

- [ ] **Step 1: Initialize package.json**

Run in `C:\Users\sds\Documents\suikcalc`:

```bash
npm init -y
```

- [ ] **Step 2: Install runtime dependencies**

```bash
npm install react react-dom recharts
```

- [ ] **Step 3: Install dev dependencies**

```bash
npm install -D typescript @types/react @types/react-dom @types/node \
  vite @vitejs/plugin-react \
  electron electron-builder \
  concurrently wait-on cross-env \
  vitest jsdom @testing-library/react
```

Note: `@testing-library/react` and `jsdom` are present only for the reducer test (rendering tests are out of MVP scope per spec §12, but the test runner needs `jsdom` for React types to resolve cleanly).

- [ ] **Step 4: Overwrite package.json with full config**

Replace the generated `package.json` with:

```json
{
  "name": "suikcalc",
  "private": true,
  "version": "0.0.1",
  "type": "module",
  "main": "electron/main.cjs",
  "scripts": {
    "dev:vite": "vite",
    "dev:electron": "wait-on http://localhost:5173 && cross-env NODE_ENV=development electron .",
    "dev": "concurrently -k -n vite,electron -c blue,green \"npm:dev:vite\" \"npm:dev:electron\"",
    "typecheck": "tsc --noEmit",
    "build": "vite build",
    "test": "vitest run",
    "test:watch": "vitest",
    "package": "npm run build && electron-builder"
  },
  "build": {
    "appId": "com.suikcalc.app",
    "productName": "suikcalc",
    "files": ["dist/**/*", "electron/**/*"],
    "win": { "target": "nsis" },
    "mac": { "target": "dmg" }
  }
}
```

- [ ] **Step 5: Create `tsconfig.json`**

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "useDefineForClassFields": true,
    "lib": ["ES2022", "DOM", "DOM.Iterable"],
    "module": "ESNext",
    "skipLibCheck": true,
    "moduleResolution": "bundler",
    "allowImportingTsExtensions": false,
    "resolveJsonModule": true,
    "isolatedModules": true,
    "noEmit": true,
    "jsx": "react-jsx",
    "strict": true,
    "noUnusedLocals": true,
    "noUnusedParameters": true,
    "noFallthroughCasesInSwitch": true,
    "types": ["vitest/globals"]
  },
  "include": ["src"],
  "references": [{ "path": "./tsconfig.node.json" }]
}
```

- [ ] **Step 6: Create `tsconfig.node.json`**

```json
{
  "compilerOptions": {
    "composite": true,
    "skipLibCheck": true,
    "module": "ESNext",
    "moduleResolution": "bundler",
    "allowSyntheticDefaultImports": true,
    "strict": true
  },
  "include": ["vite.config.ts"]
}
```

- [ ] **Step 7: Commit**

```bash
git add package.json package-lock.json tsconfig.json tsconfig.node.json
git commit -m "chore: scaffold package.json and TypeScript config"
```

---

## Task 2: Vite + index.html + React entry

**Files:**
- Create: `vite.config.ts`
- Create: `index.html`
- Create: `src/main.tsx`
- Create: `src/App.tsx` (placeholder)
- Create: `src/App.css` (placeholder)

- [ ] **Step 1: Create `vite.config.ts`**

```ts
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  base: './', // important: Electron loads via file://
  server: { port: 5173, strictPort: true },
  build: { outDir: 'dist', emptyOutDir: true },
  test: {
    environment: 'jsdom',
    globals: true,
  },
});
```

- [ ] **Step 2: Create `index.html`**

```html
<!doctype html>
<html lang="ko">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>suikcalc — 투자 수익률 시뮬레이터</title>
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.tsx"></script>
  </body>
</html>
```

- [ ] **Step 3: Create `src/main.tsx`**

```tsx
import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import './App.css';

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
```

- [ ] **Step 4: Create placeholder `src/App.tsx`**

```tsx
export default function App() {
  return <div style={{ padding: 24 }}>suikcalc — 빌드 OK</div>;
}
```

- [ ] **Step 5: Create empty `src/App.css`**

```css
* { box-sizing: border-box; }
html, body, #root { margin: 0; height: 100vh; font-family: system-ui, -apple-system, "Segoe UI", "Apple SD Gothic Neo", "Malgun Gothic", sans-serif; }
```

- [ ] **Step 6: Verify Vite renderer alone**

```bash
npm run dev:vite
```

Open http://localhost:5173 in a browser. Expected: "suikcalc — 빌드 OK". Press Ctrl+C.

- [ ] **Step 7: Commit**

```bash
git add vite.config.ts index.html src/
git commit -m "feat: vite + react entry with placeholder App"
```

---

## Task 3: Electron main process

**Files:**
- Create: `electron/main.cjs`
- Create: `electron/preload.cjs`

- [ ] **Step 1: Create `electron/main.cjs`**

```js
const { app, BrowserWindow } = require('electron');
const path = require('node:path');

const isDev = process.env.NODE_ENV === 'development';

function createWindow() {
  const win = new BrowserWindow({
    width: 1280,
    height: 800,
    minWidth: 960,
    minHeight: 640,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  if (isDev) {
    win.loadURL('http://localhost:5173');
    win.webContents.openDevTools({ mode: 'detach' });
  } else {
    win.loadFile(path.join(__dirname, '..', 'dist', 'index.html'));
  }
}

app.whenReady().then(() => {
  createWindow();
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
```

- [ ] **Step 2: Create `electron/preload.cjs`**

```js
// Reserved for future IPC bridge. Intentionally empty.
```

- [ ] **Step 3: Verify dev launcher opens an Electron window**

```bash
npm run dev
```

Expected: An Electron window opens within ~5s showing "suikcalc — 빌드 OK" and DevTools (detached). Close the window or Ctrl+C to stop.

- [ ] **Step 4: Commit**

```bash
git add electron/
git commit -m "feat: electron main process with dev/prod loading"
```

---

## Task 4: `domain/calc.ts` — types and `simulate()` (TDD)

**Files:**
- Create: `src/domain/calc.test.ts`
- Create: `src/domain/calc.ts`

- [ ] **Step 1: Write the failing test**

Create `src/domain/calc.test.ts`:

```ts
import { describe, test, expect } from 'vitest';
import { simulate, type Params } from './calc';

const base: Params = { principal: 1_000_000, monthly: 0, annualRate: 0, years: 1 };

describe('simulate', () => {
  test('returns months 0..N (N+1 points)', () => {
    const out = simulate({ ...base, years: 2 });
    expect(out).toHaveLength(25);
    expect(out[0].month).toBe(0);
    expect(out.at(-1)!.month).toBe(24);
  });

  test('zero rate, zero monthly — value stays at principal', () => {
    const out = simulate({ ...base, years: 5 });
    expect(out.at(-1)!.value).toBe(1_000_000);
    expect(out.at(-1)!.contributed).toBe(1_000_000);
  });

  test('zero monthly — matches lump-sum compound formula', () => {
    const out = simulate({ principal: 1_000_000, monthly: 0, annualRate: 10, years: 10 });
    expect(out.at(-1)!.value).toBeCloseTo(1_000_000 * Math.pow(1.1, 10), -2);
  });

  test('zero principal — matches monthly annuity FV formula', () => {
    // FV of annuity (end-of-period contributions):
    // PMT * (((1+i)^n - 1) / i), where i = (1+r)^(1/12) - 1, n = years*12
    const r = 0.06, years = 5, pmt = 100_000;
    const i = Math.pow(1 + r, 1 / 12) - 1;
    const n = years * 12;
    const expected = pmt * ((Math.pow(1 + i, n) - 1) / i);
    const out = simulate({ principal: 0, monthly: pmt, annualRate: r * 100, years });
    expect(out.at(-1)!.value).toBeCloseTo(expected, -2);
  });

  test('negative rate produces decreasing value with zero monthly', () => {
    const out = simulate({ principal: 1_000_000, monthly: 0, annualRate: -5, years: 3 });
    expect(out.at(-1)!.value).toBeLessThan(1_000_000);
  });

  test('contributed equals principal + monthly * months', () => {
    const out = simulate({ principal: 500_000, monthly: 50_000, annualRate: 7, years: 2 });
    expect(out.at(-1)!.contributed).toBe(500_000 + 50_000 * 24);
  });
});
```

- [ ] **Step 2: Run tests — verify they fail**

```bash
npm test
```

Expected: All `simulate` tests fail with module/export not found.

- [ ] **Step 3: Implement `src/domain/calc.ts`**

```ts
export type Params = {
  principal: number;
  monthly: number;
  annualRate: number; // percent, e.g. 7
  years: number;
};

export type Point = {
  month: number;
  value: number;
  contributed: number;
};

export function simulate(p: Params): Point[] {
  const monthlyRate = Math.pow(1 + p.annualRate / 100, 1 / 12) - 1;
  const totalMonths = p.years * 12;
  let value = p.principal;
  let contributed = p.principal;
  const out: Point[] = [{ month: 0, value, contributed }];
  for (let m = 1; m <= totalMonths; m++) {
    value = value * (1 + monthlyRate) + p.monthly;
    contributed += p.monthly;
    out.push({ month: m, value, contributed });
  }
  return out;
}
```

- [ ] **Step 4: Run tests — verify they pass**

```bash
npm test
```

Expected: All `simulate` tests PASS.

- [ ] **Step 5: Commit**

```bash
git add src/domain/calc.ts src/domain/calc.test.ts
git commit -m "feat(calc): simulate() with monthly compounding"
```

---

## Task 5: `domain/calc.ts` — `summary()` (TDD)

**Files:**
- Modify: `src/domain/calc.test.ts`
- Modify: `src/domain/calc.ts`

- [ ] **Step 1: Append failing tests to `calc.test.ts`**

First, update the existing `./calc` import line at the top of the file to include `summary`:

```ts
import { simulate, summary, type Params } from './calc';
```

Then append at the end of the file:

```ts
describe('summary', () => {
  test('returns finalValue + totals consistent with simulate', () => {
    const p: Params = { principal: 1_000_000, monthly: 50_000, annualRate: 7, years: 10 };
    const s = summary(p);
    const series = simulate(p);
    expect(s.finalValue).toBeCloseTo(series.at(-1)!.value, 6);
    expect(s.totalContributed).toBe(series.at(-1)!.contributed);
  });

  test('invariant: finalValue = totalContributed + totalInterest', () => {
    const p: Params = { principal: 5_000_000, monthly: 100_000, annualRate: 6, years: 20 };
    const s = summary(p);
    expect(s.finalValue).toBeCloseTo(s.totalContributed + s.totalInterest, 6);
  });
});
```

- [ ] **Step 2: Run tests — verify `summary` tests fail**

```bash
npm test
```

Expected: `summary` tests fail with "summary is not exported".

- [ ] **Step 3: Append `summary()` to `calc.ts`**

Append at end of `src/domain/calc.ts`:

```ts
export type Totals = {
  finalValue: number;
  totalContributed: number;
  totalInterest: number;
};

export function summary(p: Params): Totals {
  const series = simulate(p);
  const last = series[series.length - 1];
  return {
    finalValue: last.value,
    totalContributed: last.contributed,
    totalInterest: last.value - last.contributed,
  };
}
```

- [ ] **Step 4: Run tests — verify all pass**

```bash
npm test
```

Expected: 8 tests pass (6 simulate + 2 summary).

- [ ] **Step 5: Commit**

```bash
git add src/domain/calc.ts src/domain/calc.test.ts
git commit -m "feat(calc): summary() with totals invariant"
```

---

## Task 6: `domain/format.ts` — Korean 만/억 formatter (TDD)

**Files:**
- Create: `src/domain/format.test.ts`
- Create: `src/domain/format.ts`

- [ ] **Step 1: Write the failing test**

Create `src/domain/format.test.ts`:

```ts
import { describe, test, expect } from 'vitest';
import { formatKRW } from './format';

describe('formatKRW', () => {
  test('under 1만 — comma-separated digits', () => {
    expect(formatKRW(0)).toBe('0');
    expect(formatKRW(8_500)).toBe('8,500');
    expect(formatKRW(9_999)).toBe('9,999');
  });

  test('between 1만 and 1억 — X,XXX만 (truncates sub-만)', () => {
    expect(formatKRW(10_000)).toBe('1만');
    expect(formatKRW(12_340_000)).toBe('1,234만');
    expect(formatKRW(99_999_999)).toBe('9,999만');
  });

  test('1억 and above — X.XX억 (two decimals)', () => {
    expect(formatKRW(100_000_000)).toBe('1.00억');
    expect(formatKRW(123_400_000)).toBe('1.23억');
    expect(formatKRW(1_000_000_000)).toBe('10.00억');
  });

  test('preserves negative sign', () => {
    expect(formatKRW(-12_340_000)).toBe('-1,234만');
    expect(formatKRW(-500)).toBe('-500');
    expect(formatKRW(-150_000_000)).toBe('-1.50억');
  });

  test('rounds toward zero for sub-만 in 만 bucket', () => {
    expect(formatKRW(12_349_999)).toBe('1,234만');
  });
});
```

- [ ] **Step 2: Run tests — verify they fail**

```bash
npm test
```

Expected: All `formatKRW` tests fail with module/export not found.

- [ ] **Step 3: Implement `src/domain/format.ts`**

```ts
const MAN = 10_000;
const EOK = 100_000_000;

export function formatKRW(value: number): string {
  const sign = value < 0 ? '-' : '';
  const abs = Math.abs(value);

  if (abs < MAN) {
    return sign + Math.floor(abs).toLocaleString('en-US');
  }
  if (abs < EOK) {
    const man = Math.floor(abs / MAN);
    return sign + man.toLocaleString('en-US') + '만';
  }
  const eok = abs / EOK;
  return sign + eok.toFixed(2) + '억';
}
```

- [ ] **Step 4: Run tests — verify they pass**

```bash
npm test
```

Expected: All tests (calc + format) pass.

- [ ] **Step 5: Commit**

```bash
git add src/domain/format.ts src/domain/format.test.ts
git commit -m "feat(format): Korean 만/억 currency formatter"
```

---

## Task 7: `state/useScenario.ts` — reducer (TDD on the reducer)

**Files:**
- Create: `src/state/useScenario.test.ts`
- Create: `src/state/useScenario.ts`

The reducer is a pure function — tested directly. The hook wrapper is trivial.

- [ ] **Step 1: Write the failing test**

Create `src/state/useScenario.test.ts`:

```ts
import { describe, test, expect } from 'vitest';
import { reducer, initialScenario, DEFAULT_PARAMS } from './useScenario';

describe('reducer', () => {
  test('initialScenario uses DEFAULT_PARAMS, no snapshot', () => {
    expect(initialScenario.live).toEqual(DEFAULT_PARAMS);
    expect(initialScenario.snapshot).toBeNull();
  });

  test('setField updates the named field only', () => {
    const next = reducer(initialScenario, { type: 'setField', field: 'monthly', value: 1_000_000 });
    expect(next.live.monthly).toBe(1_000_000);
    expect(next.live.principal).toBe(DEFAULT_PARAMS.principal);
    expect(next.snapshot).toBeNull();
  });

  test('takeSnapshot copies current live to snapshot', () => {
    const modified = reducer(initialScenario, { type: 'setField', field: 'years', value: 20 });
    const snapped = reducer(modified, { type: 'takeSnapshot' });
    expect(snapped.snapshot).toEqual(modified.live);
    expect(snapped.snapshot).not.toBe(modified.live); // separate object
  });

  test('clearSnapshot returns null snapshot', () => {
    const snapped = reducer(initialScenario, { type: 'takeSnapshot' });
    const cleared = reducer(snapped, { type: 'clearSnapshot' });
    expect(cleared.snapshot).toBeNull();
  });

  test('restoreSnapshot copies snapshot back to live', () => {
    const snapped = reducer(initialScenario, { type: 'takeSnapshot' });
    const modified = reducer(snapped, { type: 'setField', field: 'annualRate', value: 15 });
    const restored = reducer(modified, { type: 'restoreSnapshot' });
    expect(restored.live).toEqual(snapped.snapshot);
    expect(restored.snapshot).toEqual(snapped.snapshot);
  });

  test('restoreSnapshot is no-op when snapshot is null', () => {
    const next = reducer(initialScenario, { type: 'restoreSnapshot' });
    expect(next).toEqual(initialScenario);
  });

  test('setField clamps to slider min/max', () => {
    // years: min 1, max 50
    const tooHigh = reducer(initialScenario, { type: 'setField', field: 'years', value: 999 });
    expect(tooHigh.live.years).toBe(50);
    const tooLow = reducer(initialScenario, { type: 'setField', field: 'years', value: 0 });
    expect(tooLow.live.years).toBe(1);
  });
});
```

- [ ] **Step 2: Run tests — verify they fail**

```bash
npm test
```

Expected: All `reducer` tests fail with module/export not found.

- [ ] **Step 3: Implement `src/state/useScenario.ts`**

```ts
import { useReducer } from 'react';
import type { Params } from '../domain/calc';

export type Scenario = {
  live: Params;
  snapshot: Params | null;
};

export type Action =
  | { type: 'setField'; field: keyof Params; value: number }
  | { type: 'takeSnapshot' }
  | { type: 'clearSnapshot' }
  | { type: 'restoreSnapshot' };

export const DEFAULT_PARAMS: Params = {
  principal: 10_000_000,
  monthly: 500_000,
  annualRate: 7,
  years: 10,
};

export const RANGES: Record<keyof Params, { min: number; max: number; step: number }> = {
  principal:  { min: 0,    max: 500_000_000, step: 100_000 },
  monthly:    { min: 0,    max: 10_000_000,  step: 10_000  },
  annualRate: { min: -20,  max: 30,          step: 0.1     },
  years:      { min: 1,    max: 50,          step: 1       },
};

function clamp(field: keyof Params, value: number): number {
  const { min, max } = RANGES[field];
  if (Number.isNaN(value)) return min;
  return Math.min(max, Math.max(min, value));
}

export const initialScenario: Scenario = {
  live: { ...DEFAULT_PARAMS },
  snapshot: null,
};

export function reducer(state: Scenario, action: Action): Scenario {
  switch (action.type) {
    case 'setField':
      return {
        ...state,
        live: { ...state.live, [action.field]: clamp(action.field, action.value) },
      };
    case 'takeSnapshot':
      return { ...state, snapshot: { ...state.live } };
    case 'clearSnapshot':
      return { ...state, snapshot: null };
    case 'restoreSnapshot':
      if (!state.snapshot) return state;
      return { ...state, live: { ...state.snapshot } };
  }
}

export function useScenario() {
  return useReducer(reducer, initialScenario);
}
```

- [ ] **Step 4: Run tests — verify they pass**

```bash
npm test
```

Expected: All tests (calc + format + reducer) pass.

- [ ] **Step 5: Commit**

```bash
git add src/state/useScenario.ts src/state/useScenario.test.ts
git commit -m "feat(state): useScenario reducer with clamp and snapshot ops"
```

---

## Task 8: `Slider` component

**Files:**
- Create: `src/components/Slider.tsx`

No tests — visual component, verified during App integration.

- [ ] **Step 1: Implement `src/components/Slider.tsx`**

```tsx
import { useState, useEffect } from 'react';

type Props = {
  label: string;
  unit: string;          // '원' | '%' | '년'
  min: number;
  max: number;
  step: number;
  value: number;
  format?: (v: number) => string;
  onChange: (v: number) => void;
};

export default function Slider({ label, unit, min, max, step, value, format, onChange }: Props) {
  // Local string state so user can type freely; commits on blur.
  const [text, setText] = useState(String(value));
  useEffect(() => { setText(String(value)); }, [value]);

  const display = format ? format(value) : value.toLocaleString('en-US');

  function commitText() {
    const parsed = Number(text);
    onChange(Number.isFinite(parsed) ? parsed : min);
  }

  return (
    <div className="slider">
      <div className="slider-row">
        <label className="slider-label">{label}</label>
        <div className="slider-readout">
          <span className="slider-display">{display}</span>
          <span className="slider-unit">{unit}</span>
        </div>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="slider-range"
      />
      <input
        type="number"
        min={min}
        max={max}
        step={step}
        value={text}
        onChange={(e) => setText(e.target.value)}
        onBlur={commitText}
        onKeyDown={(e) => { if (e.key === 'Enter') (e.target as HTMLInputElement).blur(); }}
        className="slider-number"
      />
    </div>
  );
}
```

- [ ] **Step 2: Commit**

```bash
git add src/components/Slider.tsx
git commit -m "feat(ui): Slider component with range + number sync"
```

---

## Task 9: `Inputs` component

**Files:**
- Create: `src/components/Inputs.tsx`

- [ ] **Step 1: Implement `src/components/Inputs.tsx`**

```tsx
import Slider from './Slider';
import type { Params } from '../domain/calc';
import { RANGES } from '../state/useScenario';
import { formatKRW } from '../domain/format';

type Props = {
  live: Params;
  onChange: (field: keyof Params, value: number) => void;
};

export default function Inputs({ live, onChange }: Props) {
  return (
    <div className="inputs">
      <Slider
        label="초기 투자금"
        unit="원"
        {...RANGES.principal}
        value={live.principal}
        format={formatKRW}
        onChange={(v) => onChange('principal', v)}
      />
      <Slider
        label="월 적립액"
        unit="원"
        {...RANGES.monthly}
        value={live.monthly}
        format={formatKRW}
        onChange={(v) => onChange('monthly', v)}
      />
      <Slider
        label="연 수익률"
        unit="%"
        {...RANGES.annualRate}
        value={live.annualRate}
        format={(v) => v.toFixed(1)}
        onChange={(v) => onChange('annualRate', v)}
      />
      <Slider
        label="기간"
        unit="년"
        {...RANGES.years}
        value={live.years}
        onChange={(v) => onChange('years', v)}
      />
    </div>
  );
}
```

- [ ] **Step 2: Commit**

```bash
git add src/components/Inputs.tsx
git commit -m "feat(ui): Inputs panel with 4 sliders"
```

---

## Task 10: `SnapshotBar` component

**Files:**
- Create: `src/components/SnapshotBar.tsx`

- [ ] **Step 1: Implement `src/components/SnapshotBar.tsx`**

```tsx
type Props = {
  hasSnapshot: boolean;
  onTake: () => void;
  onClear: () => void;
  onRestore: () => void;
};

export default function SnapshotBar({ hasSnapshot, onTake, onClear, onRestore }: Props) {
  return (
    <div className="snapshot-bar">
      <button type="button" onClick={onTake}>
        {hasSnapshot ? '스냅샷 갱신' : '스냅샷 저장'}
      </button>
      <button type="button" onClick={onRestore} disabled={!hasSnapshot}>
        스냅샷으로 복원
      </button>
      <button type="button" onClick={onClear} disabled={!hasSnapshot}>
        스냅샷 해제
      </button>
    </div>
  );
}
```

- [ ] **Step 2: Commit**

```bash
git add src/components/SnapshotBar.tsx
git commit -m "feat(ui): SnapshotBar with take/restore/clear"
```

---

## Task 11: `Results` component

**Files:**
- Create: `src/components/Results.tsx`

- [ ] **Step 1: Implement `src/components/Results.tsx`**

```tsx
import type { Params } from '../domain/calc';
import { summary } from '../domain/calc';
import { formatKRW } from '../domain/format';

type Props = {
  live: Params;
  snapshot: Params | null;
};

type CardProps = {
  title: string;
  value: number;
  delta: number | null;
};

function Card({ title, value, delta }: CardProps) {
  const deltaCls = delta === null ? '' : delta >= 0 ? 'delta up' : 'delta down';
  const arrow = delta === null ? '' : delta >= 0 ? '▲' : '▼';
  return (
    <div className="card">
      <div className="card-title">{title}</div>
      <div className="card-value">{formatKRW(value)}</div>
      {delta !== null && (
        <div className={deltaCls}>
          {arrow} {formatKRW(Math.abs(delta))}
        </div>
      )}
    </div>
  );
}

export default function Results({ live, snapshot }: Props) {
  const liveS = summary(live);
  const snapS = snapshot ? summary(snapshot) : null;

  const delta = (a: number, b: number | undefined) =>
    snapS && b !== undefined ? a - b : null;

  return (
    <div className="results">
      <Card title="최종 평가액" value={liveS.finalValue}
            delta={delta(liveS.finalValue, snapS?.finalValue)} />
      <Card title="총 원금" value={liveS.totalContributed}
            delta={delta(liveS.totalContributed, snapS?.totalContributed)} />
      <Card title="총 수익" value={liveS.totalInterest}
            delta={delta(liveS.totalInterest, snapS?.totalInterest)} />
    </div>
  );
}
```

- [ ] **Step 2: Commit**

```bash
git add src/components/Results.tsx
git commit -m "feat(ui): Results cards with Δ vs snapshot"
```

---

## Task 12: `GrowthChart` component

**Files:**
- Create: `src/components/GrowthChart.tsx`

- [ ] **Step 1: Implement `src/components/GrowthChart.tsx`**

```tsx
import { useMemo } from 'react';
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, Legend,
} from 'recharts';
import type { Params } from '../domain/calc';
import { simulate } from '../domain/calc';
import { formatKRW } from '../domain/format';

type Props = {
  live: Params;
  snapshot: Params | null;
};

type Row = { month: number; live: number; snapshot?: number };

export default function GrowthChart({ live, snapshot }: Props) {
  const data = useMemo<Row[]>(() => {
    const liveSeries = simulate(live);
    const snapSeries = snapshot ? simulate(snapshot) : null;
    const len = Math.max(liveSeries.length, snapSeries?.length ?? 0);
    const rows: Row[] = [];
    for (let i = 0; i < len; i++) {
      const row: Row = { month: i, live: liveSeries[i]?.value ?? NaN };
      if (snapSeries) row.snapshot = snapSeries[i]?.value;
      rows.push(row);
    }
    return rows;
  }, [live, snapshot]);

  return (
    <div className="chart">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 8, right: 16, bottom: 8, left: 8 }}>
          <CartesianGrid strokeDasharray="3 3" />
          <XAxis
            dataKey="month"
            tickFormatter={(m: number) => `${Math.floor(m / 12)}년`}
            interval="preserveStartEnd"
          />
          <YAxis tickFormatter={(v: number) => formatKRW(v)} width={80} />
          <Tooltip
            formatter={(v: number) => formatKRW(v)}
            labelFormatter={(m: number) => `${Math.floor(m / 12)}년 ${m % 12}개월`}
          />
          <Legend />
          <Line type="monotone" dataKey="live" name="현재" stroke="#2563eb"
                strokeWidth={2} dot={false} isAnimationActive={false} />
          {snapshot && (
            <Line type="monotone" dataKey="snapshot" name="스냅샷"
                  stroke="#9ca3af" strokeDasharray="6 4" strokeWidth={2}
                  dot={false} isAnimationActive={false} />
          )}
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
```

- [ ] **Step 2: Commit**

```bash
git add src/components/GrowthChart.tsx
git commit -m "feat(ui): GrowthChart with live + snapshot overlay"
```

---

## Task 13: `App.tsx` integration + styles

**Files:**
- Modify: `src/App.tsx`
- Modify: `src/App.css`

- [ ] **Step 1: Replace `src/App.tsx`**

```tsx
import { useScenario } from './state/useScenario';
import Inputs from './components/Inputs';
import SnapshotBar from './components/SnapshotBar';
import Results from './components/Results';
import GrowthChart from './components/GrowthChart';
import type { Params } from './domain/calc';

export default function App() {
  const [scenario, dispatch] = useScenario();

  return (
    <div className="app">
      <header className="app-header">
        <h1>suikcalc</h1>
        <span className="tagline">투자 수익률 시나리오 시뮬레이터</span>
      </header>
      <main className="app-main">
        <aside className="panel-left">
          <Inputs
            live={scenario.live}
            onChange={(field: keyof Params, value: number) =>
              dispatch({ type: 'setField', field, value })
            }
          />
          <SnapshotBar
            hasSnapshot={scenario.snapshot !== null}
            onTake={() => dispatch({ type: 'takeSnapshot' })}
            onClear={() => dispatch({ type: 'clearSnapshot' })}
            onRestore={() => dispatch({ type: 'restoreSnapshot' })}
          />
        </aside>
        <section className="panel-right">
          <Results live={scenario.live} snapshot={scenario.snapshot} />
          <GrowthChart live={scenario.live} snapshot={scenario.snapshot} />
        </section>
      </main>
    </div>
  );
}
```

- [ ] **Step 2: Replace `src/App.css` with full styles**

```css
* { box-sizing: border-box; }
html, body, #root {
  margin: 0;
  height: 100vh;
  font-family: system-ui, -apple-system, "Segoe UI", "Apple SD Gothic Neo", "Malgun Gothic", sans-serif;
  background: #fafafa;
  color: #1f2937;
}

.app { display: grid; grid-template-rows: auto 1fr; height: 100vh; }

.app-header {
  display: flex; align-items: baseline; gap: 12px;
  padding: 12px 20px; background: #ffffff; border-bottom: 1px solid #e5e7eb;
}
.app-header h1 { margin: 0; font-size: 20px; }
.tagline { color: #6b7280; font-size: 13px; }

.app-main { display: grid; grid-template-columns: 38% 1fr; min-height: 0; }

.panel-left {
  padding: 20px;
  border-right: 1px solid #e5e7eb;
  background: #ffffff;
  display: flex; flex-direction: column; gap: 16px;
  overflow-y: auto;
}

.panel-right {
  padding: 20px;
  display: grid;
  grid-template-rows: auto 1fr;
  gap: 16px;
  min-height: 0;
}

/* Inputs */
.inputs { display: flex; flex-direction: column; gap: 14px; }
.slider { display: flex; flex-direction: column; gap: 6px; }
.slider-row { display: flex; justify-content: space-between; align-items: baseline; }
.slider-label { font-size: 13px; color: #4b5563; font-weight: 500; }
.slider-readout { display: flex; gap: 4px; align-items: baseline; }
.slider-display { font-size: 16px; font-weight: 600; color: #111827; }
.slider-unit { font-size: 12px; color: #6b7280; }
.slider-range { width: 100%; accent-color: #2563eb; }
.slider-number {
  width: 100%; padding: 4px 8px;
  border: 1px solid #d1d5db; border-radius: 4px;
  font-family: inherit; font-size: 13px;
}

/* SnapshotBar */
.snapshot-bar { display: flex; gap: 8px; flex-wrap: wrap; margin-top: 8px; }
.snapshot-bar button {
  padding: 6px 12px; font-size: 13px;
  border: 1px solid #d1d5db; background: #ffffff;
  border-radius: 4px; cursor: pointer; font-family: inherit;
}
.snapshot-bar button:hover:not(:disabled) { background: #f3f4f6; }
.snapshot-bar button:disabled { opacity: 0.5; cursor: not-allowed; }

/* Results */
.results {
  display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px;
}
.card {
  background: #ffffff; border: 1px solid #e5e7eb; border-radius: 6px;
  padding: 12px 14px;
}
.card-title { font-size: 12px; color: #6b7280; text-transform: uppercase; letter-spacing: 0.5px; }
.card-value { font-size: 22px; font-weight: 700; margin-top: 4px; }
.delta { font-size: 12px; margin-top: 4px; font-weight: 500; }
.delta.up { color: #059669; }
.delta.down { color: #dc2626; }

/* Chart */
.chart {
  background: #ffffff; border: 1px solid #e5e7eb; border-radius: 6px;
  padding: 12px; min-height: 0;
}
```

- [ ] **Step 3: Verify the app end-to-end**

```bash
npm run dev
```

Manual checks in the Electron window:
- Window opens, header shows "suikcalc" and tagline.
- Left panel shows 4 sliders with default values (1,234만, 50만, 7.0, 10).
- Dragging each slider updates Results cards and the live chart line within one frame.
- Clicking "스냅샷 저장" freezes the current curve as gray dashed line on the chart and adds Δ rows to each Results card.
- Moving sliders again shows divergence between live and snapshot; Δ updates.
- Clicking "스냅샷 해제" removes the gray line and Δ rows.
- Clicking "스냅샷으로 복원" snaps sliders/live curve back to the snapshot values.
- Typing an out-of-range number into the number input and pressing Enter/Tab clamps to the bounds.

Close the window when satisfied.

- [ ] **Step 4: Commit**

```bash
git add src/App.tsx src/App.css
git commit -m "feat: wire App with split layout and global styles"
```

---

## Task 14: Production build verification

**Files:**
- No new files; verify build artifacts.

- [ ] **Step 1: Run production build**

```bash
npm run build
```

Expected: TypeScript compile passes; Vite outputs `dist/index.html` + assets. No errors.

- [ ] **Step 2: Run packaged Electron loading `dist/`**

```bash
npx electron .
```

(With `NODE_ENV` unset, `main.cjs` falls into the prod branch and loads `dist/index.html`.)

Expected: An Electron window opens (no DevTools, no Vite server). Same UI as dev. Close when satisfied.

- [ ] **Step 3: (Optional) Build platform installer**

```bash
npm run package
```

Expected on Windows: `release/` or `dist_electron/` contains a `.exe` NSIS installer. On macOS: a `.dmg`. Skip code signing for MVP.

- [ ] **Step 4: Commit (no code changes — tag a build-verified state)**

```bash
git tag -a mvp-build-verified -m "MVP build completes and runs in production mode"
```

---

## Done criteria

- All 8 unit tests pass: `npm test`.
- `npm run dev` opens an Electron window with working sliders, snapshot, and chart overlay.
- `npm run build` succeeds; production-loaded Electron renders the same UI.
- Spec §1–§14 are each represented by at least one task above.
