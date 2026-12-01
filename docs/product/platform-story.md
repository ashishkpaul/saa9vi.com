# Saa9vi Platform Story

**Updated:** 1 December 2026  
**Document type:** Product vision and actor journeys  
**Companion:** [Platform Capability Map](platform-capability-map.md)

> **Purpose:** Describe the outcomes Saa9vi provides to academies, instructors, learners, marketplace customers and platform operators. This is a product-level narrative. Detailed engineering design belongs in architecture contracts and ADRs; implementation status and delivery order belong in the roadmap and canonical worklists.

## 1. What Saa9vi is

Saa9vi is a multi-tenant seller platform for coaching institutes, tutors, trainers and academies. It uses Vendure for tenant/seller administration and digital product listings, and BigBlueButton for live meetings. Saa9vi is not an LMS: it does not provide course authoring, academic enrollment, learning-content delivery or learner progression in Vendure.

A tenant is represented by one Vendure Channel (INV-001). The tenant owner/admin publishes digital offerings through Vendure Products. Those products describe what the seller offers and allow prospective students to express interest. An interest submission is a lead/enquiry only; it is not a purchase, order, payment, enrollment or right to attend a meeting.

Saa9vi's platform revenue is the monthly BBB service subscription paid by tenant sellers. The intended commercial model combines a room-capacity plan (the plan sets the allowed room/participant capacity) with attendee usage accumulated from actual participant presence in BBB meetings. Exact rates, included allowances, billable-time rules and plan tiers require a separate accepted commercial ADR before implementation.

The product brings together four connected journeys:

1. **Become a seller:** register a tenant workspace, configure seller details and manage authorized moderators.
2. **Publish an offering:** publish digital products and make them discoverable to prospective students.
3. **Capture interest:** collect student enquiries and notify the owning tenant admin by email after the enquiry is durably recorded.
4. **Conduct and pay for live meetings:** host BBB meetings under room-capacity entitlements and settle the monthly Saa9vi subscription using the approved attendee-usage meter.

The companion [Capability Map](platform-capability-map.md) gives these journeys stable capability identifiers. It is a product taxonomy, not a claim that every capability is implemented or production-ready.

## 2. People and their journeys

### 2.1 Tenant owner — start and sustain an academy

An academy owner registers with Saa9vi. The platform establishes the academy's tenant workspace, Seller relationship and owner administration. The owner completes the academy profile, chooses a platform plan, invites or configures staff, and sets up the academy's public presence.

The owner can:
- Configure the academy's identity, contact details, teaching model and admission policies.
- Manage tenant administrators, instructors and other authorised staff.
- Choose and manage the Saa9vi platform subscription.
- Configure the tenant's own payment account for customer collections.
- Decide which eligible products and courses are published to the shared marketplace, tenant storefront, or both.
- Optionally connect a verified seller-owned custom domain for a tenant-branded storefront.

The central marketplace route can represent a seller without requiring a custom domain. A custom domain and its hosting are optional services, not prerequisites for marketplace participation. Saa9vi does not provision generated seller storefront subdomains such as `{tenantSlug}.saa9vi.com`; `tenantSlug` is an internal marketplace identity, with a central seller route such as `/sellers/{tenantSlug}`.

The tenant owner must retain access to Vendure's subscription and billing area to renew or resolve payment even when paid classroom access is expired, suspended or otherwise restricted. Blocking new paid classroom operations must not block platform subscription renewal.

### 2.2 Tenant administrator — manage seller offerings and leads

The tenant administrator manages the seller workspace: academy identity, staff, digital product listings, public product information and prospective-student enquiries.

The tenant administrator can:
- Maintain seller contact details and profile information.
- Publish and update digital Products in the tenant Channel using Vendure's catalogue capabilities.
- Mark an offering as enquiry-led and present an "Express interest" call to action.
- Review enquiries associated only with products owned by the tenant.
- Receive email notifications when prospective students express interest.
- Configure and manage BBB rooms within the tenant's plan capacity.
- Assign authorized moderators to conduct live meetings.

Digital products are seller listings, not LMS course records. Saa9vi does not create a parallel LearningCourse, enrollment, lesson, course-access or academic-admission model. If a seller later requires paid checkout, that is a separate commerce journey and is not implied by interest capture.

### 2.3 Moderator — conduct live meetings

