# Saa9vi Platform Capability Map

**Updated:** 1 December 2026  
**Status:** Product capability taxonomy  
**Companion:** [Saa9vi Platform Story](platform-story.md)

> **Purpose:** Decompose the Saa9vi product into stable, outcome-oriented capabilities. Use the capability IDs to organise future epics and engineering stories. This map is not a task tracker, implementation inventory, release checklist or declaration that every capability is available in production.

## 1. How to use this map

A **capability** describes what the platform must enable an actor to accomplish. It should remain meaningful even when its implementation changes.

- Product capability statements belong here.
- Actor journeys and business outcomes belong in [Platform Story](platform-story.md).
- Binding design decisions belong in ADRs and architecture contracts.
- Implementable tasks, dependencies, test plans and completion status belong in the canonical implementation worklists.
- Production acceptance belongs in [Production Readiness](../implementation/production-readiness.md).

The capability identifiers are product-level references. They are not Vendure plugin names, database entities, API names or a claim about implementation priority.

## 2. Capability map

| ID | Capability | Primary actors | Outcome |
|---|---|---|---|
| CAP-01 | Tenant onboarding and workspace | Tenant owner, platform operator | Establish an isolated Vendure Channel, Seller relationship and owner access |
| CAP-02 | Seller profile and team administration | Tenant owner, tenant administrator | Configure seller identity, contact details, staff and scoped permissions |
| CAP-03 | Identity and tenant access | Tenant owner, administrator, moderator, student/customer | Authenticate users and enforce tenant-scoped roles and permissions |
| CAP-04 | Digital offering publication and interest capture | Tenant administrator, prospective student | Publish digital products in Vendure and receive, manage and respond to student enquiries |
| CAP-05 | Lead notification and follow-up | Prospective student, tenant administrator | Capture a student's interest and notify the owning tenant by email |
| CAP-06 | Live meeting operations | Tenant administrator, moderator, attendee | Create/manage BBB rooms, conduct meetings and retain attendance and meeting usage facts |
| CAP-07 | Tenant BBB subscription and capacity pricing | Tenant owner, Saa9vi operator | Subscribe monthly to a room-capacity plan and be billed according to the approved attendee-usage meter |
| CAP-08 | Platform payment collection | Tenant owner, Saa9vi operator | Collect the tenant's monthly Saa9vi BBB subscription fee and manage payment lifecycle |
| CAP-09 | Seller discovery and digital product catalogue | Prospective student, customer | Discover sellers and published digital offerings through approved seller/marketplace surfaces |
| CAP-10 | Optional storefront and domain services | Tenant owner, customer | Publish seller offerings on the central seller route and optionally on a verified custom domain |
| CAP-11 | Platform operations and governance | Saa9vi operator, tenant owner/admin | Monitor BBB capacity, meeting usage, subscription billing, email delivery and integration health |

## 3. Capability boundaries and business rules

### CAP-01 — Tenant onboarding and workspace
- One Vendure Channel represents one tenant (INV-001); do not introduce a second tenant identity.
- The tenant receives the required Seller relationship and owner administration.
- Tenant business data and BBB organization/rooms are scoped to that Channel.
- Tenant identity is derived from trusted Vendure request context and server-side membership; a browser-supplied Channel ID is not authority.

### CAP-02 — Seller profile and team administration
- Vendure remains responsible for Seller/Channel and standard staff administration wherever core capabilities suffice.
- Add only seller profile fields and staff relationships not already represented by Vendure.
- Tenant administrators may manage their own staff and contact details only.
- A tenant owner/admin may invite or designate BBB moderators under an explicit authorization model; do not build course instructor or academic faculty management.

### CAP-03 — Identity and tenant access
- Use Vendure's native identity/authentication for the initial implementation.
- Tenant ownership and staff permissions are distinct from BBB moderator membership.
- Only authorized tenant owners/admins and explicitly granted moderators may manage rooms or conduct meetings.
- Attendees are authorized for a specific meeting according to the meeting invitation/access rules. This does not imply a Vendure LMS learner account or enrollment.
- Keycloak is not a production dependency under the current Vendure-native direction.

