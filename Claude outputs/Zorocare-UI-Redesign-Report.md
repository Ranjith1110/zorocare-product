# ZoroCare: UI/UX Redesign Implementation Report

Scope: `client/` only. Nothing under `server/` was modified. Nothing was committed or pushed.
Date: 2026-12-03

## 1. Summary
- The client now has a token-based design system with Light, Dark and System themes.
- Typography is DM Sans everywhere.
- Radii, padding and shadows are more compact. Gradients and glass blur have been removed from portal UI.
- Modals are accessible and open as bottom sheets on phones.
- Mobile/tablet fixes: 2-up KPI grids, a 2-up service grid, overflow fixes and scrollable tables.
- The theme control sits inside each existing navbar's profile menu and mobile drawer.
- Every portal page was restyled. Most of the restyling came from a reviewed class-name codemod (presentation tokens only); targeted hand edits covered the User dashboard, the modals, KPI grids, pagination rows and the Smart Ring page.

### Second pass (after the spec was re-sent)
This pass covered the parts of the spec the first pass only partly met. It changed 35 files: 34 modified and 1 new.
- **User portal heroes:** the large purple banners on Dashboard, History, Services, Dependents, Subscription and Smart Ring are now neutral cards. They use a surface background, a 1px border, `rounded-xl` and compact padding, with dark text and the orange CTA kept. The Smart Ring device card is unchanged.
- **Dashboard cards:** the purple "Alex Chen" card on the Super Admin and Admin dashboards is now a neutral card. It is still static template content and is listed in §11.
- **Mobile card tables:** the new `components/common/ResponsiveTables.tsx` copies each column header into its cells as a `data-label`. Below 640px, CSS turns every row of a `table[data-zc-stack]` into a labelled card. This covers 16 record tables: the user, corporate, insurance-broker and clinic hubs, the administration table, and the history and user-management tables. Desktop and tablet still show the normal table. Columns, actions and data are unchanged.
- **Font weights:** `font-extrabold` and `font-black` are now `font-bold` in 17 portal and auth files. The navbars and website were left alone.
- **Charts in dark mode:** SVG strokes and fills that used hard-coded brand hex values now use `var(--zc-primary)`, `var(--zc-accent)` and `var(--zc-surface)`, so charts follow the theme (12 files).
- **Dark mode polish:** dark scrollbars, and browser autofill no longer shows white input boxes.
- **QA at all 15 widths:**
  - Light mode: 480 screenshots (15 widths × 32 portal pages).
  - Dark mode: 96 full-page screenshots at 375, 820 and 1440px.
  - Public and auth pages: 140 screenshots at 7 widths in both themes.
  - Final build: 152 more screenshots at 320, 390, 820 and 1440px in both themes.
  - Every run had 0 horizontal overflow and 0 page errors.
- **Checks, re-run on the final build:**
  - `tsc -b` passes and `vite build` succeeds.
  - Lint shows 175 errors and 3 warnings, identical per file and per rule to the baseline.
  - The theme, modal and logout interaction tests pass.
- **Write-back:**
  - Before writing, the source hash on your machine matched the first-pass hash (`0b7f7349…`).
  - After writing the 35 files, it matched the tested build (`49ff1b2a…`).
  - `server/` shows no changes.

Screenshots: `Pass2-User-Hero-Before-After.png`, `Pass2-User-Mobile-Before-After.png`, `Pass2-Mobile-Table-Cards.png`.

## 2. How it was done
1. Recorded a baseline in a cloud copy of `client/`: build, tsc, lint, and screenshots of every navbar and dashboard.
2. Built the token layer (`index.css`) and the theme runtime (`components/common/theme.ts`).
3. Ran a class-name-only codemod (hex → semantic tokens, radius/padding/shadow/size normalisation, `dvh`) and reviewed the diff for non-presentation changes.
4. Made hand edits for navbars (theme control and accessibility), modals, User portal, KPI grids, overflow fixes and sample-data labelling.
5. Ran Playwright QA at 320–2560 px in light and dark, plus interaction tests.
6. Ran lint, tsc and build, then compared lint per file and per rule against the baseline.
7. Verified that the source hash on your machine matched the staged snapshot. Then wrote the 114 files back and re-verified the hash: identical to the tested build.

