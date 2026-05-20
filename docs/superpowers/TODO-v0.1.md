# suikcalc — v0.1 Follow-up Backlog

작성일: 2026-05-19 (MVP 머지 직후 wrap 세션에서 생성)
최종 갱신: 2026-05-20 (a11y · smoke test · 차트/Inputs 폴리시 반영)

코드의 TODO/FIXME 마커가 아니라 최종 holistic 리뷰 + 후속 보안·라이선스 감사에서 도출된 v0.1 폴리시. ✅ 표시는 갱신 시점에 처리 완료된 것.

---

## High priority

(High 항목 모두 완료 — 아래 ✅ 섹션 참조.)

---

## Medium priority — 코드 위생 / UX 정리

### 1. `simulate()` 호이스팅 via useMemo (M — 3파일 props 변경)
- **What**: 슬라이더 1틱당 `simulate()` 4회 호출 (Results 2 + GrowthChart 2). 각 <1ms로 성능 문제는 아니지만 아키텍처 명확성.
- **How**: `App.tsx`에서 `useMemo(() => simulate(live), [live])`로 시리즈 산출 → Results/GrowthChart는 순수 presentational props로 받음.
- **Files**: `src/App.tsx`, `src/components/Results.tsx`, `src/components/GrowthChart.tsx`

### 2. GrowthChart Tooltip 강화 (S — Tooltip prop)
- **What**: 현재 Tooltip이 `value` 한 줄만. `Point.withdrawn`이 추가됐으니 적립/출금 내역도 표시 가능.
- **How**: 커스텀 `<CustomTooltip>` 컴포넌트로 month별 `value`, `contributed`, `withdrawn` 분리 표시.
- **Files**: `src/components/GrowthChart.tsx`

---

## Low priority — 배포 폴리시 / 자동화

### 8. electron-builder NSIS 옵션 (S — package.json 5줄)
- **What**: 인스톨러는 빌드되지만 NSIS 기본값(per-user, oneClick, 설치 경로 변경 불가)을 쓰는 중.
- **How**:
  ```json
  "nsis": {
    "oneClick": false,
    "perMachine": false,
    "allowToChangeInstallationDirectory": true,
    "createDesktopShortcut": true,
    "createStartMenuShortcut": true,
    "shortcutName": "suikcalc"
  }
  ```
- **Files**: `package.json`

### 9. Dependabot / 자동 audit cadence (S — `.github/dependabot.yml`)
- **What**: 의존성 CVE 추적 자동화. 현재는 수동 `npm audit`.
- **How**: GitHub 푸시 시점에 `.github/dependabot.yml` 추가. 또는 CI에 `audit-ci --moderate` 단계 삽입.
- **Files**: `.github/dependabot.yml` (신규) 또는 CI workflow

### 10. eslint-plugin-security (M — config + CI)
- **What**: 새 코드에 `eval`/`innerHTML`/`Function()` 등이 들어와도 PR 단계에서 자동 차단.
- **How**: ESLint 자체 설정도 아직 없으므로 `eslint` + `eslint-plugin-react` + `eslint-plugin-security` + `@typescript-eslint` 한꺼번에 도입.
- **Files**: `eslint.config.js` (신규), `package.json` scripts에 `lint`

### 11. Electron Fuses (M — @electron/fuses 통합)
- **What**: 빌드 시점에 `suikcalc.exe`에 영구 비활성화 flag 박기. `RUN_AS_NODE`, `ENABLE_NODE_OPTIONS_ENVIRONMENT_VARIABLE` 등 차단.
- **Why**: 공격자가 `suikcalc.exe`를 Node 인터프리터로 재사용해 임의 코드 돌리는 시나리오 봉쇄. 우리 앱은 민감 데이터 없어 우선순위 낮음.
- **How**: `@electron/fuses` 패키지 + electron-builder afterPack 훅.
- **Files**: `package.json`, `build/fuses.cjs` (신규)