A tenant owner/admin authorizes a moderator to operate the tenant's BBB rooms and meetings. The moderator uses the supported Vendure identity and BBB organization-membership path.

- Vendure Channel remains the tenant identity.
- BigBlueButtonPlugin owns tenant-scoped rooms, meetings, attendance, attendee join/leave facts, webhooks and reconciliation.
- BigBlueButton servers provide conferencing/media through the BBB API.
- A moderator can operate only rooms belonging to the authorized tenant.
- A participant is admitted to a specific meeting under its meeting-level access rules; that does not create an LMS learner account or course enrollment.

### 2.4 Prospective student — discover and express interest

A prospective student discovers a seller's digital product through the tenant storefront or an approved shared discovery surface. The product describes an educational offering such as tutoring, a class, a workshop, a consultation or a course delivered outside Saa9vi's LMS scope.

The student submits an interest form with the contact information required by the seller. The server resolves the product's owning tenant and persists an enquiry associated with that product. After the enquiry is committed, a domain event triggers an asynchronous email to the tenant admin/seller contact.

The enquiry:
1. is visible only to the owning tenant;
2. is retained as a durable lead even if email delivery is temporarily unavailable;
3. may be followed up by the tenant administrator;
4. does not create an account, Vendure Order, Payment, course enrollment or BBB meeting entitlement.

The student and seller arrange any teaching, admission or payment outside this lead-capture flow unless a separate product decision later adds those journeys. Saa9vi does not make academic admission decisions.

### 2.5 Customer — discover seller digital offerings

The storefront or marketplace may expose digital Products published by tenant Channels. Public discovery is not ownership or authorization: the owning Channel remains authoritative and the interest form must bind the enquiry to that seller server-side.

The first product journey is lead generation, not marketplace checkout. The customer expresses interest and the tenant follows up. Paid digital checkout, platform commission, split settlement and cross-tenant cart semantics are out of scope until separately approved.

### 2.6 Saa9vi platform operator — operate the shared service

The Saa9vi operator manages seller onboarding, platform subscriptions, BBB infrastructure, room-capacity plans, usage accounting, payment reconciliation, email delivery, support, security and release operations.

The operator needs a reliable monthly view of each tenant's room-capacity tier, actual attendee usage, billable usage aggregate and invoice provenance. The operator does not become owner of tenant leads or any tenant-to-customer payment.

## 3. Commercial model

Saa9vi's primary V1 commercial relationship is tenant-to-Saa9vi billing for the shared BBB service.

| Revenue stream | Payer | Payee | Commercial basis |
|---|---|---|---|
| BBB platform subscription and attendee usage | Tenant owner/admin | Saa9vi | Monthly subscription with a room-capacity plan and an attendee-usage component, subject to accepted pricing ADR |
| Optional tenant-domain storefront hosting | Tenant owner/admin | Saa9vi | Separate optional service only if included in approved scope |
| Optional platform services | Tenant owner/admin | Saa9vi | Separately agreed service fees |
| Digital-offering interest | Prospective student | No payment in this flow | A lead/enquiry only; no order, payment or Saa9vi commission |

### 3.1 BBB capacity and attendee-usage model

Two quantities must not be conflated:

1. **Room capacity tier:** determines the maximum permitted room/meeting participant capacity for the tenant. A tenant must select or be assigned a tier that supports the room capacity it needs.
2. **Attendee usage:** derived from participant presence in meetings during the billing period. Concurrent attendees contribute their own billable attendee-time, subject to the final meter definition.

Meeting wall-clock duration is not the same as attendee usage. For example, a meeting with several concurrent participants can accumulate several attendee-hours during one clock hour. Reconnects and duplicate webhook events must not double-count usage.

The exact formula remains open. Before implementation, the commercial decision must define:
- what counts as a billable attendee (moderators, guests, bots, test users and failed joins);
- whether usage is measured in attendee-seconds, attendee-minutes or rounded attendee-hours;
- whether the capacity tier includes a monthly allowance;
- the rate, minimum charge, caps and overage behavior;
- whether room capacity is a hard limit, a plan eligibility threshold, or both;
- how plan changes affect an ongoing billing period;
- how cancellations, failed payments and grace periods affect service access;
- tax/GST and invoice issuer responsibility.

No rates, numeric plan tiers or billing defaults are approved by this story.

### 3.2 Payment flow

