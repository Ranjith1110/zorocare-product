# 14 — Testing, build and verification

## Commands and outcomes

Node v24.18.1 and npm 11.16.0. Commands ran against an isolated temp copy of the tracked project with the already installed node_modules. No dependencies were installed or changed. The builds emitted outside the workspace. Client built with a temporary command-level loopback API base and without copied env files.

| Scope | Command | Exit | Observed |
|---|---|---:|---|
| Client ESLint | `npm run lint -- --format json` | 1 | 180 files included, 36 errors and 3 warnings |
| Client app types | `./node_modules/.bin/tsc -p tsconfig.app.json --noEmit --pretty false` | 0 | No diagnostics |
| Client tooling types | `./node_modules/.bin/tsc -p tsconfig.node.json --noEmit --pretty false` | 0 | No diagnostics |
| Client build | `VITE_API_URL=http://127.0.0.1:43879 npm run build` | 0 | Vite 8.2.0, 2,033 modules, one chunk-size warning |
| Server types | `./node_modules/.bin/tsc --noEmit --pretty false` | 0 | No diagnostics |
| Server build | `npm run build` | 0 | Emitted JavaScript via tsc |
| Client and server initial audit | `npm --cache ../npm-audit-cache audit --offline --ignore-scripts --json --registry=https://registry.npmjs.org` | 0 each | Offline zero findings did not establish advisory coverage |
| Client initial online audit | `npm --cache ../npm-live-client audit --ignore-scripts --json --registry=https://registry.npmjs.org --fetch-retries=0 --fetch-timeout=8000` | 1 | DNS failure in sandbox |
| Server initial online audit | `npm --cache ../npm-live-server audit --ignore-scripts --json --registry=https://registry.npmjs.org --fetch-retries=0 --fetch-timeout=8000` | 1 | DNS failure in sandbox |
| Client public-registry retry | `npm --cache ../npm-registry-client audit --ignore-scripts --json --registry=https://registry.npmjs.org --fetch-retries=0 --fetch-timeout=12000` | 1 | Public advisory result, 17 affected package entries |
| Server public-registry retry | `npm --cache ../npm-registry-server audit --ignore-scripts --json --registry=https://registry.npmjs.org --fetch-retries=0 --fetch-timeout=12000` | 1 | Public advisory result, 2 affected package entries |
| Frontend browser matrix | `node /tmp/zorocare-audit-runs/browser.mjs` | 0 on intercepted-assets run | 147 renders across 42 routes and nine widths, 0 document overflow, 0 page exceptions |
| Browser UI interactions | `node /tmp/zorocare-audit-runs/interactions.mjs` | 0 | Confirmed More open/Escape, consultation ArrowRight, Admin redirect and theme initialization |
| Browser Guided Tour | `node /tmp/zorocare-audit-runs/tour.mjs` | 0 | At 390 px verified intro, first advance, skip persistence and reopen from More in dark/reduced-motion mode |

The initial local preview attempt hit sandbox loopback restrictions and a Chrome DNS failure. Browser verification recovered using request interception for every local resource and blocking all non-local requests, with deterministic empty API fixtures. The initial More assertion used the trigger label rather than the dialog label and was corrected to Menu. The final interaction pass used the catalog Manage button. Role flags and profiles were synthetic browser fixtures. Authentication, signed sessions, production API behavior, checkout, database-backed workflows and real user records were outside the run. [Browser matrix and UX findings](10_UI_UX_RESPONSIVE_AUDIT.md)

There were zero tracked frontend or backend unit/integration test suites found and zero test cases executed. Pass/fail/skip totals for automated application tests are unavailable without suites. No database operation or server startup was performed. The server's package scripts and configuration contain no separate test or lint command.

## Build output

