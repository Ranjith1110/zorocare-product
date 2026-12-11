# ZoroCare Website — Image and Visual Asset Requirements

Companion to `ZOROCARE_ZOHO_HEALTHCARE_DESIGN_RESEARCH.md` and `ZOROCARE_WEBSITE_UI_UX_BLUEPRINT.md`.
Scope: the future **public website** redesign only. No dashboards.

Rules followed
* No Zoho image, logo or illustration is to be downloaded or reused. Zoho's visuals are original SVG diagrams and UI illustrations; ZoroCare needs its own.
* No AI-generated or stock images are specified as permanent assets.
* **Every asset is Pending.** The repository already holds some images (listed in §5), but none has been verified as approved ZoroCare property, so none is marked Done.
* Evidence tags: **[M]** measured on the reference page, **[E]** estimated from a reference screenshot, **[R]** recommended for ZoroCare.

Total: **38 assets** (32 required, 5 conditional on ZoroCare supplying verified social accounts, 1 optional).

---

## 1. How the sizes were derived

| ZoroCare asset | Reference container it is modelled on |
|---|---|
| Hero ecosystem diagram | Outer arc SVG 820×458 natural, displayed 809×452 [M] |
| Solutions stage screens | SVG 646×438 natural, displayed 663×450 [M] |
| Service card illustrations | Developer-section card top panels about 378×180 [E] |
| Outcome icons | 44×44 SVG tiles [M] |
| Step icons and connectors | ~90 px circles [E]; connector SVGs 291×76, 291×76, 251×46 [M] |
| Feature panel illustrations | Illustrated mini-UI inside the two dark panels, about 560×180 and 1047×178 [E]; ZoroCare uses one taller panel image (560×320) because its panels hold a product image, not a mini diagram [R] |
| Logo | Product logo link 178×44 [M] |

Retina rule used: source dimensions are **2× the display size** for raster assets; vector assets are drawn at display size.

---

## 2. Image specification table

