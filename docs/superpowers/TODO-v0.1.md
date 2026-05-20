# suikcalc — v0.1 Follow-up Backlog

작성일: 2026-05-19 (MVP 머지 직후 wrap 세션에서 생성)
최종 갱신: 2026-05-20 (Low priority 4건 완료 — 외부 비용 항목 1건만 잔존)

코드의 TODO/FIXME 마커가 아니라 최종 holistic 리뷰 + 후속 보안·라이선스 감사에서 도출된 v0.1 폴리시. ✅ 표시는 갱신 시점에 처리 완료된 것.

---

## 현재 상태 (2026-05-20 기준)

**모든 자체 작업 완료.** High / Medium / Low 항목 12개 중 11개가 commit으로 처리됨. 잔여 1건은 외부 비용(코드 서명 인증서) 영역.

---

## 외부 비용 / 향후 결정 영역

### 코드 서명 인증서 (External — $$)

- **현재 상태**: electron-builder가 `signtool`로 자체 서명(빈 인증서). Windows SmartScreen "확인되지 않은 게시자" 경고 발생 → 사용자가 "추가 정보" → "실행" 클릭 1회 필요.
- **언제 필요한가**: 외부 사용자에게 인스톨러를 정식 배포할 때. 사내·개인 사용엔 무관.
- **선택지**:

  | 인증서 유형 | 비용/년 | SmartScreen | 발급 시간 |
  |---|---:|---|---|
  | Standard OV (Sectigo, DigiCert 등) | ~$200–400 | 평판 누적 후 통과 | 1–3일 |
  | EV (Extended Validation) | ~$300–600 | **즉시 통과** | 1–7일 (검증 강화) |
  | Azure Trusted Signing | 월 $9.99 | EV급 신뢰 | 즉시 (구독형) |

- **구입 후 적용 방법**:
  ```json
  // package.json build.win 블록에 추가
  "win": {
    "certificateFile": "build/cert.pfx",
    "certificatePassword": "..."
  }
  ```
  또는 환경변수 `CSC_LINK` + `CSC_KEY_PASSWORD`로 CI에서 비밀 주입.
- **갱신 부담**: 1–3년마다 갱신 필요. EV는 하드웨어 토큰 요구 가능.
- **결론**: 실제 외부 배포 단계에 진입할 때만 검토. 그 전까진 win-unpacked 포터블 + 사내 공유로 충분.

---

## ✅ 완료 (2026-05-19 → 2026-05-20)

### 보안 / 견고성
| 항목 | 커밋 |
|---|---|
| CSP `<meta>` + 4가지 추가 hardening (sandbox / setWindowOpenHandler / will-navigate / permission deny) | `b7d7a0f` |
| Electron Fuses — RunAsNode·NODE_OPTIONS·--inspect 차단, cookie 암호화 | `1340c43` |
| ESLint + eslint-plugin-security — flat config, 0 warning baseline | `1340c43` |

### 배포 / 라이선스 / 자동화
| 항목 | 커밋 |
|---|---|
| MIT LICENSE + package.json metadata + 3-tier license bundle (FFmpeg LGPL + 45 dep 자동 집계) | `c62e094` |
| NSIS installer 옵션 (oneClick=false, 사용자 경로 선택, 데스크톱/시작메뉴 단축키) | `1340c43` |
| Dependabot config — weekly grouped npm/actions PRs, Electron major는 수동 review | `1340c43` |

### UI / a11y
| 항목 | 커밋 |
|---|---|
| 앱 아이콘 — SVG 소스 + multi-size .ico/.png + electron-builder 연동 | `1387586` |
| BrowserWindow icon — dev/prod 양쪽 윈도우·태스크바에 표시 | `4631054` |
| Slider a11y — `htmlFor`/`useId` + `aria-valuetext` + `aria-label` | `521c56e` |
| Inputs 3그룹화 (적립 / 출금 / 시장·기간) | `4f28fb1` |
| GrowthChart 0선 ReferenceLine (자산 음수 진입 시각화, 조건부) | `619804e` |
| GrowthChart 커스텀 Tooltip (자산·적립·출금 분리) | `4258c4c` |

