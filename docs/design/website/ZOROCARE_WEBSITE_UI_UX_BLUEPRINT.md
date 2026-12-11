# ZoroCare Public Website — UI/UX Blueprint

Based on: `ZOROCARE_ZOHO_HEALTHCARE_DESIGN_RESEARCH.md` (reference measurements) and `ZOROCARE_WEBSITE_IMAGE_REQUIREMENTS.md` (assets).
Scope: **public website only**. Dashboards, backend, database and authentication are out of scope and must not change.

Tags: **[M]** measured on the reference page, **[E]** estimated from reference screenshots, **[Z]** existing ZoroCare value (read from the repo), **[R]** recommended for implementation.

Nothing here is marketing copy. Where text is needed it is marked **"approved copy required"**.

---

## 1. Preservation requirements (must hold after the redesign)

* Routes stay as they are [Z]: `/`, `/about`, `/service`, `/family-care`, `/smart-ring`, `/packages`, `/contact`, `/login`, plus all portal routes.
* Navbar links stay: Home, About Us, Services, Family Care, Smart Ring, Packages, Contact Us, and the Login button to `/login`.
* The contact form, login flows and every dashboard entry point keep working.
* The theme system (Light / Dark / System, `--zc-*` tokens) keeps working on public pages.
* No new framework, CMS, component library, animation library or backend service.
* The Guided Tour targets (`data-tour`) are dashboard-only and are not touched.

---

## 2. Final landing page section order

