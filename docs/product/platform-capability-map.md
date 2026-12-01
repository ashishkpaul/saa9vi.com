# Saa9vi Platform Capability Map

**Updated:** 1 December 2026  
**Status:** Product capability taxonomy — Saa9vi seller platform and BBB usage service  
**Companion:** [Saa9vi Platform Story](platform-story.md)

> **Purpose:** Describe the outcomes Saa9vi supports. Vendure provides multi-tenant seller administration and digital product listings. BigBlueButton provides live meetings. Saa9vi is not an LMS: course authoring, academic enrollment, curriculum, learning-content delivery and learner progression are outside this product boundary.

A tenant is one Vendure Channel (INV-001). The tenant owner/admin is a seller in Vendure. Digital Products are listings for educational services or offerings. Students can express interest in a listing; this creates a lead/enquiry, not a purchase, order, payment, course enrollment or meeting entitlement.

## 1. Capability map

| ID | Capability | Primary actors | Outcome |
|---|---|---|---|
| CAP-01 | Tenant onboarding and workspace | Tenant owner, platform operator | Establish an isolated Vendure Channel, Seller relationship and owner access |
| CAP-02 | Seller profile and team administration | Tenant owner, tenant administrator | Configure seller identity, contact details, staff and scoped permissions |
| CAP-03 | Identity and tenant access | Tenant owner, administrator, moderator, attendee | Authenticate users and enforce tenant-scoped roles and meeting access |
| CAP-04 | Digital offering publication | Tenant administrator, prospective student | Publish digital Products in Vendure so prospective students can discover offerings |
| CAP-05 | Student interest and lead notifications | Prospective student, tenant administrator | Persist enquiries against Products and notify the owning tenant admin by email |
| CAP-06 | Live meeting operations and attendance | Tenant administrator, moderator, attendee | Operate BBB rooms and meetings and retain attendee join/leave usage facts |
| CAP-07 | Tenant BBB capacity plan and usage billing | Tenant owner, Saa9vi operator | Apply a room-capacity plan and calculate monthly charges using approved attendee-usage rules |
| CAP-08 | Saa9vi subscription payment and invoicing | Tenant owner, Saa9vi operator | Collect and reconcile the tenant's monthly BBB service subscription/usage invoice |
| CAP-09 | Seller/product discovery | Prospective student, customer | Discover sellers and their published digital Products |
| CAP-10 | Storefront and optional domain | Tenant owner, prospective student | Present Products through a seller storefront or approved discovery surface |
| CAP-11 | Platform operations and reconciliation | Saa9vi operator | Monitor meeting usage, capacity, billing, email delivery and BBB infrastructure |

## 2. Capability boundaries and business rules

### CAP-01 — Tenant onboarding and workspace
- One Vendure Channel represents one tenant (INV-001). Do not introduce a second tenant identity.
- The tenant receives the required Seller relationship and owner administration.
- Seller Products, lead records, BBB organization/rooms and meeting usage are scoped to that Channel.
- Tenant identity comes from trusted server-side Vendure context. A browser-supplied Channel ID is not authority.

### CAP-02 — Seller profile and team administration
- Reuse Vendure Seller, Channel and standard administrator capabilities wherever they satisfy the workflow.
- Add only seller profile fields and team relationships not represented by Vendure core.
- Tenant administrators manage their own seller details and team only.
- Moderator authorization for BBB is explicit and is not academic instructor/faculty management.

### CAP-03 — Identity and tenant access
- Use Vendure's native identity/authentication for the initial implementation.
- Tenant ownership, staff permissions and BBB moderator membership are separate concepts.
- Only authorized tenant owners/admins and explicitly granted moderators may manage rooms or conduct meetings.
- Attendees are authorized for a specific meeting according to meeting-level access rules; this does not require an LMS learner account or enrollment.
- Keycloak is not a production dependency under the current Vendure-native direction.

### CAP-04 — Digital offering publication
- Vendure Product and Channel publication are the seller's digital-offering catalogue.
- A Product may describe tutoring, a class, a workshop, a consultation, a coaching package or an educational course delivered outside Saa9vi.
- Do not create a LearningCourse or other academic entity merely because a Product is digital or describes a course.
- Product availability for enquiry is independent of purchase eligibility. An enquiry-led listing may use a storefront call to action such as "Express interest" or "Enquire".
- The interest action does not create a Vendure Order or Payment.
- Any future paid checkout is a separate product scope and ADR; do not infer it from digital listing or interest capture.
- The Product remains owned by the tenant Channel; discovery does not change seller ownership.

### CAP-05 — Student interest and lead notifications
- A prospective student submits an interest form for a specific published Product.
- The server resolves the Product's owning Channel and seller. The browser cannot select the notification recipient or another tenant.
- Persist the enquiry before triggering notification. The durable enquiry is the source of truth; email is a notification.
- Emit a domain event after the enquiry transaction commits. An asynchronous event handler/job sends an email to the tenant's configured admin/seller contact.
- Email delivery must be retryable and observable. Duplicate delivery must not create duplicate enquiry records.
- Store only necessary contact information and consent/communication metadata according to an approved privacy and retention policy.
- A tenant can see enquiries only for Products it owns; optional lead follow-up status is not academic enrollment state.
- An enquiry does not create a student account, course enrollment, order, payment or BBB meeting entitlement.