| Image ID | Section | Image purpose | Display size | Recommended source size | Aspect ratio | Format | File size (max) | Filename |
|---|---|---|---|---|---|---|---|---|
| BRAND-01 | Header, footer | ZoroCare logo, for light backgrounds | height 40 px (width per logo) | vector | per logo | SVG (+ PNG 2×, height 80 px, fallback) | 20 KB | `zorocare-logo-light.svg` |
| BRAND-02 | Footer, dark sections | ZoroCare logo, for dark backgrounds | height 40 px | vector | per logo | SVG | 20 KB | `zorocare-logo-dark.svg` |
| HERO-01 | Hero | Ecosystem diagram with dashed arcs and centre mark | 810 × 452 px | vector, drawn at 810 × 452 (WebP fallback 1620 × 904) | ≈ 1.79:1 | SVG (WebP fallback) | SVG 60 KB / WebP 120 KB | `zorocare-hero-ecosystem.svg` |
| HERO-02 | Hero chip | Icon: Instant Doctor Consultation | 24 × 24 px | vector | 1:1 | SVG | 3 KB | `chip-consultation.svg` |
| HERO-03 | Hero chip | Icon: Order Medicine | 24 × 24 px | vector | 1:1 | SVG | 3 KB | `chip-medicine.svg` |
| HERO-04 | Hero chip | Icon: Health Checkup Booking | 24 × 24 px | vector | 1:1 | SVG | 3 KB | `chip-checkup.svg` |
| HERO-05 | Hero chip | Icon: Care and Wellness Programs | 24 × 24 px | vector | 1:1 | SVG | 3 KB | `chip-programs.svg` |
| HERO-06 | Hero chip | Icon: Ambulance Services | 24 × 24 px | vector | 1:1 | SVG | 3 KB | `chip-ambulance.svg` |
| HERO-07 | Hero chip | Icon: NRI Services | 24 × 24 px | vector | 1:1 | SVG | 3 KB | `chip-nri.svg` |
| HERO-08 | Hero value strip | Icon 1 (approved value proposition) | 40 × 40 px | vector | 1:1 | SVG | 4 KB | `strip-1.svg` |
| HERO-09 | Hero value strip | Icon 2 | 40 × 40 px | vector | 1:1 | SVG | 4 KB | `strip-2.svg` |
| HERO-10 | Hero value strip | Icon 3 | 40 × 40 px | vector | 1:1 | SVG | 4 KB | `strip-3.svg` |
| OUT-01 | Outcomes (dark) | Card icon 1 | 44 × 44 px | vector | 1:1 | SVG | 4 KB | `outcome-1.svg` |
| OUT-02 | Outcomes | Card icon 2 | 44 × 44 px | vector | 1:1 | SVG | 4 KB | `outcome-2.svg` |
| OUT-03 | Outcomes | Card icon 3 | 44 × 44 px | vector | 1:1 | SVG | 4 KB | `outcome-3.svg` |
| OUT-04 | Outcomes | Card icon 4 | 44 × 44 px | vector | 1:1 | SVG | 4 KB | `outcome-4.svg` |
| SOL-01 | Audience tabs, panel 1 | Product stage screen | 663 × 450 px | 1326 × 900 px | ≈ 1.47:1 | WebP (SVG if drawn) | 180 KB | `solutions-individuals.webp` |
| SOL-02 | Audience tabs, panel 2 | Product stage screen | 663 × 450 px | 1326 × 900 px | ≈ 1.47:1 | WebP | 180 KB | `solutions-corporates.webp` |
| SOL-03 | Audience tabs, panel 3 | Product stage screen | 663 × 450 px | 1326 × 900 px | ≈ 1.47:1 | WebP | 180 KB | `solutions-insurance.webp` |
| FAM-01 | Family Care panel | Panel illustration | 560 × 320 px | 1120 × 640 px | 7:4 | WebP | 150 KB | `panel-family-care.webp` |
| SMR-01 | Smart Ring panel | Panel illustration | 560 × 320 px | 1120 × 640 px | 7:4 | WebP | 150 KB | `panel-smart-ring.webp` |
| SRV-01 | Service overview card 1 | Card illustration | 378 × 180 px | 756 × 360 px | 2.1:1 | SVG (WebP 756 × 360 alt) | SVG 40 KB / WebP 60 KB | `service-consult-medicine.svg` |
| SRV-02 | Service overview card 2 | Card illustration | 378 × 180 px | 756 × 360 px | 2.1:1 | SVG / WebP | same | `service-checkups-programs.svg` |
| SRV-03 | Service overview card 3 | Card illustration | 378 × 180 px | 756 × 360 px | 2.1:1 | SVG / WebP | same | `service-emergency-specialty.svg` |
| SRV-04 | Service overview card 4 | Card illustration | 378 × 180 px | 756 × 360 px | 2.1:1 | SVG / WebP | same | `service-nri.svg` |
| STP-01 | How it works | Step 1 icon circle | 90 × 90 px | vector | 1:1 | SVG | 6 KB | `step-1.svg` |
| STP-02 | How it works | Step 2 icon circle | 90 × 90 px | vector | 1:1 | SVG | 6 KB | `step-2.svg` |
| STP-03 | How it works | Step 3 icon circle | 90 × 90 px | vector | 1:1 | SVG | 6 KB | `step-3.svg` |
| STP-04 | How it works | Step 4 icon circle | 90 × 90 px | vector | 1:1 | SVG | 6 KB | `step-4.svg` |
| STP-C1 | How it works | Connector 1 → 2 | 287 × 75 px | vector | ≈ 3.8:1 | SVG | 3 KB | `connector-1.svg` |
| STP-C2 | How it works | Connector 2 → 3 | 287 × 75 px | vector | ≈ 3.8:1 | SVG | 3 KB | `connector-2.svg` |
| STP-C3 | How it works | Connector 3 → 4 | 248 × 46 px | vector | ≈ 5.4:1 | SVG | 3 KB | `connector-3.svg` |
| SOC-01 | Footer | LinkedIn icon (conditional) | 28 × 28 px | vector | 1:1 | SVG | 2 KB | `social-linkedin.svg` |
| SOC-02 | Footer | Instagram icon (conditional) | 28 × 28 px | vector | 1:1 | SVG | 2 KB | `social-instagram.svg` |
| SOC-03 | Footer | Facebook icon (conditional) | 28 × 28 px | vector | 1:1 | SVG | 2 KB | `social-facebook.svg` |
| SOC-04 | Footer | X icon (conditional) | 28 × 28 px | vector | 1:1 | SVG | 2 KB | `social-x.svg` |
| SOC-05 | Footer | YouTube icon (conditional) | 28 × 28 px | vector | 1:1 | SVG | 2 KB | `social-youtube.svg` |
| OG-01 | Site metadata | Social share image (optional; not observed on the reference) | not displayed | 1200 × 630 px | 1.91:1 | WebP or PNG | 200 KB | `zorocare-og.png` |

