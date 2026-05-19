# suikcalc — 투자 수익률 시나리오 시뮬레이터 (설계서)

작성일: 2026-05-19

## 1. 목적과 범위

`suikcalc`은 일반적인 수익률 가정(점진·적립·복리)에 기반해 "만약 이렇게 투자했다면" 시나리오를 실시간으로 시뮬레이션하는 데스크톱 앱이다.

**MVP 범위에 포함되는 것**
- Windows / macOS 데스크톱 앱
- 4개 입력 슬라이더로 즉시 갱신되는 단일 시나리오 대시보드
- 현재 시나리오와 1개의 스냅샷 시나리오를 차트에 오버레이 비교
- 모든 계산은 로컬, 외부 API 없음

**MVP 범위에 포함되지 않는 것**
- 실제 시세 데이터(주식·암호화폐)
- 인플레이션·세금 슬라이더 (향후)
- 다중(2개 초과) 시나리오 비교·저장
- 세션 간 영속화(저장·불러오기) — 종료 시 모든 상태 폐기
- 다국어 (한국어 단일)

## 2. 사용자와 사용 시나리오

타깃 사용자: 개인 투자자가 "월 50만 vs 월 100만, 또는 7% vs 10% 수익률을 가정했을 때 10년 후 결과가 어떻게 달라지는가"를 직관적으로 확인하고 싶을 때.

대표 흐름:
1. 앱을 연다 → 기본값(초기금 1,000만, 월 적립 50만, 연 7%, 10년)으로 결과·차트가 보인다.
2. 슬라이더를 드래그하면 결과 카드와 차트가 60fps로 갱신된다.
3. 마음에 드는 시나리오에서 "스냅샷" 버튼을 누르면 현재 곡선이 회색 점선으로 차트에 박힌다.
4. 다시 슬라이더를 움직이며 라이브 곡선과 스냅샷을 비교한다.
5. "스냅샷 해제" 또는 "스냅샷으로 복원" 가능.

## 3. 기술 스택

| 영역 | 선택 | 이유 |
|---|---|---|
| 셸 | Electron | 빠른 시작, 풍부한 생태계. 번들 크기는 MVP에서 트레이드오프로 수용. |
| 빌드 | Vite | 핫 리로드 즉각, 설정 최소. |
| 프런트엔드 | React + TypeScript | 가장 익숙한 컴포넌트 모델, 풍부한 차트 라이브러리. |
| 차트 | Recharts | React 친화, MVP 범위에 충분한 LineChart 기능. |
| 상태 | `useReducer` 단일 훅 | 4개 필드 + 스냅샷이라 외부 상태 라이브러리 불필요. |
| 테스트 | Vitest | Vite와 zero-config, ESM 친화. |

## 4. 아키텍처

```
┌─────────────────────────────────────────────────┐
│ Electron main process (electron/main.cjs)       │
│   - BrowserWindow 생성, 메뉴, app lifecycle      │
└──────────────────────┬──────────────────────────┘
                       │ loads
                       ▼
┌─────────────────────────────────────────────────┐
│ Renderer (Vite + React + TypeScript)            │
│ ┌─────────────┐    ┌──────────────────────────┐ │
│ │ Inputs      │───▶│ useScenario              │ │
│ │ (4 sliders) │    │   - live: {p,m,r,n}      │ │
│ │ Snapshot    │───▶│   - snapshot: {p,m,r,n}? │ │
│ │   버튼       │    └────────────┬─────────────┘ │
│ └─────────────┘                 │                │
│                                 ▼ derives        │
│                  ┌──────────────────────────┐    │
│                  │ domain/calc.ts (pure)    │    │
│                  │   simulate() → Series[]  │    │
│                  │   summary() → Totals     │    │
│                  └────────┬─────────┬───────┘    │
│                           ▼         ▼            │
│                  ┌────────────┐  ┌────────────┐  │
│                  │ Results    │  │ GrowthChart│  │
│                  │ (3 cards)  │  │ (Recharts) │  │
│                  └────────────┘  └────────────┘  │
└─────────────────────────────────────────────────┘
```

핵심 경계: `domain/calc.ts`는 React·DOM·Electron을 모르는 순수 함수 모듈. 모든 테스트가 여기에 집중되며, 추후 다른 셸(웹·CLI)로 옮길 때 그대로 재사용 가능.

## 5. UI 레이아웃

Split 레이아웃: 좌측 38% 입력 패널, 우측 62% 결과+차트 패널.

