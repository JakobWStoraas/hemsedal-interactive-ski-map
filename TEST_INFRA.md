# E2E Test Infrastructure — Hemsedal Interactive Ski Map

## 1. Overview & Opaque-Box Testing Principles
This E2E test suite is **requirement-driven and strictly opaque-box**, authored directly against `/home/antigravity/.agents/teamwork/ORIGINAL_REQUEST.md` and the public interface contracts in `/home/antigravity/PROJECT.md`.

- **Zero implementation coupling**: No test or helper imports from `src/`, `server/`, or `shared/`. All contract types live locally in `tests/e2e/helpers/fixtures.ts` mirroring `PROJECT.md § Interface Contracts`.
- **Public contract selectors only**: Tests interact exclusively through:
  - Public HTTP endpoints (`GET /api/health`, `GET /api/hemsedal/status`, `GET /api/hemsedal/piste-map-image`)
  - Contracted `data-testid` attributes in `PROJECT.md §3`
  - Accessible ARIA roles, visible text, and standard DOM geometry (`boundingBox()`, `naturalWidth`, `scrollWidth`)
- **Zero frozen live counts**: Backend API contract tests assert mathematical, structural, geometric, and binary invariants (`22` lifts, `47` slopes, `summary.liftsOpen === lifts.filter(l => l.isOpen).length`, valid JPEG header `FF D8 FF`, OSM-patched `l-512`/`l-513`, `MultiLineString` slope `#24`, twin-lift pixel separation) rather than today's transient live open counts.
- **Deterministic UI tests**: UI tests intercept `**/api/hemsedal/status*` via Playwright `page.route()` with full 69-item schema-valid Hemsedal fixtures, and intercept external basemap/DEM tile CDNs (`cache.kartverket.no`, `server.arcgisonline.com`, `s3.amazonaws.com/elevation-tiles-prod`) with valid CORS-enabled 1×1 PNGs while recording requested URLs.

---

## 2. Environment & Browser Runtime
- **Node.js / Package Manager**: Node `v22.x`, pnpm `12.x`
- **Pre-cached Playwright Browsers**: `PLAYWRIGHT_BROWSERS_PATH=/opt/ms-playwright`
  - Contains preinstalled `chromium-1255` and `chromium_headless_shell-1255` (plus system `/usr/bin/google-chrome` fallback).
  - `playwright.config.ts` includes `resolveChromiumExecutable()`, which prefers Playwright's own bundled Chromium when present and falls back cleanly to preinstalled `/opt/ms-playwright/chromium-1255/...` or `/usr/bin/google-chrome` if the installed `@playwright/test` expects a different revision.
- **Headless WebGL / MapLibre GL JS Support**:
  - The Linux container has no hardware GPU (`/dev/dri`). Modern Chromium builds require explicit SwiftShader flags for MapLibre GL JS WebGL context initialization:
    ```
    --use-gl=angle
    --use-angle=swiftshader
    --enable-unsafe-swiftshader
    --enable-webgl
    --ignore-gpu-blocklist
    --disable-dev-shm-usage
    ```
  - `workers` is capped at `2` to prevent SwiftShader CPU contention during parallel MapLibre canvas initialization.

---

## 3. Configuration (`playwright.config.ts`)
- **Target URL**: `process.env.E2E_BASE_URL || 'http://127.0.0.1:3001'`
- **Auto-started Production Server (`webServer`)**:
  - Command: `pnpm start`
  - Readiness URL: `${BASE_URL}/api/health`
  - `reuseExistingServer: !process.env.CI`
  - Can be skipped with `E2E_SKIP_WEBSERVER=1` when targeting an externally managed server
  - Passes through `...process.env` (preserving `HEMSEDAL_FORCE_FALLBACK=1` when set) and `PLAYWRIGHT_BROWSERS_PATH=/opt/ms-playwright`
- **Default Viewport**: `1440×900` (desktop split-screen `>=1024px`). Mobile/responsive tests override viewport locally (`375×812`, `1024×768`).
- **Reporters & Artifacts**: `list`, `html` (`playwright-report/`, `open: 'never'`), and `json` (`test-results/e2e-results.json`), with `trace: 'on-first-retry'`, `screenshot: 'only-on-failure'`, and `video: 'retain-on-failure'`.

---

## 4. Execution Commands
```bash
# Discover all E2E tests (dry list)
PLAYWRIGHT_BROWSERS_PATH=/opt/ms-playwright pnpm exec playwright test --list

# Run full E2E suite (auto-starts `pnpm start` if not already running)
PLAYWRIGHT_BROWSERS_PATH=/opt/ms-playwright pnpm test:e2e

# Run with deterministic server fallback snapshot (no upstream SkiStar dependency)
HEMSEDAL_FORCE_FALLBACK=1 PLAYWRIGHT_BROWSERS_PATH=/opt/ms-playwright pnpm test:e2e

# Run against an already-running server without starting webServer
E2E_BASE_URL=http://127.0.0.1:3001 E2E_SKIP_WEBSERVER=1 PLAYWRIGHT_BROWSERS_PATH=/opt/ms-playwright pnpm test:e2e

# Run individual tiers sequentially
PLAYWRIGHT_BROWSERS_PATH=/opt/ms-playwright pnpm exec playwright test tests/e2e/tier1-features.spec.ts
PLAYWRIGHT_BROWSERS_PATH=/opt/ms-playwright pnpm exec playwright test tests/e2e/tier2-boundaries.spec.ts
PLAYWRIGHT_BROWSERS_PATH=/opt/ms-playwright pnpm exec playwright test tests/e2e/tier3-combinations.spec.ts
PLAYWRIGHT_BROWSERS_PATH=/opt/ms-playwright pnpm exec playwright test tests/e2e/tier4-scenarios.spec.ts
```

