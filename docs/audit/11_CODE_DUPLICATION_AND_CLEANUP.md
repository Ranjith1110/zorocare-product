# 11 — Code duplication and cleanup

Comparison uses ordered identical nonempty trimmed lines. Matched LOC estimate overlap, which includes essential shared behavior and markup. Net deletion depends on the extracted implementation. All pairs have a controlled-refactor disposition.

| Cluster | Files | Reference evidence | Matched LOC proxy | Risk | Recommendation |
|---|---|---|---|---|---|
| Corporate Hub | [components/admin/AdminCorporateHubCom.tsx](../../client/src/components/admin/AdminCorporateHubCom.tsx) · [components/superadmin/SuperAdminCorporateHubCom.tsx](../../client/src/components/superadmin/SuperAdminCorporateHubCom.tsx) | 85% matched, both entry-reachable | ≈720 | Medium/high | Consolidate after preserving portal contracts |
| Insurance Hub | [components/admin/AdminInsuranceHubCom.tsx](../../client/src/components/admin/AdminInsuranceHubCom.tsx) · [components/superadmin/SuperAdminInsuranceHubCom.tsx](../../client/src/components/superadmin/SuperAdminInsuranceHubCom.tsx) | 79% matched, both entry-reachable | ≈600 | Medium/high | Consolidate after preserving portal contracts |
| User Hub | [components/admin/AdminUserHubCom.tsx](../../client/src/components/admin/AdminUserHubCom.tsx) · [components/superadmin/SuperAdminUserHubCom.tsx](../../client/src/components/superadmin/SuperAdminUserHubCom.tsx) | 99% matched, both entry-reachable | ≈1020 | Medium/high | Consolidate after preserving portal contracts |
| Medical Centers | [components/admin/AdminMedicalCentersCom.tsx](../../client/src/components/admin/AdminMedicalCentersCom.tsx) · [components/superadmin/SuperAdminMedicalCentersCom.tsx](../../client/src/components/superadmin/SuperAdminMedicalCentersCom.tsx) | 56% matched, both entry-reachable | ≈10 | Medium/high | Consolidate after preserving portal contracts |
| Partner members | [components/corporate/CorporateUserManagementCom.tsx](../../client/src/components/corporate/CorporateUserManagementCom.tsx) · [components/insurance/InsuranceUserManagementCom.tsx](../../client/src/components/insurance/InsuranceUserManagementCom.tsx) | 84% matched, both entry-reachable | ≈320 | Medium/high | Consolidate after preserving portal contracts |
| Partner services | [components/corporate/CorporateOtherServicesCom.tsx](../../client/src/components/corporate/CorporateOtherServicesCom.tsx) · [components/insurance/InsuranceOtherServicesCom.tsx](../../client/src/components/insurance/InsuranceOtherServicesCom.tsx) | 85% matched, both entry-reachable | ≈230 | Medium/high | Consolidate after preserving portal contracts |
| Partner history | [components/corporate/CorporateHistoryCom.tsx](../../client/src/components/corporate/CorporateHistoryCom.tsx) · [components/insurance/InsuranceHistoryCom.tsx](../../client/src/components/insurance/InsuranceHistoryCom.tsx) | 91% matched, both entry-reachable | ≈380 | Medium/high | Consolidate after preserving portal contracts |
| Layout shells | [layouts/AdminLayout.tsx](../../client/src/layouts/AdminLayout.tsx) · [layouts/UserLayout.tsx](../../client/src/layouts/UserLayout.tsx) | 75% matched, both entry-reachable | ≈10 | Medium/high | Consolidate after preserving portal contracts |
| Entity login | [controllers/corporate/corporateAuthController.ts](../../server/src/controllers/corporate/corporateAuthController.ts) · [controllers/insurance/insuranceAuthController.ts](../../server/src/controllers/insurance/insuranceAuthController.ts) | 68% matched, both entry-reachable | ≈50 | Medium/high | Consolidate after preserving portal contracts |
| Entity management | [controllers/superadmin/saCorporateController.ts](../../server/src/controllers/superadmin/saCorporateController.ts) · [controllers/superadmin/saInsuranceBrokerController.ts](../../server/src/controllers/superadmin/saInsuranceBrokerController.ts) | 63% matched, both entry-reachable | ≈80 | Medium/high | Consolidate after preserving portal contracts |

## Entry-unreachable source candidates

| Path | Reference evidence | LOC | Removal risk | Disposition |
|---|---|---|---|---|

## Static assets

| Asset | Literal references | Disposition |
|---|---|---|
| [client/public/IndiGo-logo.avif](../../client/public/IndiGo-logo.avif) | None found | Usage could not be determined |
| [client/public/fonts/sfpro.otf](../../client/public/fonts/sfpro.otf) | None found | Usage could not be determined |
| [client/public/home/ecosystem-features/ai-powered.png](../../client/public/home/ecosystem-features/ai-powered.png) | components/website/home/EcosystemFeatures.tsx | Currently required |
| [client/public/home/ecosystem-features/care-for-loved-ones.png](../../client/public/home/ecosystem-features/care-for-loved-ones.png) | components/website/home/EcosystemFeatures.tsx | Currently required |
| [client/public/home/ecosystem-features/smart-ring.png](../../client/public/home/ecosystem-features/smart-ring.png) | components/user/smartRingBooking.ts, components/website/home/EcosystemFeatures.tsx | Currently required |
| [client/public/home/hero/1.png](../../client/public/home/hero/1.png) | components/website/home/Hero.tsx | Currently required |
| [client/public/home/hero/2.png](../../client/public/home/hero/2.png) | None found | Usage could not be determined |
| [client/public/home/hero/3.png](../../client/public/home/hero/3.png) | components/website/home/Hero.tsx | Currently required |
| [client/public/home/hero/4.png](../../client/public/home/hero/4.png) | None found | Usage could not be determined |
| [client/public/home/hero/5.png](../../client/public/home/hero/5.png) | components/website/home/Hero.tsx | Currently required |
| [client/public/logo-stright.png](../../client/public/logo-stright.png) | components/admin/AdminNavbar.tsx, components/common/guided-tour/GuidedTourDialogs.tsx, components/corporate/CorporateNavbar.tsx, components/insurance/InsuranceNavbar.tsx, components/superadmin/SuperAdminNavbar.tsx, components/user/UserNavbar.tsx, components/website/Footer.tsx, components/website/Navbar.tsx | Currently required |
| [client/public/star-logo.svg](../../client/public/star-logo.svg) | None found | Usage could not be determined |
| [client/public/web.png](../../client/public/web.png) | client/index.html | Currently required |

All 220 source files were reachable from app or CLI entrypoints in the static graph. Literal dynamic imports were included. Exports and CSS classes with external, computed or runtime references require individual review. No file is confirmed safe to delete.

- Keep the shared catalog, mobile navigation, theme, profile crop and guide engine. Consolidate only where role behavior and contracts match. [Service Hub](../../client/src/components/common/service-management/ServiceManagementHub.tsx#L18)
- The API manifest declares both ts-node and tsx. Tracked scripts call tsx. Confirm external operator tooling before removing ts-node. Both frontend icon packages have static consumers. [Server scripts](../../server/package.json#L10) · [Frontend manifest](../../client/package.json)
- Remove contact value logging as part of ZC-14. Treat lint classifications separately from reachability. Render/effect findings are correctness or maintainability issues with distinct regression risk. [Contact handler](../../client/src/components/website/contact/ContactForm.tsx#L61) · [Lint report](14_TESTING_BUILD_AND_VERIFICATION.md)