```
┌──────────────────────┬─────────────────────────────────────────┐
│ Inputs (좌)          │ Results (우 상단)                        │
│  ┌─────────────────┐ │  ┌────────────┬────────────┬──────────┐ │
│  │ 초기 투자금       │ │  │ 최종       │ 총 원금     │ 총 수익  │ │
│  │ ━━━●━━━ 1,000만  │ │  │ 1.23억     │ 7,000만    │ 6,340만  │ │
│  ├─────────────────┤ │  └────────────┴────────────┴──────────┘ │
│  │ 월 적립액        │ │  ── 스냅샷 활성 시 Δ(차이) 부가 표시 ──   │
│  │ ━━●━━━━ 50만     │ │                                          │
│  ├─────────────────┤ │ GrowthChart (우 하단)                   │
│  │ 연 수익률 (%)    │ │  ┌────────────────────────────────────┐ │
│  │ ━━━●━━━ 7%       │ │  │     ─── live (실선, 색)              │ │
│  ├─────────────────┤ │  │     · · snapshot (회색 점선)          │ │
│  │ 기간 (년)        │ │  │       곡선 2개 오버레이               │ │
│  │ ━━━━●━━ 10년     │ │  │                                    │ │
│  └─────────────────┘ │  └────────────────────────────────────┘ │
│  [스냅샷 저장] [해제] │                                          │
│  [스냅샷으로 복원]   │                                          │
└──────────────────────┴─────────────────────────────────────────┘
```

## 6. 컴포넌트와 파일 구조

| 컴포넌트 | 파일 | 책임 |
|---|---|---|
| `App` | `src/App.tsx` | Split 레이아웃 그리드. `useScenario` 1회 호출, props로 전달. |
| `Inputs` | `src/components/Inputs.tsx` | 4개 `<Slider>` 배치. `live`, `onChange(field, value)`. |
| `Slider` | `src/components/Slider.tsx` | label·min·max·step·unit를 받는 재사용 슬라이더. native `<input type="range">` + 숫자 입력 동기화. |
| `SnapshotBar` | `src/components/SnapshotBar.tsx` | "스냅샷 저장 / 해제 / 복원" 버튼. snapshot 존재 여부로 disabled 토글. |
| `Results` | `src/components/Results.tsx` | 3개 카드(최종·원금·수익). 스냅샷 활성 시 각 카드에 Δ = live − snapshot 표시(양수는 녹색·▲, 음수는 빨강·▼). |
| `GrowthChart` | `src/components/GrowthChart.tsx` | Recharts `LineChart`. live=실선, snapshot=회색 점선. |
| `useScenario` | `src/state/useScenario.ts` | `useReducer` 훅. 액션: `setField`, `takeSnapshot`, `clearSnapshot`, `restoreSnapshot`. |
| `calc` | `src/domain/calc.ts` | 순수 함수: `simulate(params): Point[]`, `summary(params): Totals`. |

**Electron 측 (최소):**
- `electron/main.cjs` — `BrowserWindow` 생성. dev면 Vite URL, prod면 `dist/index.html`.
- `electron/preload.cjs` — 빈 파일 (향후 IPC 자리).

**프로젝트 루트:**
```
suikcalc/
├── electron/
│   ├── main.cjs
│   └── preload.cjs
├── src/
│   ├── main.tsx
│   ├── App.tsx
│   ├── components/
│   │   ├── Inputs.tsx
│   │   ├── Slider.tsx
│   │   ├── SnapshotBar.tsx
│   │   ├── Results.tsx
│   │   └── GrowthChart.tsx
│   ├── domain/
│   │   ├── calc.ts
│   │   ├── calc.test.ts
│   │   ├── format.ts
│   │   └── format.test.ts
│   └── state/
│       └── useScenario.ts
├── index.html
├── vite.config.ts
├── tsconfig.json
└── package.json
```

## 7. 데이터 모델과 상태

```ts
type Params = {
  principal: number;   // 초기금 (원)
  monthly:   number;   // 월 적립액 (원)
  annualRate: number;  // 연 수익률 (%, 예: 7)
  years:     number;   // 기간 (년)
};

type Scenario = {
  live: Params;
  snapshot: Params | null;
};

type Action =
  | { type: 'setField'; field: keyof Params; value: number }
  | { type: 'takeSnapshot' }
  | { type: 'clearSnapshot' }
  | { type: 'restoreSnapshot' };

type Point  = { month: number; value: number; contributed: number };
type Totals = { finalValue: number; totalContributed: number; totalInterest: number };
```

기본값:
```ts
const DEFAULT_PARAMS: Params = {
  principal: 10_000_000,   // 1,000만
  monthly:      500_000,   // 50만
  annualRate:         7,
  years:             10,
};
```

## 8. 슬라이더 범위와 클램프