The main JS entry was 1,661.18 kB (337.35 kB gzip), guide JS 57.04 kB (15.89 kB gzip), CSS 165.50 kB (26.96 kB gzip) and HTML 1.06 kB (0.58 kB gzip). Main JS exceeds Vite's 500 kB post-minification advisory threshold. Frontend and backend emitted successfully. The sizes come from the Vite build reporter. Network transfer was not measured. [Performance](12_PERFORMANCE_AND_SCALABILITY.md)

## ESLint diagnostics

| Rule | Count |
|---|---|
| react-hooks/set-state-in-effect | 27 |
| @typescript-eslint/no-explicit-any | 7 |
| react-hooks/exhaustive-deps | 3 |
| react-hooks/purity | 2 |

| Severity | Rule | Source | Diagnostic |
|---|---|---|---|
| Error | react-hooks/set-state-in-effect | [client/src/components/admin/AdminCorporateHubCom.tsx:145](../../client/src/components/admin/AdminCorporateHubCom.tsx#L145) | Error: Calling setState synchronously within an effect can trigger cascading renders |
| Error | react-hooks/set-state-in-effect | [client/src/components/admin/AdminInsuranceHubCom.tsx:122](../../client/src/components/admin/AdminInsuranceHubCom.tsx#L122) | Error: Calling setState synchronously within an effect can trigger cascading renders |
| Error | react-hooks/set-state-in-effect | [client/src/components/admin/AdminNavbar.tsx:39](../../client/src/components/admin/AdminNavbar.tsx#L39) | Error: Calling setState synchronously within an effect can trigger cascading renders |
| Error | react-hooks/set-state-in-effect | [client/src/components/admin/AdminNavbar.tsx:107](../../client/src/components/admin/AdminNavbar.tsx#L107) | Error: Calling setState synchronously within an effect can trigger cascading renders |
| Error | react-hooks/set-state-in-effect | [client/src/components/admin/AdminUserHubCom.tsx:123](../../client/src/components/admin/AdminUserHubCom.tsx#L123) | Error: Calling setState synchronously within an effect can trigger cascading renders |
| Error | react-hooks/set-state-in-effect | [client/src/components/corporate/CorporateNavbar.tsx:54](../../client/src/components/corporate/CorporateNavbar.tsx#L54) | Error: Calling setState synchronously within an effect can trigger cascading renders |
| Warning | react-hooks/exhaustive-deps | [client/src/components/corporate/CorporateNavbar.tsx:113](../../client/src/components/corporate/CorporateNavbar.tsx#L113) | React Hook useEffect has a missing dependency: 'allNavLinks'. Either include it or remove the dependency array. |
| Error | react-hooks/set-state-in-effect | [client/src/components/corporate/CorporateNavbar.tsx:134](../../client/src/components/corporate/CorporateNavbar.tsx#L134) | Error: Calling setState synchronously within an effect can trigger cascading renders |
| Error | react-hooks/set-state-in-effect | [client/src/components/insurance/InsuranceNavbar.tsx:51](../../client/src/components/insurance/InsuranceNavbar.tsx#L51) | Error: Calling setState synchronously within an effect can trigger cascading renders |
| Warning | react-hooks/exhaustive-deps | [client/src/components/insurance/InsuranceNavbar.tsx:85](../../client/src/components/insurance/InsuranceNavbar.tsx#L85) | React Hook useEffect has a missing dependency: 'allNavLinks'. Either include it or remove the dependency array. |
| Error | react-hooks/set-state-in-effect | [client/src/components/insurance/InsuranceNavbar.tsx:106](../../client/src/components/insurance/InsuranceNavbar.tsx#L106) | Error: Calling setState synchronously within an effect can trigger cascading renders |
| Error | react-hooks/set-state-in-effect | [client/src/components/superadmin/SuperAdminAdministrationCom.tsx:135](../../client/src/components/superadmin/SuperAdminAdministrationCom.tsx#L135) | Error: Calling setState synchronously within an effect can trigger cascading renders |
| Error | @typescript-eslint/no-explicit-any | [client/src/components/superadmin/SuperAdminAdministrationCom.tsx:285](../../client/src/components/superadmin/SuperAdminAdministrationCom.tsx#L285) | Unexpected any. Specify a different type. |
| Error | react-hooks/set-state-in-effect | [client/src/components/superadmin/SuperAdminCorporateHubCom.tsx:139](../../client/src/components/superadmin/SuperAdminCorporateHubCom.tsx#L139) | Error: Calling setState synchronously within an effect can trigger cascading renders |
| Error | react-hooks/set-state-in-effect | [client/src/components/superadmin/SuperAdminInsuranceHubCom.tsx:116](../../client/src/components/superadmin/SuperAdminInsuranceHubCom.tsx#L116) | Error: Calling setState synchronously within an effect can trigger cascading renders |
| Error | react-hooks/set-state-in-effect | [client/src/components/superadmin/SuperAdminNavbar.tsx:49](../../client/src/components/superadmin/SuperAdminNavbar.tsx#L49) | Error: Calling setState synchronously within an effect can trigger cascading renders |
| Error | react-hooks/set-state-in-effect | [client/src/components/superadmin/SuperAdminUserHubCom.tsx:122](../../client/src/components/superadmin/SuperAdminUserHubCom.tsx#L122) | Error: Calling setState synchronously within an effect can trigger cascading renders |
| Error | react-hooks/set-state-in-effect | [client/src/components/user/TeleConsultationFlowModal.tsx:170](../../client/src/components/user/TeleConsultationFlowModal.tsx#L170) | Error: Calling setState synchronously within an effect can trigger cascading renders |
| Error | react-hooks/set-state-in-effect | [client/src/components/user/UserDashboardCom.tsx:70](../../client/src/components/user/UserDashboardCom.tsx#L70) | Error: Calling setState synchronously within an effect can trigger cascading renders |
| Error | @typescript-eslint/no-explicit-any | [client/src/components/user/UserDependentsCom.tsx:86](../../client/src/components/user/UserDependentsCom.tsx#L86) | Unexpected any. Specify a different type. |
| Error | react-hooks/set-state-in-effect | [client/src/components/user/UserDependentsCom.tsx:112](../../client/src/components/user/UserDependentsCom.tsx#L112) | Error: Calling setState synchronously within an effect can trigger cascading renders |
| Error | react-hooks/set-state-in-effect | [client/src/components/user/UserHistoryCom.tsx:135](../../client/src/components/user/UserHistoryCom.tsx#L135) | Error: Calling setState synchronously within an effect can trigger cascading renders |
| Error | @typescript-eslint/no-explicit-any | [client/src/components/user/UserHistoryCom.tsx:159](../../client/src/components/user/UserHistoryCom.tsx#L159) | Unexpected any. Specify a different type. |
| Error | @typescript-eslint/no-explicit-any | [client/src/components/user/UserHistoryCom.tsx:197](../../client/src/components/user/UserHistoryCom.tsx#L197) | Unexpected any. Specify a different type. |
| Error | react-hooks/set-state-in-effect | [client/src/components/user/UserHistoryCom.tsx:213](../../client/src/components/user/UserHistoryCom.tsx#L213) | Error: Calling setState synchronously within an effect can trigger cascading renders |
| Error | react-hooks/purity | [client/src/components/user/UserHistoryCom.tsx:306](../../client/src/components/user/UserHistoryCom.tsx#L306) | Error: Cannot call impure function during render |
| Error | react-hooks/set-state-in-effect | [client/src/components/user/UserNavbar.tsx:62](../../client/src/components/user/UserNavbar.tsx#L62) | Error: Calling setState synchronously within an effect can trigger cascading renders |
| Warning | react-hooks/exhaustive-deps | [client/src/components/user/UserNavbar.tsx:91](../../client/src/components/user/UserNavbar.tsx#L91) | React Hook useEffect has a missing dependency: 'allNavLinks'. Either include it or remove the dependency array. |
| Error | react-hooks/set-state-in-effect | [client/src/components/user/UserNavbar.tsx:112](../../client/src/components/user/UserNavbar.tsx#L112) | Error: Calling setState synchronously within an effect can trigger cascading renders |
| Error | react-hooks/set-state-in-effect | [client/src/components/user/UserServicesCom.tsx:511](../../client/src/components/user/UserServicesCom.tsx#L511) | Error: Calling setState synchronously within an effect can trigger cascading renders |
| Error | react-hooks/purity | [client/src/components/user/UserServicesCom.tsx:599](../../client/src/components/user/UserServicesCom.tsx#L599) | Error: Cannot call impure function during render |
| Error | react-hooks/set-state-in-effect | [client/src/components/user/UserSmartRingCom.tsx:66](../../client/src/components/user/UserSmartRingCom.tsx#L66) | Error: Calling setState synchronously within an effect can trigger cascading renders |
| Error | react-hooks/set-state-in-effect | [client/src/components/user/UserSubscriptionCom.tsx:311](../../client/src/components/user/UserSubscriptionCom.tsx#L311) | Error: Calling setState synchronously within an effect can trigger cascading renders |
| Error | react-hooks/set-state-in-effect | [client/src/pages/auth/AdminLogin.tsx:22](../../client/src/pages/auth/AdminLogin.tsx#L22) | Error: Calling setState synchronously within an effect can trigger cascading renders |
| Error | @typescript-eslint/no-explicit-any | [client/src/pages/auth/AdminLogin.tsx:87](../../client/src/pages/auth/AdminLogin.tsx#L87) | Unexpected any. Specify a different type. |
| Error | react-hooks/set-state-in-effect | [client/src/pages/auth/CommonLogin.tsx:27](../../client/src/pages/auth/CommonLogin.tsx#L27) | Error: Calling setState synchronously within an effect can trigger cascading renders |
| Error | @typescript-eslint/no-explicit-any | [client/src/pages/auth/CommonLogin.tsx:128](../../client/src/pages/auth/CommonLogin.tsx#L128) | Unexpected any. Specify a different type. |
| Error | react-hooks/set-state-in-effect | [client/src/pages/auth/SuperAdminLogin.tsx:23](../../client/src/pages/auth/SuperAdminLogin.tsx#L23) | Error: Calling setState synchronously within an effect can trigger cascading renders |
| Error | @typescript-eslint/no-explicit-any | [client/src/pages/auth/SuperAdminLogin.tsx:81](../../client/src/pages/auth/SuperAdminLogin.tsx#L81) | Unexpected any. Specify a different type. |

## Public registry advisory results

Client: **17** affected package entries (1 critical, 6 high, 10 moderate). Server: **2** (1 high, 1 moderate). npm groups direct and transitive packages, so these entries are not counts of unique vulnerabilities. Build-time and production paths require separate reachability analysis. The server parser is directly relevant to registered middleware. No fixes were applied. Links below came from the public registry audit response.

| Project | Package | Locked | Registry severity | Direct | Advisory sources or dependency |
|---|---|---|---|---|---|
| client | @eslint/config-array | 0.23.5 | moderate | no | minimatch |
| client | @typescript-eslint/eslint-plugin | 8.66.0 | moderate | no | @typescript-eslint/type-utils, @typescript-eslint/utils |
| client | @typescript-eslint/parser | 8.66.0 | moderate | no | @typescript-eslint/typescript-estree |
| client | @typescript-eslint/type-utils | 8.66.0 | moderate | no | @typescript-eslint/typescript-estree, @typescript-eslint/utils |
| client | @typescript-eslint/typescript-estree | 8.66.0 | moderate | no | minimatch |
| client | @typescript-eslint/utils | 8.66.0 | moderate | no | @typescript-eslint/typescript-estree |
| client | brace-expansion | 5.0.9 | high | no | [GHSA-q2hr-2g5m-vwhr](https://github.com/advisories/GHSA-q2hr-2g5m-vwhr), [GHSA-qhr7-859c-m2p7](https://github.com/advisories/GHSA-qhr7-859c-m2p7), [GHSA-6j4f-fj2g-mc7p](https://github.com/advisories/GHSA-6j4f-fj2g-mc7p) |
| client | cross-spawn | 7.0.6 | critical | no | [GHSA-ghv9-86vm-4v8m](https://github.com/advisories/GHSA-ghv9-86vm-4v8m), [GHSA-m6qr-m48x-3xhh](https://github.com/advisories/GHSA-m6qr-m48x-3xhh), [GHSA-w3gc-668g-rf8f](https://github.com/advisories/GHSA-w3gc-668g-rf8f) |
| client | eslint | 10.8.0 | moderate | yes | minimatch |
| client | minimatch | 10.2.6 | moderate | no | [GHSA-g3hv-75wg-m249](https://github.com/advisories/GHSA-g3hv-75wg-m249), [GHSA-c859-jr93-m5j4](https://github.com/advisories/GHSA-c859-jr93-m5j4) |
| client | nanoid | 3.3.17 | high | no | [GHSA-2v37-7h3g-55p8](https://github.com/advisories/GHSA-2v37-7h3g-55p8) |
| client | react-router | 7.18.2 | high | no | [GHSA-2rq8-3rm6-2w8f](https://github.com/advisories/GHSA-2rq8-3rm6-2w8f), [GHSA-qhgm-jj2j-75wj](https://github.com/advisories/GHSA-qhgm-jj2j-75wj), [GHSA-mjj8-rxh9-q8f5](https://github.com/advisories/GHSA-mjj8-rxh9-q8f5), [GHSA-7m2v-44vx-v55w](https://github.com/advisories/GHSA-7m2v-44vx-v55w), [GHSA-x8j4-g9rr-8j87](https://github.com/advisories/GHSA-x8j4-g9rr-8j87), [GHSA-8wpx-2pj4-ggvx](https://github.com/advisories/GHSA-8wpx-2pj4-ggvx) |
| client | react-router-dom | 7.18.2 | moderate | yes | react-router |
| client | source-map-js | 1.2.1 | high | no | [GHSA-68fv-2mgg-jv7q](https://github.com/advisories/GHSA-68fv-2mgg-jv7q) |
| client | typescript-eslint | 8.66.0 | moderate | yes | @typescript-eslint/eslint-plugin, @typescript-eslint/parser, @typescript-eslint/typescript-estree, @typescript-eslint/utils |
| client | vite | 8.2.0 | high | yes | [GHSA-698v-4r3x-3vcv](https://github.com/advisories/GHSA-698v-4r3x-3vcv), [GHSA-r825-w8mm-5pxw](https://github.com/advisories/GHSA-r825-w8mm-5pxw), [GHSA-587h-7wmj-h5pm](https://github.com/advisories/GHSA-587h-7wmj-h5pm), [GHSA-9jrq-w75r-8gcw](https://github.com/advisories/GHSA-9jrq-w75r-8gcw), [GHSA-rq7h-c2jc-7f22](https://github.com/advisories/GHSA-rq7h-c2jc-7f22), [GHSA-vfpm-58rq-9qcg](https://github.com/advisories/GHSA-vfpm-58rq-9qcg) |
| client | zod | 4.4.3 | high | no | [GHSA-mrhx-c7xc-m3w5](https://github.com/advisories/GHSA-mrhx-c7xc-m3w5) |
| server | body-parser | 2.3.0 | high | no | [GHSA-27r3-jxmh-p828](https://github.com/advisories/GHSA-27r3-jxmh-p828) |
| server | qs | 6.16.0 | moderate | no | [GHSA-6pq8-jhm2-2vcw](https://github.com/advisories/GHSA-6pq8-jhm2-2vcw) |