### CAP-06 — Live meeting operations and attendance
- BigBlueButtonPlugin is the meeting-operations system of record; BBB servers provide conferencing/media.
- The plugin owns tenant-scoped rooms, meeting lifecycle, moderator/attendee access, attendance, provisioning, webhooks and reconciliation.
- Each meeting is associated with a room and one tenant organization.
- Record attendee join/leave intervals and meeting lifecycle facts sufficiently to calculate attendee usage without double-counting reconnects, overlapping events or webhook replays.
- Attendee-time is distinct from meeting wall-clock duration. Concurrent participants contribute separate attendee-time.
- Preserve raw usage facts and derive monthly aggregates deterministically and reproducibly.
- Do not add LMS course scheduling, learner enrollment or content APIs.

### CAP-07 — Tenant BBB capacity plan and usage billing
- The paying customer is the tenant owner/admin; the payee is Saa9vi.
- A monthly plan defines permitted room/meeting participant capacity and any separately approved concurrency constraints.
- Actual participant presence generates attendee usage during the billing period.
- Capacity and usage are separate dimensions: capacity determines the room/participant ceiling; attendee-time determines the metered component under the final pricing decision.
- Enforce plan capacity server-side when rooms are configured and when meetings are created or provisioned.
- Monthly billing must be explainable from immutable tenant, room, meeting and attendee interval facts.
- Rates, plan names, numerical capacities, included allowances, rounding, minimum charges, caps, overage rules, grace periods and suspension policy are not decided in this capability map. A new accepted commercial ADR is required.
- This direction conflicts with ADR-058 D5, which currently chooses fixed monthly pricing and excludes attendee-hours from the fee. The capability map does not supersede that ADR. Do not implement attendee-meter billing until an explicit superseding ADR is accepted.

### CAP-08 — Saa9vi subscription payment and invoicing
- The initial payment flow is tenant-to-Saa9vi for BBB service subscription and attendee usage.
- This is distinct from any future tenant-to-customer collection flow.
- Vendure's subscription/billing domain owns invoices, payment facts, provider webhooks and reconciliation.
- A browser redirect or client-side success value is not proof of payment.
- Tenant owner access to billing and renewal remains available when new meeting starts are restricted.

### CAP-09 — Seller/product discovery
- Public discovery reads Products published by tenant Channels.
- Product visibility does not grant meeting access or academic enrollment.
- Search is a discovery projection; the Product and owning Channel remain authoritative.
- A cross-tenant marketplace is a separate scope decision; launch can use seller-specific Product routes.

### CAP-10 — Storefront and optional domain
- A seller storefront can publish the tenant's Vendure Product catalogue.
- Custom domain, branding and hosting are optional Saa9vi services and are not prerequisites for being a seller.
- Storefront presentation is not authoritative for Product ownership, enquiry persistence, notification recipient, billing entitlement or meeting access.

### CAP-11 — Platform operations and reconciliation
- Operators need visibility into tenant subscription status, capacity plan, attendee usage, billing-period totals, invoice provenance, webhook health, email delivery and BBB server health.
- Usage ingestion and aggregation are durable, idempotent and reconcilable.
- Failed email sends and payment events require observable retries and controlled reprocessing.
- Production readiness is evidenced separately from code presence or unit tests.

## 3. Product journeys

| Journey | Capabilities | Outcome |
|---|---|---|
| Become a seller | CAP-01, CAP-02, CAP-03 | Tenant workspace and seller administration |
| Publish a digital offering | CAP-04, CAP-09, CAP-10 | Prospective students can discover the seller's offerings |
| Express interest | CAP-05 | Enquiry is persisted and tenant admin receives an email |
| Conduct a live meeting | CAP-03, CAP-06 | Authorized moderators host BBB meetings |
| Pay for BBB service | CAP-07, CAP-08 | Tenant pays monthly under the approved capacity/attendee-usage formula |
| Operate and reconcile | CAP-11 | Saa9vi reconciles usage, billing, notifications and infrastructure |

## 4. Explicit exclusions

Saa9vi is not building an LMS in Vendure. Unless a future product decision changes scope, do not build:
- LearningCourse or an equivalent academic-course aggregate;
- lessons, modules, curriculum, assignments, quizzes or learning-content authoring;
- CourseEnrollment, CourseAccessGrant, learner progression or academic admission;
- student LMS accounts solely to express interest;
- course-to-Product fulfillment or Product-to-BBB entitlement mapping.

Vendure Products are seller listings. An enquiry is a lead. BBB meeting access is governed by meeting/room authorization and the tenant's BBB service entitlement.

## 5. Canonical references

| Topic | Authority |
|---|---|
| Actor journeys | [Platform Story](platform-story.md) |
| Capability taxonomy | This document |
| Clean architecture and decision governance | [ADR-059](../adr/adr-059-clean-baseline-and-decision-governance.md) |
| Vendure-native BBB ownership / currently accepted subscription basis | [ADR-058](../adr/adr-058-vendure-native-live-classrooms.md); attendee metering requires explicit supersession |
| Vendure core versus custom responsibilities | [Clean Rebuild Blueprint](../architecture/clean-rebuild-blueprint.md) |
| V1 candidate stories | [V1 Story Baseline](v1-story-baseline.md) |

## 6. Change control

- Do not interpret this capability map as permission to implement attendee-meter billing while ADR-058 D5 remains accepted.
- A change to the billing basis requires a new ADR explicitly superseding ADR-058's fixed-fee decisions.
- Update the Platform Story, ADR index and V1 stories in the same documentation change.
- Keep all unapproved commercial parameters explicit and unimplemented.