| 필드 | min | max | step | default |
|---|---:|---:|---:|---:|
| 초기금 (원) | 0 | 500,000,000 | 100,000 | 10,000,000 |
| 월 적립액 (원) | 0 | 10,000,000 | 10,000 | 500,000 |
| 연 수익률 (%) | -20 | 30 | 0.1 | 7 |
| 기간 (년) | 1 | 50 | 1 | 10 |

숫자 입력에 범위 밖 값이 들어오면 `onBlur` 시점에 `clamp(min, max)`로 보정. `NaN`은 min으로.

## 9. 계산식

월 단위 시뮬레이션. 매월 말 적립이 들어간 직후 다음 달까지 이자가 붙는 모델.

```ts
function simulate(p: Params): Point[] {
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

function summary(p: Params): Totals {
  const series = simulate(p);
  const last = series[series.length - 1];
  return {
    finalValue: last.value,
    totalContributed: last.contributed,
    totalInterest: last.value - last.contributed,
  };
}
```

수익률을 월 환산할 때 단순히 `r/12`가 아니라 `(1+r)^(1/12) - 1`을 쓰는 이유: 연 수익률 표기(annual effective rate)와 월 복리 누적이 정확히 일치하도록.

### 표시 포맷

금액은 한국식 만·억 단위로 표기(예: `12,340만`, `1.23억`). 차트 툴팁·결과 카드 모두 동일 포매터 사용 — `src/domain/format.ts`에 단일 함수로 두어 일관성 보장.

## 10. 성능

- 최대 시리즈 길이: 50년 × 12 = 600 포인트. Recharts·useMemo로 충분.
- 슬라이더 드래그 중 60fps 목표. `simulate()`는 O(n), 600 iter는 1ms 미만.
- 디바운싱 불필요. 필요해지면 `useDeferredValue`로 추가.

## 11. 에러 처리 (의도적 최소화)

| 상황 | 처리 |
|---|---|
| 슬라이더 값 | UI가 min/max 강제 — 처리 불필요 |
| 숫자 입력 직접 타이핑 | `onBlur`에서 clamp. NaN → min. |
| `years = 0` | min=1로 슬라이더·입력 단계에서 차단. (`simulate()` 자체는 길이 1 시리즈를 반환해 안전하나 UI에서 도달 불가) |
| `annualRate = 0` | 월 이율 0, 단순 적립. 정상. |
| 음수 수익률 | min `-20%`로 자연스럽게 지원. |
| Electron 메인 크래시 | 별도 처리 없음. 로그는 콘솔. |

의도적으로 **하지 않는 것**: try/catch로 `simulate()` 감싸기, 로딩 스피너, 에러 토스트·모달. 순수 함수에 throw 없음, 동기 계산 즉시 결과.

## 12. 테스트 전략

`domain/calc.ts`에 집중. UI는 수동 확인.

**작성하는 테스트 (Vitest, `src/domain/calc.test.ts`):**
- `simulate`:
  - 월 적립 0, 수익률 0 → 초기금 유지
  - 월 적립 0 → 단순 복리 공식과 일치 (`FV = P(1+r)^n`)
  - 초기금 0, 적립만 → 연금 미래가치 공식과 일치
  - `years = 1` → 시리즈 길이 13 (월 0~12)
  - 음수 수익률에서 값이 감소
- `summary`:
  - `finalValue = totalContributed + totalInterest` (불변식)
- `format`:
  - 1만 미만 → 그대로 (예: `8,500`)
  - 1만 이상 1억 미만 → `X,XXX만`
  - 1억 이상 → `X.XX억`
  - 음수 부호 보존

**작성하지 않는 테스트:**
- 컴포넌트 렌더(React Testing Library) — MVP 비용 대비 효용 낮음
- E2E (Playwright + Electron) — 수동 확인 5분
- 시각 회귀

## 13. 빌드와 패키징

개발:
- `npm run dev` → Vite dev 서버 + Electron이 자동으로 연결되어 핫 리로드.

프로덕션 빌드:
- `npm run build` → Vite가 `dist/` 산출, Electron이 그걸 로드.
- 패키징은 `electron-builder`로 Windows `.exe`, macOS `.dmg` 산출. (MVP에선 unsigned 허용.)

## 14. 향후 확장 (스펙 외)

이 설계가 자연스럽게 받아들일 수 있도록 남겨둔 자리:
- 인플레이션·세금 슬라이더 → `Params`에 필드 추가, `simulate`에 반영.
- 다중 시나리오 → `snapshot: Params | null` → `snapshots: Params[]`로 확장.
- 영속화 → Electron `app.getPath('userData')` 아래 JSON 저장.
- 실제 시세 연동 → `electron/main.cjs`에서 IPC로 fetch, `preload.cjs`로 노출.

각 확장은 기존 코드에 침투적 변경 없이 가능하도록 경계가 잡혀 있다.