---

## 5. Opaque-Box Fixtures & Route Helpers (`tests/e2e/helpers/`)
- **`tests/e2e/helpers/fixtures.ts`**:
  - Local contract types (`ResortStatusResponse`, `LiftItem`, `SlopeItem`, `PisteMapPin`, `GeoLineGeometry`, etc.) matching `PROJECT.md §2`.
  - Canonical `FIXTURE_IDS` and dynamically computed `FIXTURE_COUNTS`.
  - Complete **69-item Hemsedal dataset** (22 lifts + 47 slopes):
    - Flagship lift `E` Hollvin Express (`l-178`), twin pairs `A1/A2`, `B1/B2`, `M1/M2` with identical raw `(x, y)` and opposite `±18px` `offsetX`, OSM-patched `S` Fjellnest 1 (`l-512`) & `T` Fjellnest 2 (`l-513`), late-closing evening lifts (`09:00 – 19:00`), beginner magic carpet conveyors, all queue levels (`none`/`green`/`orange`/`red`), and detailed alerts.
    - All 6 slope difficulties (`green`, `blue`, `red`, `black`, `green-park`, `blue-park`), authentic Norwegian names containing `ø`, `å`, `æ` (`Trolløypa`, `Turistløypa`, `Blåbærløypa`, `Røsslyngløypa`, `Åsenheisen`), `MultiLineString` slope `#24`, 17 `isLit: true` slopes (mix open/closed, 0 open lit black slopes for guaranteed empty-state testing).
  - Preset builders: `createLiveFixture`, `createCachedFixture`, `createFallbackFixture`, `createRefreshedFixture`, `createNullableFixture`, `createAllClosedFixture`, `createAllOpenFixture`.
- **`tests/e2e/helpers/routes.ts`**:
  - `mockResortApi(page, handlerOrResponses)` — intercepts `/api/hemsedal/status` (including `?refresh=1`), supports static JSON, sequential arrays, or custom handlers, and records every request (`url`, `isRefresh`).
  - `mockExternalMapTiles(page)` — intercepts Kartverket `topograatone`/`topo`, Esri `World_Imagery`, and AWS Terrarium DEM tiles with CORS-enabled 1×1 PNGs (using RGB `(128,0,0)` = 0m elevation for Terrarium DEM) and records requested URLs by provider.
  - `mockPisteMapImage(page, options?)` — optional valid JPEG stub for offline/error-injection tests (by default, UI tests let `/api/hemsedal/piste-map-image` hit the local Express server to exercise the real same-origin 2387×1440 proxy).
  - `setupDeterministicPage(page, options?)` & `collectPageErrors(page)` — standardized test setup + uncaught `pageerror` guard.

---

## 6. 4-Tier Suite Architecture & Feature Coverage Matrix (F1–F15)

| Tier | File | Focus | Features Covered |
|---|---|---|---|
| **Tier 1** | `tests/e2e/tier1-features.spec.ts` | Isolated happy-path feature coverage (>=5 tests per major area across 9 areas) | F1–F15 |
| **Tier 2** | `tests/e2e/tier2-boundaries.spec.ts` | Boundary & corner cases (empty states, `ø/å/æ`, rapid toggles, twin-lift separation, `MultiLineString` #24, fallback/500/network abort, invalid query params, viewport extremes, null fields, 0-open & all-open) | F1–F15 |
| **Tier 3** | `tests/e2e/tier3-combinations.spec.ts` | Pairwise & multi-facet cross-feature interactions (Search × Status × Category × Difficulty × Night-skiing, EN/NO & Geo↔Piste state preservation, Refresh preserving state, filtered pin scroll, zoomed selection) | F6, F8–F15 |
| **Tier 4** | `tests/e2e/tier4-scenarios.spec.ts` | >=8 realistic end-to-end skier workflows (Beginner Family, Evening Night-Skiing, Queue-Aware Lift Selection, 3D Geo→Piste Navigation, Norwegian Local Check, Mobile On-Mountain, Offline Fallback & Recovery, Advanced Black/Park Explorer, Edge-Case Verification) | F1–F15 |

---

## 7. Troubleshooting
- **MapLibre WebGL error in headless Linux**: Confirm `--enable-unsafe-swiftshader` and `--use-angle=swiftshader` are active in `playwright.config.ts`.
- **Browser executable not found**: Ensure `PLAYWRIGHT_BROWSERS_PATH=/opt/ms-playwright` is exported; `resolveChromiumExecutable()` handles revision differences automatically.
- **Port 3001 already in use**: Local runs reuse an already healthy server on `127.0.0.1:3001` (`reuseExistingServer: !process.env.CI`). To force a different port/host, pass `E2E_BASE_URL=http://127.0.0.1:<port>`.
- **Inspecting failures**: Check `test-results/` for screenshots, videos, and Playwright traces (`pnpm exec playwright show-trace <trace.zip>`).