## 3. Modified files (109)
- **Core**
  - `client/index.html`: viewport-fit, theme-color, and a script that applies the theme before first paint.
  - `src/index.css`: tokens, themes, base styles, modal and sheet CSS, reduced motion.
  - `src/main.tsx`: `initTheme()`.
  - `src/App.tsx`: mounts `ModalA11y` and `KeyboardActivation`.
- **Layouts (5):** Admin, Corporate, Insurance, SuperAdmin, User. Only `bg-canvas` and `min-h-dvh` changed; `<Outlet/>` and `max-w-[1600px]` are unchanged.
- **Navbars (5 portal + website):** see §6.
- **Common:** Button, Input (password toggle is now a real `<button>` with aria-label/aria-pressed), Select, ToggleSwitch.
- **Auth:** CommonLogin, AdminLogin, SuperAdminLogin. Only change: `localStorage.clear()` → `clearLocalStoragePreservingTheme()`, plus token classes.
- **Super Admin:** 9 components and 10 detailed-services components.
- **Admin:** 9 components and 10 detailed-services components.
- **Insurance:** 8 components and 5 other-services components.
- **Corporate:** 7 components and 5 other-services components.
- **User:** Dashboard, Dependents, History, Services, SmartRing, Subscription, TeleConsultationFlowModal, and the navbar.
- **Website:** 23 section components, Navbar and Footer.

## 4. New files (6, all in `components/common/`)
| File | Why it is needed |
|---|---|
| `theme.ts` | Stores the theme preference under the dedicated key `zorocare_theme`. Applies it, follows the OS in System mode, and provides `clearLocalStoragePreservingTheme()` for the login screens. |
| `ThemeSelector.tsx` | The Light / Dark / System radio group placed inside the existing profile menu and mobile drawer. |
| `ModalA11y.tsx` | Global accessibility layer for the existing modals (`role="dialog"`): focus moves in on open and is restored on close, Tab is trapped, and Escape triggers the modal's own close button (`data-zc-close`), so the existing handlers run. Also locks background scroll. |
| `KeyboardActivation.tsx` | Enter/Space activation for clickable cards marked `role="button" tabIndex={0}`. Forwards to their existing `onClick`. |
| `SampleDataBadge.tsx` | A "Sample" label for widgets that show hard-coded figures (see §11). |
| `ResponsiveTables.tsx` (second pass) | Adds a `data-label` to the cells of tables marked `data-zc-stack`, so those tables can show as labelled cards on phones. It changes presentation only. |

Not created: PageHeader, Card, StatCard, Tabs, EmptyState, LoadingSkeleton, SearchInput. The token and codemod approach restyled the existing markup in place, so nothing used them, and unused components would only add code. They are a reasonable next step if you want to consolidate the markup.

## 5. Design system
- **Tokens (Tailwind v4 `@theme inline`):**
  - `canvas`, `surface`, `surface-2`, `elevated`
  - `line`, `line-strong`
  - `fg`, `fg-muted`, `fg-subtle`
  - `primary`, `primary-hover`, `brand` (brand text), `brand-soft`
  - `accent`, `accent-hover`, `accent-soft`
  - `ink`, `overlay`
  - `success`, `warning`, `danger`, `info`
- **Palettes:** your suggested Light and Dark values. Brand stays #5301AB / #43008A / #FD5800 / #16002C in light. In dark, primary is #8050d4, hover #9062df and brand text #c4a5ff.
- **Dark mode for existing utilities:** inside `.dark`, the gray/slate and colour palettes are remapped. Tints (50–300) become low-alpha washes over the surface, and text shades (600–900) lighten. Existing `text-gray-900`, `bg-emerald-50` and similar classes therefore adapt without per-class `dark:` variants.
- **Codemod rules (class tokens only):**
  - About 1,700 hard-coded hex classes → tokens.
  - `bg-white` → `bg-surface`.
  - `rounded-2xl/3xl/[2rem]/[2.5rem]` → `rounded-xl` (12px).
  - `p-10/12` → `p-6/8`.
  - `text-[7–10px]` → `text-[11px]`.
  - Heavy custom shadows → `shadow-xs`/`md`.
  - `backdrop-blur-*` removed.
  - Brand gradients flattened to solid. Image-legibility gradients were kept.
  - Decorative blur blobs removed from portals.
  - `h-screen` → `h-dvh`.
  - Portal page titles capped at 28px.