Counts: HERO 10, OUT 4, SOL 3, FAM/SMR 2, SRV 4, STP 7, BRAND 2, SOC 5, OG 1 = **38**.

### Format and file-size guidance [R]
* **SVG** for diagrams, icons, connectors and card illustrations created in ZoroCare's own vector style. Run through SVGO; no embedded raster.
* **WebP** (quality 80–85) for product screens and panel images. AVIF is acceptable as a progressive enhancement; keep WebP as the baseline.
* **PNG** only for screenshots that need hard UI edges or a transparent background that SVG cannot carry.
* Budget for any single page's images: about 700 KB, with the hero diagram under 150 KB. UI screenshots must stay legible at 100 % (do not compress below readable text).
* No video is required by this design.

---

## 3. Per-asset detail

Fields common to all rows: **Status = Pending**. Crop-safe = the area that must contain essential content; keep 5 % margin from each edge.

| ID | Visual concept | Background / transparency | Crop-safe area | Desktop → Mobile behaviour | Alternative text |
|---|---|---|---|---|---|
| BRAND-01/02 | The existing ZoroCare logo in a single-colour-friendly vector | Transparent | whole mark | Same height 40 px (desktop) / 32 px (mobile) | "ZoroCare" |
| HERO-01 | Half-circle of dashed arcs around a centre ZoroCare mark, a vertical divider, and slots where the six chips sit. Flat, two-colour line style in ZoroCare purple and a neutral line grey | Transparent (sits on `--zc-brand-soft`) | central 70 % | 810 px wide; scales to 100 % width ≤ 1024 px; arcs hidden ≤ 640 px (chips remain as a row) | "Diagram of ZoroCare services connected around one platform" |
| HERO-02…07 | Simple outline icon per service, same stroke weight (1.75 px), 24 px grid | Transparent | 20 × 20 inner | Unchanged | Decorative (`alt=""`); the chip text carries the name |
| HERO-08…10 | Outline icon matching the approved value statement | Transparent | 32 × 32 inner | 3 across → stacked at ≤ 640 px | Decorative |
| OUT-01…04 | Filled icon in a rounded-square tile, one icon per approved benefit | Tile is part of the SVG (violet gradient is optional, solid acceptable) | 28 × 28 inner | Unchanged | Decorative |
| SOL-01 | A **real ZoroCare screen** (User Dashboard: Services page) shown in a browser/phone frame, with no real patient data | Opaque, rendered on a dark gradient stage by CSS | whole screen | Right of text at ≥ 1024; below text at smaller widths, full width | "ZoroCare user dashboard showing available healthcare services" |
| SOL-02 | A real screen from the Corporate portal (no real company data) | same | same | same | "ZoroCare corporate dashboard overview" |
| SOL-03 | A real screen from the Insurance portal (no real data) | same | same | same | "ZoroCare insurance partner dashboard overview" |
| FAM-01 | Family Care page: a family-members list UI with generic placeholder names | Opaque | whole | Right of text ≥ 1024; stacked below | "ZoroCare Family Care dependents view" |
| SMR-01 | Smart Ring page: a ring-data UI screen | Opaque | whole | same | "ZoroCare Smart Ring health data view" |
| SRV-01…04 | A simple original illustration for each service group (consultation + medicine; checkup + programs; ambulance + dental + eye + optical; NRI). Flat vector, two to three brand colours, no photographs | Own background tint (brand-soft) | central 80 % | 4-up ≥ 1280, 2×2 at 768–1279, 1 column below | Descriptive, e.g. "Illustration of an online doctor consultation and a medicine order" |
| STP-01…04 | Round gradient badge with a white glyph and a partial orbit arc; four different hues drawn from the ZoroCare palette | Transparent | whole circle | 4 across ≥ 1024, 2×2 at 640–1023, stacked below | Decorative |
| STP-C1…C3 | Dashed curved lines between step badges; hidden at stacked widths | Transparent | whole | Hidden ≤ 1023 px | Decorative |
| SOC-01…05 | Standard brand glyphs, monochrome white | Transparent | whole | Unchanged | "ZoroCare on LinkedIn" etc. (**only if the real account exists**) |
| OG-01 | Logo plus short tagline on brand ink background | Opaque | central 80 % | n/a | "ZoroCare — digital healthcare" (confirm tagline) |

