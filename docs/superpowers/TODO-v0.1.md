# suikcalc — v0.1 Follow-up Backlog

작성일: 2026-05-19 (MVP 머지 직후 wrap 세션에서 생성)

MVP 스코프는 완전히 완료. 아래는 다음 사이클에서 다룰 후보들 — 코드의 TODO/FIXME 마커가 아니라 최종 holistic 리뷰에서 도출된 v0.1 폴리시.

## High priority — 다음 세션에서 가장 먼저

### 1. CSP `<meta>` 태그 추가 (S — 1줄)
- **What**: `index.html` `<head>`에 Content-Security-Policy meta 태그 추가.
- **Why**: Electron이 매 실행 시 보안 경고 발생 (DevTools console). 실제 경고이지 잠재적 위험이 아님.
- **How**:
  ```html
  <meta http-equiv="Content-Security-Policy"
        content="default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self' ws://localhost:5173 http://localhost:5173; font-src 'self' data:">
  ```
  `ws://localhost:5173` 허용은 Vite HMR 때문. 프로덕션 빌드는 더 좁힐 수 있음.
- **Done**: Electron DevTools에 CSP 경고 사라짐.
- **Files**: `index.html`

### 2. Slider 접근성 (S — 컴포넌트 1개, 2~3줄)
- **What**: `Slider.tsx`의 `<label>`이 `htmlFor`로 input과 연결되지 않음. `<input type="range">`에 `aria-valuetext` 없음.
- **Why**: 키보드/스크린리더 사용자에겐 기능적 결함. 폴리시가 아니라 correctness 이슈.
- **How**:
  ```tsx
  import { useId } from 'react';
  // ...
  const id = useId();
  // <label htmlFor={id}>...</label>
  // <input type="range" id={id} aria-valuetext={`${display} ${unit}`} ... />
  // 두 번째 input(number)은 aria-label로 별도 명명
  ```
- **Done**: 4개 슬라이더 모두 label-input 결합, aria-valuetext 동작.
- **Files**: `src/components/Slider.tsx`

## Medium priority — 코드 위생

### 3. 미사용 dev 의존성 정리 (S — 결정 후 1줄)
- **What**: `@testing-library/react`, `jsdom` 설치돼 있으나 컴포넌트 렌더 테스트 0개.
- **Why**: 설치 무게 + 잘못된 "테스트 커버리지" 신호.
- **How**: 항목 4(smoke test)를 안 한다면 둘 다 제거. 한다면 `@testing-library/react`는 유지, `jsdom`은 `vite.config.ts`의 `test.environment: 'jsdom'`이 별도이므로 따로 결정.
- **Files**: `package.json`

### 4. App smoke test (M — 1~2시간)
- **What**: `<App />` 렌더 후 카드 제목 3개와 스냅샷 토글 동작 확인하는 컴포넌트 테스트.
- **Why**: 도메인은 잘 테스트돼 있지만 컴포넌트 wiring 리그레션 잡기 어려움. 한 개라도 있으면 큰 보험.
- **How**: `src/App.test.tsx` 생성. `@testing-library/react`로 render, "최종 평가액"·"총 원금"·"총 수익" 텍스트 존재 확인, "스냅샷으로 복원" 버튼이 처음엔 disabled, "스냅샷 저장" 클릭 후 enabled로 바뀌는지 검증.
- **Done**: `npm test` 21+ 통과.
- **Files**: `src/App.test.tsx` (신규)

## Low priority — 폴리시

### 5. electron-builder 아이콘 + NSIS 옵션 (M — 아이콘 제작 시간 포함)
- **What**: 패키징 시 일반 Electron 아이콘이 그대로 박힘. `package.json` `build.nsis` 블록 부재로 인스톨러 기본값 (oneClick, perUser 등).
- **Why**: 실제 배포 시 브랜딩·설치 경험 영향. 내부 사용엔 무관.
- **How**: `build/icon.png` (256×256) 추가, `package.json`에:
  ```json
  "build": {
    "icon": "build/icon.png",
    "nsis": { "oneClick": false, "perMachine": false, "allowToChangeInstallationDirectory": true }
  }
  ```
- **Files**: `package.json`, `build/icon.png` (신규)

### 6. `simulate()` 호이스팅 via useMemo (M — 3파일 props 변경)
- **What**: 현재 `Results.tsx`가 `summary(live)` → 내부적으로 `simulate()`, `GrowthChart.tsx`가 별도로 `simulate(live)`. 슬라이더 1틱당 최대 4번 `simulate()` 호출.
- **Why**: 각 호출이 <1ms라 성능 이슈는 없음. 아키텍처적 명확성·중복 제거 차원.
- **How**: `App.tsx`에서 `useMemo(() => simulate(live), [live])`로 시리즈 산출 → `summary`도 마지막 점에서 도출 → 둘 다 props로 내림. Results/GrowthChart는 순수 presentational.
- **Files**: `src/App.tsx`, `src/components/Results.tsx`, `src/components/GrowthChart.tsx`

## 의도적으로 미선택 (스킵)

- **번들 크기 (547KB)** — Recharts 비중 크나 Electron 전용이라 무관. 웹 빌드 시작 시점에 다시 검토.
- **Error boundary** — 단일 사용자 데스크톱 + 도메인 순수 함수 + 네트워크 없음. 실제 throw 경로 발생 시 추가.
- **웹 빌드 경로** — 도메인 레이어는 준비됐으나 실제 소비자 없음. 수요 발생 시 별도 Vite 설정.
- **CSP를 main.cjs의 `session.webRequest.onHeadersReceived`로 이동** — meta 태그가 우선 충분. dev/prod 분기 필요해질 때 고려.

---

## MVP 시점 알려진 dev-only quirks (정상 — 수정 대상 아님)

- Recharts가 dev 모드에서 `width(-1) height(-1)` console.warn 2건 출력 → StrictMode 더블 인보크 + 첫 동기 측정의 산물. 프로덕션에서 0건.
- Electron 첫 실행 시 `cache_util_win.cc` GPU cache 액세스 거부 ERROR 로그 → Windows %TEMP% 권한 이슈. 기능 영향 없음.
- `.claude/` 디렉토리는 항상 untracked — Claude Code 도구 메타데이터, `.gitignore` 추가 검토 가능.