- **Typography:** DM Sans for body and headings. SF Pro `@font-face` removed. `public/fonts/sfpro.otf` is now unused; I couldn't delete it because file deletion isn't permitted here, so delete it if you like.
- **Motion:** the previously inert `animate-in` now does an opacity-only fade. A transform would have broken fixed modals, which I caught in testing. Everything respects `prefers-reduced-motion`.
- **Forms:** 16px input text on phones to prevent iOS focus-zoom, and a visible `:focus-visible` ring.

## 6. Navbar preservation
- Layout, order, logo, dropdowns, active pill, mobile drawer pattern and permission filtering are unchanged. There is no sidebar and no bottom nav.
- Changes made, all within the allowed list:
  - **Theme control:** Appearance selector added inside the profile dropdown and the mobile drawer footer. The Super Admin dropdown was widened from w-48 to w-56 to fit it.
  - **Overflow:** the right-hand container changed from `overflow-hidden` to `min-w-0`. The old `overflow-hidden` clipped the profile dropdown so it never appeared; my baseline capture shows it missing. It now opens.
  - **Accessibility:** aria-labels on the Notifications, Account menu (with aria-expanded and haspopup), Open/Close menu and Logout buttons.
  - **Mobile:** the drawer uses `h-dvh` with a safe-area bottom inset.
  - **Dark mode:** a rounded logo edge in dark mode, and colour tokens.
- Evidence: `Navbar-Before-After.png` shows all 5 portals at desktop and mobile: before, after light, after dark.

## 7. User portal (special attention)
- **Dashboard:**
  - A compact hero.
  - The service grid is 2-up on phones with shorter images; descriptions are hidden under `sm`.
  - The health-score widget stacks below 400px.
  - Static widgets carry a "Sample" label.
- **Smart Ring:** a "Sample" label plus a note that live ring sync isn't connected. The page previously said "Real-time biometric insights" over hard-coded values.
- **Modals:** all modals (Add/Edit Dependent, Crop Photo, TeleConsultation flow, Paid booking, Unpaid confirmation, Add Insurance, Details, Plan details, Report preview, Ring connect, Size guide) are bottom sheets on phones and close with Escape.

## 8. Other portals
- Super Admin, Admin, Insurance and Corporate all have token styling and dark mode.
- KPI grids are 2-up from 360px (1-up below that).
- Tables scroll horizontally inside their card with a visible scrollbar. I didn't convert tables to mobile card lists, because that would mean restructuring the markup per table.
- Pagination rows wrap on phones.
- Share-credential modals are accessible (see §7).

## 9. Auth and website
- **Auth:** the password show/hide is now an accessible button. Handlers, redirects, the session-conflict flow and the force-logout behaviour are unchanged, apart from preserving the theme key.
- **Website:** content, pricing and links are unchanged; colours are tokens, so it works in dark mode. The dark hero ambient blobs on the website were kept as a marketing visual.

## 10. Theme persistence: verified by test
- Set Dark, then logged in through the real form (login cleared storage): still Dark, `zorocare_theme=dark`, and auth keys set as before.
- Changed the theme from the profile menu: Light and System both applied, and System survived a reload.
- Logged out via the Admin navbar: redirected to `/admin-login` and the theme was kept.

## 11. Static/mock content (preserved, not altered)
- The User dashboard's "Health at a Glance" (12/8/82), Upcoming Booking (Dr. Priya Sharma), Health Reminders and Health Score are hard-coded. They are now labelled "Sample".
- Smart Ring metrics are hard-coded; also labelled.
- The Super Admin and Admin dashboards contain template content ("Welcome in, Nixtio", "Alex Chen", employees/hirings). It is left as is but should be replaced with real data.
- Pagination text such as "Showing 1 to 8 of 1,248" on the Insurance and Corporate pages is static.

## 12. Corporate navbar broken links (documented, not fixed)
- `/corporate/wellness-services`, `/corporate/care-programs` and `/corporate/dental` have no routes in `AppRoutes.tsx`, so they fall through.
- No pages were invented. Fix by adding routes or removing the links.

## 13. Test environment
- Linux cloud container, fresh `npm ci`, Vite 8 production build served locally, and Google Chrome via Playwright.
- API calls to `localhost:5000` were answered by Playwright route fixtures in the test harness only. The fixtures are not in the app code, no real backend was called, and no real records were used.
- Logins went through the real login UI. ProtectedRoute was not bypassed.

