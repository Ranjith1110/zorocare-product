# 13 — Healthcare data privacy readiness

This is a technical source review. Formal legal review, policy applicability, organizational controls and certification require deployment, processing and contractual evidence. The source establishes healthcare-related data handling and access gaps.

| Data or control | Observed handling | Readiness impact |
|---|---|---|
| Accounts and partner directories | PostgreSQL stores identity/contact data, password hashes, role/account state, permissions and images or image payloads. Controllers commonly omit password hashes from directory responses. | Administrative routes lack auth; Corporate downloads the whole corporate directory for a profile. |
| Dependents | Owner-linked numeric ID and full selected rows with identity, age, relationship, demographics, contact and optional avatar. | Login principal type is not validated at the endpoint. Ownership FK and retention policies are absent in source. |
| Bookings | Patient name, consultation choices, date/time and payment labels stored in PostgreSQL. | Medical appointment context is sensitive in aggregate. No authoritative patient relation or scoped practitioner record. |
| Consultations and prescriptions | Admin and Super Admin use fixture clinical rows and template preview. | No real record storage, issuance, access or export contract in this source; avoid enabling real data on the fixture UI. |
| Browser identity | Login persists JWT and profile to local and session stores. | Same-origin scripts can read stored values. Minimize fields and implement coherent session lifecycle. |
| Ring fulfillment | Browser session storage contains recipient and delivery info. A legacy record key is read as a compatibility path. | Local sensitive state and purge policies need deliberate scope. No actual fulfillment control is wired. |
| Public contact | Form logs all values including unstructured message. | Remove the console sink and establish a usable, minimized intake path. |
| Auditability | Admin activity table uses free-text actions and a fixed actor label for some credential operations. | No attributable clinical access/write/export audit, immutable event model or verified centralized retention. |
| Deletion and retention | Hard deletes exist for administrative entities and dependents, and bookings change status. No source-wide retention policy, account erasure workflow or legal hold implementation. | Define record classes and deletion/archive rules before enforcing cascades and operating production. |
| Transport and storage encryption | URL-based database SSL is enabled without certificate validation. At-rest encryption, secret rotation, backup encryption and key management are deployment questions. | Verify TLS identity and infrastructure controls. Source cannot establish encryption-at-rest or restore readiness. |
| Consent and export | No persisted consent registry or clinical export policy surfaced. UI includes fixture prescription export and history affordances. | Retention, export approval, data rights and notification authorization require business and deployment governance. |
| Third-party content | The client references external image/avatar/font hosts. | Device/network requests can reach third parties in normal browser use. Evaluate origin policy and what metadata providers receive. |

[Management findings](08_SECURITY_AND_AUTHENTICATION_AUDIT.md) · [Dependent schema](../../server/src/models/user/userDependentModel.ts#L18) · [Booking schema](../../server/src/models/user/userBookingModel.ts#L22) · [Ring record format](../../client/src/components/user/smartRingBooking.ts#L48) · [Contact](../../client/src/components/website/contact/ContactForm.tsx#L61) · [Activity model](../../server/src/models/superadmin/saAdminModel.ts#L14) · [DB config](../../server/src/config/db.ts#L7)

Priority is to close administrative access and typed owner authorization, then define attribution, retention, encrypted backup/restore and privacy controls for actual data classes. Confirm applicable jurisdictions, deployment and vendor arrangements with the responsible privacy and legal teams before any compliance claim.