### 기능 / 아키텍처
| 항목 | 커밋 |
|---|---|
| 인출 단계 기능 — 적립 기간 + 월 출금액 + 총 출금액 카드 | `73189bd` (3 feature commits) |
| `simulate()` 호이스팅 — useMemo + `totalsFromSeries()`, 슬라이더당 simulate 4→2 | `e51e8f8` |
| App smoke test — 4 카드 + 스냅샷 라이프사이클 (ResizeObserver 폴리필) | `57257bd` |
| dev 포트 5173 → 3000 | `dba76e6` |
| `@testing-library/react` + `jsdom` 유지 결정 (smoke test에서 실제 사용) | — |

### 부속 검증
- Windows 인스톨러 빌드 (`dist/suikcalc Setup 0.0.1.exe` 203 MB) + 5개 라이선스 파일 정확히 동봉
- 의존성 CVE 감사: 활성 취약점 0건 (Electron 42.1.0이 [CVE-2026-34781](https://nvd.nist.gov/vuln/detail/CVE-2026-34781) 이미 패치, 우리 앱은 영향 받는 API 미사용)
- 소스코드 보안 감사: 위험 패턴 0건 (eval / innerHTML / shell.exec / 동적 loadURL / postinstall 훅 등 모두 부재)
- ESLint 베이스라인: 0 errors / 0 warnings (`npm run lint`)
- 테스트: **29 passing** (8 calc + 5 format + 7 reducer + 3 App smoke + 6 새 출금-단계 calc)
- 타입체크: clean (`npm run typecheck`)

---

## 의도적으로 미선택 (스킵 — 이유 명시)

- **번들 크기 (547KB)** — Recharts 비중 크나 Electron 전용이라 무관. 웹 빌드 시작 시점에 다시 검토.
- **Error boundary** — 단일 사용자 데스크톱 + 도메인 순수 함수 + 네트워크 없음. 실제 throw 경로 발생 시 추가.
- **웹 빌드 경로** — 도메인 레이어는 준비됐으나 실제 소비자 없음. 수요 발생 시 별도 Vite 설정.
- **CSP를 main.cjs의 `session.webRequest.onHeadersReceived`로 이동** — meta 태그가 우선 충분. dev/prod 분기 필요해질 때 고려.
- **Asar integrity Fuses** (`EnableEmbeddedAsarIntegrityValidation` + `OnlyLoadAppFromAsar`) — Windows에서 boot 실패 edge case 있음. 실제 배포 + 코드 서명 도입 시점에 재검토.
- **eslint-plugin-security의 detect-object-injection / detect-non-literal-fs-filename** — TS 코드에서 false positive 너무 많아 베이스라인을 망가뜨림. 핵심 룰만 활성.
- **electron-builder `signAndEditExecutable` 비활성** — 자체 서명이 SmartScreen 통과는 못 하지만 인스톨러 형식 무결성에 도움. 비용 인증서 없을 때 default 유지.

---

## 알려진 dev-only quirks (정상 — 수정 대상 아님)

- Recharts가 dev 모드에서 `width(-1) height(-1)` console.warn 2건 출력 → StrictMode 더블 인보크 + 첫 동기 측정의 산물. **프로덕션 빌드에서 0건 확인됨**.
- Electron 첫 실행 시 `cache_util_win.cc` GPU cache 액세스 거부 ERROR 로그 → Windows %TEMP% 권한 이슈. 기능 영향 없음.
- `.claude/` 디렉토리는 항상 untracked — Claude Code 도구 메타데이터, `.gitignore` 추가 검토 가능.
- Windows에서 `npm run dev` 중단 시 자식 Electron/Node 프로세스 잔존 → `taskkill //F //IM electron.exe` + PID-based kill 필요 (CLAUDE.md에 레시피).