**Flow A — tenant pays Saa9vi:** the tenant owner/admin pays Saa9vi for the BBB platform subscription and attendee usage through Saa9vi's platform payment account. Vendure owns the subscription, invoices, payment facts and reconciliation.

**Tenant-client collections are not part of the lead flow.** If the seller later wants to collect customer payments through Vendure, that will be separately scoped with its own payment ownership, provider, webhook and fulfillment ADR. Interest capture does not imply it.

## 4. Product and service boundaries

| Concern | Product/system authority | User-visible meaning |
|---|---|---|
| Tenant identity and scope | Vendure Channel | Each seller has its own workspace and data boundary |
| Seller digital product catalogue | Vendure Product/ProductVariant | Seller publishes digital offerings through familiar catalogue tools |
| Student enquiry | Saa9vi lead/enquiry domain, connected to Vendure Product and Channel | Interest is persisted and routed to the owning tenant |
| Lead email notification | Vendure EventBus / asynchronous job handler | Tenant admin receives a retryable email notification |
| BBB rooms, meetings and attendance | Vendure BigBlueButtonPlugin | Tenant moderators conduct live meetings; attendee usage is recorded |
| BBB media/conferencing | External BigBlueButton servers | Participants join live sessions |
| Tenant BBB subscription and usage billing | Vendure subscription/billing domain | Saa9vi bills the seller monthly based on approved capacity and attendee-usage rules |
| Storefront presentation | Next.js or approved Vendure storefront | Presents seller products and enquiry form; not the authority for ownership or notification recipient |

Saa9vi is not the academic LMS. Learning content, academic enrollment and course progression remain outside this product boundary.

## 5. Binding product guardrails

1. **Channel = Tenant (INV-001).** Do not create a second tenant identity or redundant tenantId.
2. **No LMS in Vendure.** Digital products are seller listings; do not build course authoring, enrollment or learner progression domains.
3. **Interest is a lead.** It creates a durable tenant-scoped enquiry, not an order, payment, enrollment or meeting entitlement.
4. **Email is event-driven.** Persist the enquiry first; notify the owning tenant admin asynchronously with retries and idempotency.
5. **BBB usage is attendee-time.** Distinguish concurrent attendee usage from meeting wall-clock duration.
6. **Capacity and usage are separate.** Room-capacity plan defines permitted room/participant capacity; attendee presence determines usage under the approved commercial meter.
7. **Single commercial authority.** Vendure owns the tenant-to-Saa9vi BBB subscription, invoices and payment reconciliation.
8. **Server-side enforcement.** Enforce capacity and subscription eligibility before meeting creation and again in asynchronous provisioning.
9. **Tenant isolation.** Product listings, enquiries, rooms, meetings and usage records resolve to the owning Channel.
10. **No unapproved commercial constants.** Rates, tiers, rounding, included allowances, caps and grace rules require explicit approval.
11. **Trusted server-side decisions.** Browser-supplied tenant, seller, room, usage or payment claims are not authoritative.

## 6. Product narrative versus delivery status

This document describes the intended product outcomes and boundaries. It is not an implementation checklist, release declaration or production-readiness report.

- The [Platform Capability Map](platform-capability-map.md) identifies the capabilities that compose the product.
- The [Product & Engineering Roadmap](../implementation/roadmap.md) describes strategic programme sequencing.
- The [Integration Gaps Worklist](../implementation/integration-gaps-worklist.md) and [Marketplace Commerce & Revenue Worklist](../implementation/marketplace-commerce-revenue-worklist.md) hold detailed engineering work and acceptance criteria.
- [Production Readiness](../implementation/production-readiness.md) is the release-evidence source of truth.
- Product/architecture decisions remain governed by their ADRs, including [ADR-051](../adr/adr-051-seller-payment-model.md), [ADR-053](../adr/adr-053-learning-plugin-course-domain.md), [ADR-054](../adr/adr-054-per-tenant-razorpay-flow-b.md), [ADR-055](../adr/adr-055-marketplace-commerce-and-revenue-model.md), [ADR-056](../adr/adr-056-course-product-integration-contract.md) and [ADR-058](../adr/adr-058-vendure-native-live-classrooms.md). ADR-057 remains as a superseded historical record.

When this story conflicts with an accepted ADR or invariant, the accepted ADR/invariant governs. Proposed ADRs and learner-commerce contracts remain proposals until their stated review gates are closed.