| # | Section | Reference counterpart | Background |
|---|---|---|---|
| 0 | Header (single sticky bar) | Product header | transparent on `--zc-brand-soft` → solid white on scroll |
| 1 | Hero | Hero | `--zc-brand-soft` (#F4EFFC) |
| 2 | What ZoroCare brings together (4 cards) | Outcomes | `--zc-ink` (#16002C) |
| 3 | Who it is for (tabs) | Solutions | `--zc-brand-soft` |
| 4 | Family Care and Smart Ring (two large panels) | ABDM compliance layout (not the compliance content) | `--zc-ink` |
| 5 | Services overview (4 cards) | Developers | `--zc-brand-soft` |
| 6 | How ZoroCare works (4 steps) | How it connects | `--zc-ink` |
| 7 | Contact enquiry card | Early access form | white |
| 8 | Footer | Footer | `--zc-ink` or `#1B1B1F` |

Rhythm is the same as the reference: light, dark, light, dark, light, dark, white, dark.
**Not carried over** (no verified content): statistics, partner logos, testimonials, ratings, health-tips article grid. The existing versions of these on the current site are listed in the research report §20 and must be removed or replaced by approved content.

---

## 3. Header specification

| Property | Value |
|---|---|
| Structure | One bar inside `<header>`, containing a real `<nav aria-label="Primary">` |
| Height | 68 px ≥ 768 px; 56 px below [M reference, R] |
| Container | `max-w-7xl mx-auto px-[18px] lg:px-16` |
| Left | Logo (BRAND-01), 40 px high, links to `/` |
| Right (desktop) | Nav links (15 px, weight 500) with 24 px gaps, then the Login button |
| Login button | 40 px high, 10 px radius, 15 px weight 600, padding 8 / 20, background `--zc-primary`, white text [R] |
| Active link | `--zc-primary` text with a 2 px underline offset 6 px (the reference uses a blue underline on the open menu item) |
| Background | Transparent over the hero; once `scrollY > 8`, solid `--zc-surface` with `0 1px 0 rgba(27,31,35,.04), 0 4px 12px rgba(27,31,35,.04)` (reference hairline shadow [M]) |
| Position | `position: sticky; top: 0; z-index: 100`. The current navbar is already sticky (`z-50`) but is a floating rounded card inside `px-4 md:px-8 lg:px-12` [Z]; the redesign makes it a full-width bar like the reference |
| Mobile | Existing top-right hamburger [Z]; opens a full-width sheet with the same links; 44 px minimum targets; Login button last; body scroll locked while open; Escape and link click close it |
| Optional announcement bar | 40 px, only if ZoroCare supplies approved text; hides when scrolling like the reference promo bar |
| Do not | Add Products / Solutions / Resources menus, a search field, or a three-tier header |

---

## 4. Hero specification

```
Section        : bg --zc-brand-soft, padding-top 64–76 px (desktop) / 28–40 px (mobile), padding-bottom 64 px
Container      : max-w-7xl, content centred
Eyebrow        : none
H1             : max-w-[835px] centred, two lines
                 line 1 = highlighted phrase (brand gradient, solid fallback #5301AB)
                 line 2 = neutral (--zc-text)
Lead           : max-w-[890px], 18 px → 20 px, --zc-text-muted, approved copy required
Buttons        : primary (Login / Sign up → /login) + secondary (Explore Services → /service), centred, gap 16 px
Diagram        : HERO-01, 810 × 452, centred, 56 px below buttons, bottom 25 % overlapped by the next section
Chips          : 6 pill chips at fixed anchor points on the diagram (HERO-02…07)
Value strip    : 3 items on a brand-gradient rounded bar (≈ 1026 × 115, radius 20) overlapping the hero and section 2 — approved copy required; omit the strip if ZoroCare has no three verified statements
```

Typography [R]: H1 `27 / 32 px` mobile, `30 / 36` at 768, `34 / 41` at 1024, `42 / 50` from 1280, weight 800, letter-spacing −0.02 em.
Tablet: same stack; diagram scales to the container width. Mobile: diagram arcs hidden, chips form a wrapping row of small pills, buttons full width, 52 px high.

The hero must not include the current site's counters, rating line or avatar stack (unverified).

---

## 5. Section-specific layouts

### 5.1 What ZoroCare brings together (dark, 4 cards)
* Layout: left column text (≈ 400 px), right 2×2 card grid (cards ≈ 340 px wide). Below 1280 px: text above, 2-column grid; ≤ 640 px: one column.
* Left: eyebrow pill, H2 (compact size 25 → 32 px), lead, optional two-item legend.
* Card: solid `--zc-surface-2` dark variant (e.g. `#22192C` [Z] dark token) with 1 px border `rgba(255,255,255,.12)`, radius 16 px, padding 24–28 px, **no backdrop blur**; 44 px icon tile (OUT-01…04), H3 18–20 px weight 600, body 15–16 px, max 3 lines.
* Candidate topics, taken from services the product really has [Z] (wording needs approval): instant doctor consultation; ordering medicines; booking health checkups; care and wellness programs.

### 5.2 Who it is for (tabs)
* Header row: eyebrow, H2 large (28 → 44 px) with highlight on the first phrase, short lead on the right (≥ 1024 px).
* Segmented tab control, 60 px high container, radius 12, padding 4, tabs 50 px high, radius 9, active fill `--zc-primary` with white text, colour transition 250 ms; real `role="tablist"`, arrow-key navigation.
* Tabs (portals that exist in the product [Z]; text needs approval): **Individuals and families**, **Corporates**, **Insurance partners**. If ZoroCare prefers service-based tabs instead (Consult / Medicines and diagnostics / Programs), the layout is unchanged.
* Panel: text left (H3 24 → 32 px, body 16–18 px, one text link with arrow), stage right (SOL-01…03 on a dark rounded stage, radius 24–32 px, 663 × 450). Stacks at < 1024 px with the stage below the text.
* Links go only to existing routes (`/service`, `/packages`, `/contact`, `/login`).

### 5.3 Family Care and Smart Ring (dark, two large panels)
* Two stacked panels, each full container width, radius 24 px, solid dark fill with 1 px border, padding 48–72 px (desktop) / 24 px (mobile).
* Panel: small label ("Family Care" / "Smart Ring"), H3 24 → 30 px, paragraph (approved copy), a callout with a 3 px accent left border (optional), a text link to `/family-care` or `/smart-ring`, and the panel image (FAM-01 / SMR-01, 560 × 320) on the right; stacks below text on mobile.
* This is a **layout** borrowed from the reference compliance section. No compliance, certification or regulatory claim appears.

### 5.4 Services overview (light, 4 cards)
* Header: centred eyebrow, H2 large, lead (max 804 px).
* Cards: 4 up ≥ 1280, 2×2 at 768–1279, 1 column below. White, 1 px border `--zc-border`, radius 14 px, no shadow (or `0 1px 2px` at most), top illustration 378 × 180 (SRV-01…04), padding 24 px, H3 20–22 px weight 700, body 15–16 px, optional text link.
* Groupings (all ten services are named, none invented):
  1. Instant Doctor Consultation + Order Medicine
  2. Health Checkup Booking + Care Program + Wellness Program
  3. Ambulance Services + Dental Care + Eye Care + Optical Services
  4. NRI Services
* The page must link to `/service` for the full list.

### 5.5 How ZoroCare works (dark, 4 steps)
* Centred eyebrow and H2; four columns (292 px each) with a badge (STP-01…04), label "STEP 01…04" (uppercase, tracking 0.1 em, each in its own hue), H3 20 px, body 16 px (max 230 px wide), connectors (STP-C1…C3).
* Below 1024 px: 2×2; below 640 px: single column, connectors hidden, steps separated by 32 px.
* Step wording must follow the real product flow (account → choose a service → request or book → follow it in the dashboard) and needs approval.

### 5.6 Contact enquiry card (white)
* Outer card radius 24 px, background `--zc-brand-soft`, 1 px border, padding 40–74 px; left headline (compact H2) and lead; right a white form card (radius 16–20 px, padding 32–40 px) reusing the **existing** contact form component and its validation [Z]. No captcha or email-only form is invented.
* The submit button follows the global button spec.

### 5.7 Footer
See §3 of the research report. Rows: logo and short description; link columns (existing); contact row (existing email; phone only after confirmation); social icons (only verified accounts); legal row (only existing pages: Privacy, Terms, Cookie pages must be created by ZoroCare first); copyright. Background `--zc-ink`.

---

## 6. Content hierarchy and service presentation

* **Level 1:** one H1 on the page (hero).
* **Level 2:** one H2 per section (§2 order).
* **Level 3:** card and panel titles.
* Each section answers one question: what it is (hero), why (cards), for whom (tabs), extras (panels), what services (cards), how it works (steps), how to reach us (form).
* Service names are used exactly as ZoroCare names them: Instant Doctor Consultation, Order Medicine, Health Checkup Booking, Care Program, Wellness Program, Ambulance Services, NRI Services, Dental Care, Eye Care, Optical Services.
* Every claim, number, benefit sentence, tab text and step text is **"approved ZoroCare content required"**. Do not carry over: 1M+ consultations, 2000+ doctors, 500+ partner hospitals, 98 % happy families, 4.8/5 reviews, named hospital or lab logos, named testimonials, "Trusted by 1M+ families".
* The existing service list on the current page (Pharmacy, Diagnostics, Home Healthcare, Elder Care, Mental Wellness, Nutrition & Wellness, Chronic Care, Insurance Support, Emergency Care) does not match the confirmed ten services and must be reviewed with ZoroCare before reuse.

---

## 7. Image placeholders

Use the `ImagePlaceholder` component for every slot in `ZOROCARE_WEBSITE_IMAGE_REQUIREMENTS.md` (38 assets, all Pending). It reserves the box with `aspect-ratio` and explicit width and height, prints the purpose, size, format and filename, and switches to the real file when it exists. Sizes: hero diagram 810 × 452, stage 663 × 450, panel 560 × 320, card 378 × 180, icons 24 / 40 / 44 / 90 px.

---

## 8. Typography specification (DM Sans, existing [Z])

| Element | Mobile | ≥ 768 | ≥ 1024 | ≥ 1280 | Weight | Line height | Letter spacing |
|---|---|---|---|---|---|---|---|
| H1 | 27 | 30 | 34 | 42 | 800 | 1.2 | −0.02 em |
| H2 large | 28 | 32 | 38 | 44 | 800 | 1.2 | −0.02 em |
| H2 compact | 25 | 28 | 30 | 32 | 800 | 1.25 | −0.02 em |
| H3 panel | 24 | 26 | 28 | 30 | 700 | 1.2 | −0.01 em |
| H3 card | 18 | 19 | 20 | 20–22 | 600–700 | 1.25 | −0.01 em |
| Lead | 16 | 17 | 18 | 18–20 | 400 | 1.6 | 0 |
| Body | 15 | 15 | 16 | 16 | 400 | 1.55 | 0 |
| Caption | 12 | 12 | 12 | 12 | 400 | 1.4 | 0 |
| Nav | 15 | 15 | 15 | 15 | 500 | 1.2 | 0 |
| Button | 15 | 16 | 16 | 16 | 600 | 1 | 0 |

Weight 800 exists in DM Sans (variable 100–1000 [Z]); the Google Fonts import already loads the full range. Use `font-display: swap` (the import already does) and keep one family.
Gradient headline text: `bg-clip-text text-transparent` with a solid-colour fallback via `@supports` and a high-contrast mode override.

---

## 9. Container, grid and spacing specification

```
Outer gutter        : 18 px (< 1024) → 64 px (≥ 1024)      [M reference: 18 / 63–64]
Content max width   : 1280 px (max-w-7xl)                   [M reference]
Section padding Y   : 64 px mobile · 96 px ≥ 768 · 120 px ≥ 1280      [R] (reference 120–180 px is looser)
Header→content      : 32 / 48 / 56 px
Eyebrow→H2          : 12 / 12 / 16 px
H2→lead             : 16 / 16 / 20 px
Lead→buttons        : 24 / 28 / 32 px
Card gap            : 16 / 24 / 32–40 px
Card padding        : 20 / 24 / 28–32 px
Radii               : buttons 10 · tabs 12 container / 9 tab · cards 14–16 · panels 24 · stage 24–32
```

---

## 10. Colour usage (existing tokens only)

| Role | Token |
|---|---|
| Primary action | `--zc-primary` #5301AB (hover `--zc-primary-hover` #43008A) |
| Secondary action | outline `--zc-primary` on light; white outline on dark |
| Page background | `--zc-surface` |
| Alternate section | `--zc-brand-soft` #F4EFFC |
| Dark section | `--zc-ink` #16002C |
| Heading / body | `--zc-text` #182230 / `--zc-text-muted` #475569 |
| Borders | `--zc-border` |
| Accent | `--zc-accent` #FD5800, highlights and gradient end-stop only; never as a white-text button fill (≈ 3.2:1, my calculation) |

Dark theme: the public pages already read the `--zc-*` dark values [Z] (e.g. canvas `#100C16`, surface `#191320`); section alternation in dark mode should alternate between `--zc-bg` and `--zc-surface` instead of light and ink. Re-read exact token values from `client/src/index.css` during implementation; no new brand colours.

---

## 11. Reusable component architecture (fit to the existing repo)

The repo already has `client/src/components/website/{Navbar,Footer,home,about,contact,family-care,smart-ring,packages,service}` [Z]. Do not reorganise it. Add only:

```text
components/website/
├── shared/
│   ├── SectionContainer.tsx     max-w-7xl wrapper + gutters + optional bg tone (light | brand-soft | ink)
│   ├── SectionHeading.tsx       eyebrow + H2 (with highlight) + lead
│   ├── SectionEyebrow.tsx
│   ├── WebsiteButton.tsx        primary | secondary | outline | link, 2 sizes
│   ├── ImagePlaceholder.tsx     aspect-ratio box with spec text, swaps to real file
│   ├── SegmentedTabs.tsx        accessible tablist/tabpanel
│   ├── FeatureCard.tsx          dark and light variants
│   └── Reveal.tsx               IntersectionObserver fade-up, respects reduced motion
└── home/                        replace the bodies of Hero, Services, EcosystemFeatures and add
                                 AudienceTabs, FeaturePanels, ServiceOverview, HowItWorks, ContactCta
```

Existing `Navbar.tsx` and `Footer.tsx` are restyled in place. `Index.tsx` composes the new order. Inner pages (About, Service, Packages…) are not part of this phase unless ZoroCare asks.

---

## 12. Layouts by breakpoint

| Breakpoint | Behaviour |
|---|---|
| Desktop ≥ 1280 | Wrapper 1280 + 64 px gutters; hero diagram 810 wide; split sections text + visual; 4-up cards; 4-column steps |
| Laptop 1024–1279 | Gutter 64; hero H1 34 px; split sections stack text over visual or keep two columns when width permits; cards 2×2 |
| Tablet 768–1023 | Gutter 18; the reference has no hamburger at 768, but ZoroCare's existing navbar switches to its hamburger below 1024 px (`lg:hidden`, confirmed in `Navbar.tsx` [Z]) and that stays; cards 2 columns; steps 2×2 |
| Mobile 320–767 | Single column; buttons full width; diagram arcs hidden; connectors hidden; footer stacked |

Verify at 1920, 1440, 1280, 1024, 768, 430, 390, 375 and 320 px with no horizontal overflow (the reference showed none at those widths).

---

## 13. Animation specification

* **Reveal:** `Reveal` wrapper, opacity 0 → 1, translateY 16 px → 0, 450 ms, `cubic-bezier(.2,.7,.2,1)`, triggered once at 15 % visibility; stagger 60 ms for card groups (max 4).
* **Hover:** buttons 150 ms background/translate −1 px; cards border colour 200 ms; links underline 150 ms.
* **Tabs:** 250 ms colour/background (reference [M]); panel swaps with a 200 ms opacity crossfade.
* **Nav:** 200 ms background and shadow change on scroll.
* **Optional:** a travelling dot on the step connectors (reference uses a 4 s intro and a 5.2 s loop [M]); skip if time-constrained.
* **Reduced motion:** all of the above become instant.
* No GSAP, Lenis or Framer Motion. CSS plus one hook.

---

## 14. Technical implementation approach

* Stack: React, TypeScript, Vite, Tailwind CSS (versions to be re-read from `client/package.json` at implementation) [Z].
* Tailwind: use the semantic tokens already mapped in `@theme` (`bg-surface`, `text-fg-muted`, `border-line`, `bg-primary`, `bg-brand-soft`, `bg-ink`). Add a small set of CSS variables only for new measures (e.g. `--site-gutter`).
* Fluid type via utility classes (`text-[27px] md:text-[30px] lg:text-[34px] xl:text-[42px]`), no JS.
* Static assets under `client/public/…` as in the image requirements document; `<img width height loading="lazy" decoding="async">` except the hero image.
* All CTA targets are existing routes.
* Keep dark mode working through the existing tokens.
* Remove third-party image URLs (Unsplash, pravatar) from the redesigned sections once approved images exist.

---

## 15. Accessibility requirements

* One H1, ordered headings, a real `<nav>`, a skip link (as in the reference).
* Tabs follow the ARIA tabs pattern (reference does not [M]).
* Hit areas ≥ 44 px (header button gets padding to reach it).
* Focus: 2 px `--zc-primary` outline with 2 px offset on every interactive element; on dark sections a white outline.
* Contrast ≥ 4.5:1 for text; test the gradient headline stops on both backgrounds; do not put white text on `#FD5800`.
* Decorative images `alt=""`; meaningful images descriptive alt (see the image document).
* `prefers-reduced-motion` honoured.
* No claim of WCAG conformance until tested with keyboard and screen reader.

---

## 16. Performance requirements

* Hero diagram is SVG (≤ 60 KB); no hero raster larger than 150 KB.
* Lazy-load every image below the first screen; reserve boxes with `aspect-ratio` (no layout shift).
* One font family, already loaded; no extra font files; confirm whether `sfpro.otf` is used and drop it if not.
* No animation library; reveal uses one shared observer.
* Total images per page budget ≈ 700 KB.
* Measure with Lighthouse after implementation; no figures exist in this phase.

---

## 17. Wireframes

### 17.1 Desktop (1440 px)

```
┌──────────────────────────────────────────────────────────────────────────────┐
│ [Logo]        Home  About  Services  Family Care  Smart Ring  Packages  Contact   [Login] │  header 68 px, sticky
├──────────────────────────────────────────────────────────────────────────────┤
│                              bg: brand-soft                                  │
│                    Highlighted phrase.            (gradient)                 │  H1 42/50
│                    Neutral second line.                                      │
│              Lead paragraph (approved copy), max 890 px                      │
│                  [ Login / Sign up ]  [ Explore Services ]                   │  56 px
│                                                                              │
│        ╭──────── HERO-01 ecosystem diagram 810 × 452 ────────╮               │
│   (Consult)  (Medicine)    · · ·  centre mark  · · ·   (Checkup) (Programs)  │
│   (Ambulance)                                           (NRI)                │
│   ┌────────────── value strip (3 items, ≈1026 × 115) ──────────────┐         │
├───┴──────────────────────────────────────────────────────────────────┴───────┤
│ bg: ink (dark)                                                               │
│ [Eyebrow]                      ┌────────────┐ ┌────────────┐                 │
│ H2 compact                     │ icon 44    │ │ icon 44    │                 │
│ Lead text                      │ H3 / body  │ │ H3 / body  │                 │
│                                └────────────┘ └────────────┘                 │
│                                ┌────────────┐ ┌────────────┐                 │
│                                │ icon 44    │ │ icon 44    │                 │
│                                └────────────┘ └────────────┘                 │
├──────────────────────────────────────────────────────────────────────────────┤
│ bg: brand-soft                                                               │
│ [Eyebrow]  H2 large (highlight)                    Lead (right)              │
│        ┌──[ Individuals ][ Corporates ][ Insurance ]──┐   tabs 712 × 60       │
│  H3 / body / link →                 ┌───────────────────────────┐            │
│                                     │  SOL stage 663 × 450      │            │
│                                     └───────────────────────────┘            │
├──────────────────────────────────────────────────────────────────────────────┤
│ bg: ink                                                                      │
│ ┌─ Panel: Family Care ──────────────────────────────────────────────────┐    │
│ │ label · H3 · text · link →                       [FAM-01 560 × 320]   │    │
│ └───────────────────────────────────────────────────────────────────────┘    │
│ ┌─ Panel: Smart Ring ───────────────────────────────────────────────────┐    │
│ │ label · H3 · text · link →                       [SMR-01 560 × 320]   │    │
│ └───────────────────────────────────────────────────────────────────────┘    │
├──────────────────────────────────────────────────────────────────────────────┤
│ bg: brand-soft     [Eyebrow] H2 large · lead                                 │
│ ┌ SRV-01 ┐ ┌ SRV-02 ┐ ┌ SRV-03 ┐ ┌ SRV-04 ┐   each 378 × 180 image + text    │
├──────────────────────────────────────────────────────────────────────────────┤
│ bg: ink            [Eyebrow] How ZoroCare works                              │
│   (1) ─ ─ ─ (2) ─ ─ ─ (3) ─ ─ ─ (4)     badges 90 px, connectors            │
│   STEP 01 …           labels, H3, 2-line body                                │
├──────────────────────────────────────────────────────────────────────────────┤
│ bg: white   ┌ brand-soft card ──────────────────────────────────────────┐   │
│             │ H2 compact · lead          ┌ existing contact form ┐      │   │
│             └────────────────────────────┴───────────────────────┴──────┘   │
├──────────────────────────────────────────────────────────────────────────────┤
│ footer (ink): logo + links  |  contact row  |  social (verified only)        │
│               legal row (existing pages)  |  copyright                       │
└──────────────────────────────────────────────────────────────────────────────┘
```

### 17.2 Mobile (390 px)

```
┌────────────────────────┐
│ [Logo]            [☰]  │ 56 px sticky
├────────────────────────┤
│  Highlighted phrase.   │ H1 27/32
│  Neutral second line.  │
│  Lead (16 px)          │
│  [ Login / Sign up ]   │ full width, 52 px
│  [ Explore Services ]  │
│  ( chips: wrap row )   │
│  value strip stacked   │
├────────────────────────┤ dark
│ [Eyebrow] H2 · lead    │
│ [card] [card] [card]   │ one column, 16 px gap
│ [card]                 │
├────────────────────────┤ light
│ H2 · lead              │
│ [ tabs (scroll-x) ]    │
│ H3 · text · link       │
│ [stage 663×450 scaled] │
├────────────────────────┤ dark
│ Panel Family Care      │
│  text · link · image   │
│ Panel Smart Ring       │
├────────────────────────┤ light
│ service card ×4 stacked│
├────────────────────────┤ dark
│ steps ×4 stacked       │ connectors hidden
├────────────────────────┤ white
│ contact card + form    │
├────────────────────────┤
│ footer stacked         │
└────────────────────────┘
```

---

## 18. Design token specification

| Token | Value | Provenance |
|---|---|---|
| Content max width | 1280 px | Measured from the reference |
| Gutter | 18 px < 1024; 64 px ≥ 1024 | Measured from the reference (18 and 63–64) |
| Section padding Y | 64 / 96 / 120 px | Recommended (reference 120–180 px, reduced) |
| Header height | 68 px / 56 px | Measured (68) and recommended (56 matches the reference mobile product header) |
| Header shadow | `0 1px 0 rgba(27,31,35,.04)` + soft layer | Measured (first layer) |
| H1 sizes | 27 / 30 / 34 / 42 px | Measured from the reference |
| H2 sizes | 28–44 large, 25–32 compact | Recommended (reference uses 32, 37.7, 45, 49) |
| Letter spacing | −0.02 em | Recommended (reference −0.021 em on H2, −0.067 em on H1) |
| Font family | DM Sans, weights 400–800 | Existing ZoroCare |
| Button radius | 10 px | Measured (10; reference also 9 and 5) |
| Button heights | 56 / 52 / 40 px | Measured (57 / 52 / 45 / 35), rounded |
| Tab control | 60 px high, radius 12, tabs 50 px radius 9, 250 ms | Measured |
| Eyebrow pill | 34 px high, radius 7, 1 px border | Measured |
| Card radius | 14–16 px (cards), 24 px (panels), 24–32 px (stage) | Reference panel 32, form wrapper 28, card ≈ 14 (estimated); recommended slightly smaller |
| Card border | 1 px `--zc-border` | Existing tokens |
| Shadow | none or 0 1px 2px; stage `0 24px 50px rgba(83,1,171,.15)` | Reference stage shadow measured (`rgba(123,144,221,.15)`), colour adapted |
| Image aspect ratios | 1.79:1 hero, 1.47:1 stage, 7:4 panel, 2.1:1 card, 1:1 icons | Measured / estimated from reference containers |
| Breakpoints | 640, 768, 1024, 1280 (Tailwind defaults) | Existing Tailwind; reference changes occur between 430–768 and 768–1024 |
| Animation | reveal 450 ms, hover 150–200 ms, tabs 250 ms, nav 200 ms | Tabs measured; others recommended |
| Colours | tokens in §10 | Existing ZoroCare |

---

## 19. Implementation complexity and phasing

| Phase | Work | Size |
|---|---|---|
| 1 | Shared primitives (`SectionContainer`, `SectionHeading`, `WebsiteButton`, `ImagePlaceholder`, `SegmentedTabs`, `Reveal`) and Navbar/Footer restyle | Medium |
| 2 | Hero and Section 2 | Medium |
| 3 | Tabs, panels, service cards | Medium |
| 4 | Steps, contact card, dark-mode pass, responsive pass at 9 widths | Medium |
| 5 | Replace placeholders as assets arrive | Low, no layout change |

Overall: moderate, front-end only, no backend.

---

## 20. Outstanding items before implementation

**Content** (approved ZoroCare content required): hero headline, lead and the three strip statements; four benefit cards; tab names and texts; panel texts; service-group card texts; four step texts; contact card text; footer phone, social links, legal pages (Privacy, Terms, Cookie) and any announcement text.
**Decisions:** keep or remove each existing claim listed in the research report §20; whether to keep tabs by audience or by service group; whether the optional announcement bar and value strip are used.
**Assets:** all 38 images in the image requirements document.
**Confirm during implementation:** installed versions of React, Vite and Tailwind; actual dark-theme behaviour of public pages; use and licence of `sfpro.otf` and `IndiGo-logo.avif`.

---

## 21. Research sufficiency

The reference research is detailed enough to start implementation of Sections 0–2, 5.4–5.7 and the shared components. Items that still need a decision or data are the approved content and the assets above; two reference details remain unmeasured (card radius and padding in the dark cards, scroll-reveal timing), and the values given here for them are recommendations.