All SOL and FAM/SMR/product images must be captured from the real application with **synthetic data only**.

---

## 4. Placeholder strategy

Goal: the layout must not change when real images arrive. Each slot is rendered through one `ImagePlaceholder` component that:
* reserves the exact box with CSS `aspect-ratio` and explicit `width`/`height` (no layout shift);
* shows a neutral tile (`--zc-surface-2`, 1 px dashed `--zc-border`) with centred text in the required format;
* is replaced automatically when the file exists at the path (the component renders an `<img>` and falls back to the placeholder on error).

Placeholder text format:

```
Image required: <purpose>
Size: <display W × H>  (source <source W × H>)
Aspect ratio: <ratio>   Format: <format>
Filename: <filename>
```

Example for the hero diagram:

```
Image required: ZoroCare Hero Ecosystem Diagram
Size: 810 × 452 px  (source 1620 × 904 px if raster)
Aspect ratio: ≈ 1.79:1   Format: SVG (WebP fallback)
Filename: zorocare-hero-ecosystem.svg
```

For icons (24–90 px) the placeholder is a plain neutral circle or rounded square of the exact size with the ID as a tooltip; the full text version is only used for boxes at least 200 px wide.

---

## 5. Existing assets found (read-only) — none verified

Located in `client/public/` [Z]:

| File | Observation | Status |
|---|---|---|
| `logo-stright.png`, `star-logo.svg` | Likely ZoroCare brand files; need confirmation and an SVG master | Pending |
| `home/hero/1.png … 5.png` | Hero imagery of unknown origin | Pending |
| `home/ecosystem-features/ai-powered.png`, `smart-ring.png`, `care-for-loved-ones.png` | Feature imagery of unknown origin | Pending |
| `web.png` | Unknown | Pending |
| `IndiGo-logo.avif` | A third-party airline logo; purpose unknown, should not ship on the public site without a reason | Pending (review) |
| `fonts/sfpro.otf` | Apple's SF Pro; licence for web use must be checked | Pending (review) |

The code also loads photographs from Unsplash and avatars from `i.pravatar.cc`; these are not ZoroCare assets (see the research report §20).

---

## 6. Recommended directory structure

The repository already uses `client/public/home/<section>/…`, with root-level brand files [Z]. Extend that convention instead of creating a new tree (directories are **not** created in this phase):

```text
client/public/
├── brand/                    zorocare-logo-light.svg, zorocare-logo-dark.svg, zorocare-og.png
├── home/
│   ├── hero/                 zorocare-hero-ecosystem.svg, chip-*.svg, strip-*.svg
│   ├── outcomes/             outcome-1.svg … outcome-4.svg
│   ├── solutions/            solutions-individuals.webp, solutions-corporates.webp, solutions-insurance.webp
│   ├── panels/               panel-family-care.webp, panel-smart-ring.webp
│   ├── services/             service-*.svg
│   └── steps/                step-1.svg … step-4.svg, connector-1.svg … connector-3.svg
└── social/                   social-*.svg   (only for verified accounts)
```

The existing `home/hero/1–5.png` and `home/ecosystem-features/*` stay in place until ZoroCare decides whether to keep them.

---

## 7. Asset creation status

All 38 assets: **Pending**.

| Group | Needs |
|---|---|
| Vector illustrations (HERO-01, SRV-01…04, STP-*) | Designer or illustrator, ZoroCare palette |
| Icons (HERO-02…10, OUT-*) | One consistent icon set (outline 1.75 px) |
| Product screens (SOL-*, FAM-01, SMR-01) | Screenshots of the real app with synthetic data, after the redesign phase |
| Logos and social icons | ZoroCare master files; verified social account list |
| OG image | Approved tagline |