## 14. Viewports and themes
| Run | Result |
|---|---|
| 32 portal pages × desktop/tablet/mobile × light/dark | 192 screenshots, 0 horizontal overflow, 0 page errors |
| 10 public/auth pages × 3 widths × 2 themes | 60 screenshots, 0 overflow, 0 errors |
| All portal pages at 320 / 768 / 1024 / 1280 / 1920 / 2560 (light) | 0 overflow after fixes; 5 overflows at 320px found and fixed, re-verified at 320 and 360 |
| Public pages at 320 / 768 / 1024 / 2560 (dark) | 0 overflow |

## 15. Overflow issues found and fixed
- **Pre-existing, at 390px:** pagination rows on Insurance and Corporate User Management and History.
- **At 320px:** KPI tiles (now 1-up below 360px) and the User health-score row.
- **Global rule:** grid children now get `min-width: 0`.

## 16. Interaction tests
- Modal: focus moves into the dialog, Escape closes it, and the sheet sits at the bottom with full width on a 390px viewport.
- Profile menu theme switch and mobile drawer: both pass (see §10 and `Mobile-Sheet-and-Theme-Menu.png`).

## 17. Two regressions I introduced and fixed during QA
1. The new `animate-in` used `transform`, which made page wrappers the containing block for fixed modals: the sheet rendered off-screen. Fixed by making the animation opacity-only.
2. The fill-mode kept a stacking context that hid the modal backdrop. Fixed with `backwards` fill.

## 18. Build
- `vite build` passes, before and after.
- The chunk-size warning (>500 kB) existed before. JS is 2,094 → 2,073 kB and CSS 149 → 146 kB.

## 19. Type check
- `tsc -b` passes, before and after.

## 20. Lint
- Baseline and after are both **175 errors and 3 warnings**.
- A per-file, per-rule comparison shows zero added and zero removed findings.
- All of these are pre-existing:
  - 100 `react-hooks/static-components` (in the detailed-services files)
  - 38 `no-explicit-any`
  - 20 `set-state-in-effect`
  - 8 `immutability`
  - 7 `unused-vars`
  - 3 `exhaustive-deps`
  - 2 `purity`

## 21. Diff review
- I scanned every changed line that isn't a class or ARIA change. What remains:
  - token strings inside class-name maps
  - the Input password-toggle element change
  - the login `clear()` helper
  - imports and mounting of the new common components
- No `fetch`, endpoint, payload, navigate target, permission or storage-key logic changed. No route paths changed.

## 22. Backend
- `git diff -- server` is empty. No API contracts, auth, permissions, subscription calculations or booking flows were touched.

## 23. Write-back integrity
- Before writing, the hash of your client source matched the staged snapshot.
- After writing, the hash matches the tested build exactly (`0b7f7349…`).
- Git shows 109 modified and 5 new files. The existing untracked `Claude outputs/` folder was left alone.

## 24. Known limitations
- External images (Unsplash, pravatar) were blocked in the test sandbox, so image areas appear as alt text in the screenshots. They load normally with internet access.
- GSAP entrance animations on the website were captured mid-animation in some screenshots.
- Tables are scroll containers, not card lists.
- Not tested: a screen reader, real iOS/Android devices or Safari, and a contrast checker. Contrast was chosen against WCAG AA targets but not measured on every view.

## 25. Deferred backend and security issues (from the audit, unchanged)
- Flag-based client route protection.
- Tokens are stored in both localStorage and sessionStorage.
- Server-side permission enforcement.
- Rate limiting.
- Secrets handling.
- These need backend work and were out of scope.

## 26. Accessibility summary
- Focus rings, a dialog role with focus management and Escape, keyboard-activatable cards.
- Labelled icon buttons and a radio-group theme control.
- Text of 11px or more and 40px touch targets on the common Button.
- Reduced-motion support.

## 27. Your next steps
1. Run `npm install` (no dependency changes) and `npm run dev`.
2. Check the pages against your real backend data.
3. Delete `public/fonts/sfpro.otf` if you no longer need it.
4. Decide what to do with the corporate broken links (§12).
5. Commit when you're satisfied.

## 28. Readiness
These are frontend presentation improvements and are not a claim of production readiness. The backend and security items in §25, the static content in §11, and real-device testing are still outstanding.