### CAP-04 — Digital offering publication and interest capture
- Vendure Product/ProductVariant and standard Channel publication are used as the seller's digital-offering catalogue.
- A listing can describe a class, course, tutoring package, workshop, consultation or other digital educational service.
- Saa9vi does not create a LearningCourse, CourseEnrollment, CourseAccessGrant, lesson/content hierarchy or LMS workflow merely because a product is digital.
- The product may be non-purchasable / enquiry-led. A customer expressing interest does not create a Vendure Order or Payment.
- Product metadata and storefront presentation should include a clear call to action such as "Express interest" or "Enquire".
- If a tenant later chooses paid checkout, it is a separate commerce requirement and requires an explicit decision; do not infer it from the listing or lead-capture flow.
- The listing remains owned by the tenant Channel. Marketplace search or public display does not change the seller or data owner.

### CAP-05 — Lead notification and follow-up
- A prospective student submits an interest form associated with a specific published product and its owning tenant.
- The server resolves the owning Channel and seller; the browser cannot select the notification recipient or another tenant.
- Persist the enquiry before attempting email delivery. The durable record is the source of truth; email is a notification, not the only copy.
- Emit a domain event after the enquiry is committed. An asynchronous event handler sends an email to the configured tenant admin/seller contact.
- Email delivery must be retryable and idempotent. Duplicate events must not create duplicate lead records; delivery attempts and failures should be observable.
- The enquiry stores only necessary contact details and consent/communication metadata under an approved privacy/retention policy.
- The tenant admin can view enquiries only for products owned by their Channel and can record follow-up status/notes if included in the approved V1 scope.
- An enquiry does not create an account, enrollment, order, payment or right to attend a BBB meeting.

### CAP-06 — Live meeting operations
- BigBlueButtonPlugin remains the classroom/meeting operations system of record; BBB servers provide conferencing/media.
- The plugin owns tenant-scoped BBB rooms, meeting lifecycle, moderator/attendee access, attendance, usage facts, provisioning, webhooks and reconciliation needed for billing.
- A meeting is associated with one room and one tenant organization.
- Record attendee join/leave intervals and meeting lifecycle events with enough fidelity to calculate billable attendee usage without double counting reconnects or webhook replays.
- A participant's billable duration is based on approved semantics, not merely meeting wall-clock duration. Concurrent attendees produce separate attendee-time.
- The implementation must preserve raw/immutable usage facts and derive invoiceable monthly aggregates reproducibly.
- Do not add LMS course scheduling, learner enrollment or learning-content APIs to the BBB integration.

### CAP-07 — Tenant BBB subscription and capacity pricing
- The paying customer is the Vendure tenant owner/admin; the charge is a monthly Saa9vi platform service charge.
- Plan selection is capacity-based. A plan defines the maximum allowed room capacity / participant ceiling (and any separately approved concurrent-room or concurrency constraints).
- Billable usage is attendee-time accumulated from actual participant presence in BBB meetings during the billing period, according to the approved meter definition.
- The plan's room-capacity ceiling and attendee usage are separate dimensions: capacity determines which plan is required/allowed; attendee usage determines the metered component, unless the final commercial decision explicitly adopts a different formula.
- The system must prevent a room from exceeding its selected plan's capacity and must reject or block unauthorized starts when the subscription or capacity entitlement is inactive.
- Monthly invoices must be explainable from immutable meeting/attendee usage records, with tenant, room, meeting, attendee interval, rate/plan and billing-period provenance.
- No amount, tier name, rate, included allowance, rounding rule, minimum charge, grace period or cap is approved in this capability map. Those values require a dedicated commercial decision before implementation.
- This revised capability supersedes the earlier fixed-monthly/no-attendee-meter product assumption, but it does not by itself supersede ADR-058. A new ADR is required before billing implementation.

### CAP-08 — Platform payment collection
- Flow A: tenant pays Saa9vi for the BBB subscription/service using Saa9vi's platform payment account.
- Tenant-to-customer payments, if ever added, remain a separate flow and must not be conflated with the platform subscription.
- Subscription/payment lifecycle, invoices, payment evidence, webhook persistence and reconciliation have one platform authority.
- A provider redirect or client-side success flag is not proof of payment.
- Tenant owner billing/renewal access remains available when BBB meeting access is restricted.