### 12. 실제 코드 서명 인증서 (External — $$)
- **What**: 현재 `signtool`이 빈 자체 서명 → Windows SmartScreen "확인되지 않은 게시자" 경고. 사용자 클릭 1회 필요.
- **How**: 코드 서명 인증서 구매 (~연 $200~500) 또는 EV 인증서. electron-builder `certificateFile` + `certificatePassword`로 연결.
- **Cost**: 인증서 가격 + 갱신 부담. 실제 외부 배포 계획 생길 때만.

---

## ✅ 완료 (2026-05-19 → 2026-05-20)

| 항목 | 커밋 |
|---|---|
| CSP `<meta>` 태그 + 4가지 추가 보안 hardening (sandbox, setWindowOpenHandler, will-navigate, permission deny) | `b7d7a0f` |
| MIT LICENSE + package.json metadata + 3-tier license bundle (FFmpeg LGPL notice, auto-aggregated 45 dep licenses) | `c62e094` |
| BrowserWindow icon — dev/prod 모두 윈도우·태스크바에 커스텀 아이콘 표시 | `4631054` |
| 앱 아이콘 생성 — SVG 소스 + multi-size .ico/.png + electron-builder 연동 | `1387586` |
| 인출 단계 기능 (적립 기간 + 월 출금액 + 4번째 결과 카드) | `73189bd` merge of `5c36f54`, `b847b48`, `6707fbc` |
| dev 포트 5173 → 3000 | `dba76e6` |
| Slider a11y (`htmlFor`/`useId` + `aria-valuetext` + `aria-label`) | `521c56e` |
| App smoke test (`src/App.test.tsx` — 4 카드 + 스냅샷 라이프사이클, ResizeObserver 폴리필) | `57257bd` |
| GrowthChart `<ReferenceLine y={0}>` — 자산 고갈 시 0선 강조 (음수 데이터 있을 때만) | `619804e` |
| Inputs 3그룹화 (적립 / 출금 / 시장·기간) — 6 슬라이더 시각 정리 | `4f28fb1` |
| 미사용 dev deps 정리 — `@testing-library/react`+`jsdom`가 App smoke test에서 실제 사용되므로 유지 결정 (드롭 X) | — |

추가로 이번 세션에서 만들고 검증한 것:
- Windows 인스톨러 빌드 검증 (`dist/suikcalc Setup 0.0.1.exe` 203 MB) + 5개 라이선스 파일 정확히 동봉
- 의존성 CVE 감사: 활성 취약점 0건 (Electron 42.1.0이 [CVE-2026-34781](https://nvd.nist.gov/vuln/detail/CVE-2026-34781) 이미 패치, 우리 앱은 영향 받는 API 미사용)
- 소스코드 보안 감사: 위험 패턴 0건 (eval / innerHTML / shell.exec / 동적 loadURL / postinstall 훅 등 모두 부재)

---

## 의도적으로 미선택 (스킵 — 이유 명시)

- **번들 크기 (547KB)** — Recharts 비중 크나 Electron 전용이라 무관. 웹 빌드 시작 시점에 다시 검토.
- **Error boundary** — 단일 사용자 데스크톱 + 도메인 순수 함수 + 네트워크 없음. 실제 throw 경로 발생 시 추가.
- **웹 빌드 경로** — 도메인 레이어는 준비됐으나 실제 소비자 없음. 수요 발생 시 별도 Vite 설정.
- **CSP를 main.cjs의 `session.webRequest.onHeadersReceived`로 이동** — meta 태그가 우선 충분. dev/prod 분기 필요해질 때 고려.

---

## 알려진 dev-only quirks (정상 — 수정 대상 아님)

- Recharts가 dev 모드에서 `width(-1) height(-1)` console.warn 2건 출력 → StrictMode 더블 인보크 + 첫 동기 측정의 산물. **프로덕션 빌드에서 0건 확인됨**.
- Electron 첫 실행 시 `cache_util_win.cc` GPU cache 액세스 거부 ERROR 로그 → Windows %TEMP% 권한 이슈. 기능 영향 없음.
- `.claude/` 디렉토리는 항상 untracked — Claude Code 도구 메타데이터, `.gitignore` 추가 검토 가능.
- Windows에서 `npm run dev` 중단 시 자식 Electron/Node 프로세스 잔존 → `taskkill //F //IM electron.exe` + PID-based kill 필요 (CLAUDE.md에 레시피).
