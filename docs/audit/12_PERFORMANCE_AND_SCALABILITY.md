# 12 — Performance and scalability

## Measured from the isolated production build

| Asset | Minified size | Vite gzip |
|---|---:|---:|
| Main JS | 1,661.18 kB | 337.35 kB |
| Guided Tour JS | 57.04 kB | 15.89 kB |
| Main CSS | 165.50 kB | 26.96 kB |
| HTML | 1.06 kB | 0.58 kB |
| JS and CSS total | 1,883.72 kB | 380.20 kB |

Vite transformed 2,033 modules and flagged the main chunk above its 500 kB threshold. These outputs exclude copied public assets and transfer protocols. Runtime load time, Lighthouse scores, frontend memory, backend latency, query plans and load limits were not measured. [Build details](14_TESTING_BUILD_AND_VERIFICATION.md)

## Source-inferred scaling risks

- Public pages and all portal routes share eager imports, so a visitor carries the main app's combined delivery cost. Guided Tour is a working example of deferred delivery. Split by public/portal boundaries and measure parse/transfer costs before pursuing per-component micro-optimizations. [Route imports](../../client/src/routes/AppRoutes.tsx#L1) · [Lazy provider](../../client/src/components/common/guided-tour/GuidedTourProvider.tsx#L1)
- Public raster assets are copied through Vite and external assets use image providers plus Google Fonts. Test actual image byte budgets, layout shifts and caching with authorized access to representative content. Source public asset sizes are reported below. [Vite](../../client/vite.config.ts) · [Hero assets](../../client/src/components/website/home/Hero.tsx#L4) · [Font](../../client/src/index.css#L3)
- Directory and user lists return broad data and filter or map locally. The Corporate navbar repeats a global fetch on route changes. Axios/query-cache installation is not required to eliminate that request. A scoped current-organizational-profile read is the underlying contract need. [Corporate nav](../../client/src/components/corporate/CorporateNavbar.tsx#L56) · [Corporate list](../../server/src/models/superadmin/saCorporateModel.ts#L38) · [History](../../client/src/components/user/UserHistoryCom.tsx#L141)
- ResponsiveTables installs a document-wide child-list MutationObserver and scans marked table rows. Analyze a populated screen with React and browser traces before substituting render-time metadata or limiting observation. Several effect-state lint findings may add render work, but their runtime cost was not measured. [Responsive tables](../../client/src/components/common/ResponsiveTables.tsx#L38) · [Lint](14_TESTING_BUILD_AND_VERIFICATION.md)
- 50 MB parser limits, unpaged list endpoints and bcrypt work create request-pressure risks. pg uses one pool per server process with no source-level pool cap adjustment, timeouts or metrics. Review process concurrency and DB budgets together. [API limits](../../server/src/server.ts#L45) · [Pool config](../../server/src/config/db.ts#L9)
- Owner/time queries lack explicit source indexes, and count/sync/check-before-write paths add DB work and integrity hazards. Obtain isolated EXPLAIN plans and concurrency traces before tuning or caching. Avoid caching the current subscription GET as it modifies state. [Subscriptions](../../server/src/models/user/userSubscriptionModel.ts#L60) · [Dependents](../../server/src/models/user/userDependentModel.ts#L46)

## Measured local static asset sizes

| Asset | Bytes |
|---|---|
| client/public/IndiGo-logo.avif | 16385 |
| client/public/fonts/sfpro.otf | 334728 |
| client/public/home/ecosystem-features/ai-powered.png | 1891632 |
| client/public/home/ecosystem-features/care-for-loved-ones.png | 2169887 |
| client/public/home/ecosystem-features/smart-ring.png | 1956576 |
| client/public/home/hero/1.png | 1974900 |
| client/public/home/hero/2.png | 1793269 |
| client/public/home/hero/3.png | 2348248 |
| client/public/home/hero/4.png | 2057668 |
| client/public/home/hero/5.png | 2096682 |
| client/public/logo-stright.png | 805062 |
| client/public/star-logo.svg | 31131 |
| client/public/web.png | 1461524 |