### CAP-09 — Seller discovery and digital product catalogue
- Public discovery reads Vendure products published by tenant Channels.
- Seller listing and product visibility do not grant meeting access.
- Search is a discovery projection only; the source product and owning Channel remain authoritative.
- Initial launch may use tenant-specific storefront/product URLs; a cross-tenant marketplace is a separate scope decision.

### CAP-10 — Optional storefront and domain services
- A central seller route can expose a tenant's Vendure catalogue without requiring a custom domain.
- Custom domain, branding and hosting are optional Saa9vi services.
- Tenant storefront presentation is not the authority for product ownership, interest persistence, subscription entitlement or meeting access.

### CAP-11 — Platform operations and governance
- Operators need visibility into subscription status, room-capacity plan, attendee usage, billing-period totals, invoice line provenance, webhook health, email delivery and BBB server health.
- Usage ingestion and aggregation are durable, idempotent and reconcilable.
- Failed email sends and payment events require retry/dead-letter visibility and controlled reprocessing.
- Production readiness is evidenced separately from code presence or unit tests.

## 4. Product journeys

| Journey | Capabilities | Outcome |
|---|---|---|
| Become a seller | CAP-01, CAP-02, CAP-03 | Tenant workspace and seller administration |
| Publish a digital offering | CAP-04, CAP-09, CAP-10 | A prospective student can discover the seller's offering |
| Express interest | CAP-05 | Enquiry is persisted and the tenant admin is notified |
| Conduct a live meeting | CAP-03, CAP-06 | Authorized moderators host BBB meetings for attendees |
| Pay for BBB service | CAP-07, CAP-08 | Tenant pays monthly based on the approved capacity/attendee-use pricing model |
| Operate the platform | CAP-11 | Saa9vi can reconcile usage, subscription, payments, notifications and infrastructure |

## 5. Explicit exclusions from this product baseline

Saa9vi is not building a Learning Management System in Vendure. Unless a future product decision changes scope, do not build:
- LearningCourse or equivalent academic course aggregate;
- lesson/module/content authoring or course curriculum;
- CourseEnrollment or academic admission state machine;
- CourseAccessGrant, trial access or learner progression;
- trainer-controlled academic admission workflows;
- course announcements, assignments, quizzes or learning analytics;
- course-to-Product fulfillment or product-to-BBB-room entitlement mapping.

Vendure Products are seller listings/offers and discovery records. An enquiry is a lead. BBB meeting access is governed by the meeting/room authorization and tenant subscription policy, not by an LMS enrollment model.

## 6. Canonical references

| Topic | Source |
|---|---|
| Product actor journeys | [Platform Story](platform-story.md) |
| Product vocabulary | [Glossary](glossary.md) |
| Tenant payment ownership and 0% commission | [ADR-051](../adr/adr-051-seller-payment-model.md) |
| Learning domain | [ADR-053](../adr/adr-053-learning-plugin-course-domain.md) |
| Per-tenant Razorpay Flow B | [ADR-054](../adr/adr-054-per-tenant-razorpay-flow-b.md) |
| Marketplace commerce proposal | [ADR-055](../adr/adr-055-marketplace-commerce-and-revenue-model.md) |
| Course/Product contract proposal | [ADR-056](../adr/adr-056-course-product-integration-contract.md) |
| Vendure-native Live Classrooms | [ADR-058](../adr/adr-058-vendure-native-live-classrooms.md) and [Live Classrooms specification](../implementation/saa9vi-live-classrooms-specification.md) |
| Learner admission and commerce | [Learner Commerce Domain Contract](../architecture/learner-commerce-domain-contract.md) |
| Capability sequencing | [Product & Engineering Roadmap](../implementation/roadmap.md) |
| Engineering acceptance work | [Integration Gaps](../implementation/integration-gaps-worklist.md) and [Marketplace Commerce & Revenue Worklist](../implementation/marketplace-commerce-revenue-worklist.md) |
| Release evidence | [Production Readiness](../implementation/production-readiness.md) |

## 7. Change control

- Add or change a capability only when it represents a distinct user outcome or platform responsibility.
- Do not add implementation-specific task IDs here; use the implementation worklists.
- When an accepted ADR changes a product boundary, update this map and the Platform Story in the same documentation change.
- Proposed contracts must remain visibly proposed until their review/acceptance gate is complete.
