# Saa9vi Platform Story

**Updated:** 30 November 2026  
**Document type:** Product vision and actor journeys  
**Companion:** [Platform Capability Map](platform-capability-map.md)

> **Purpose:** Describe the outcomes Saa9vi provides to academies, instructors, learners, marketplace customers and platform operators. This is a product-level narrative. Detailed engineering design belongs in architecture contracts and ADRs; implementation status and delivery order belong in the roadmap and canonical worklists.

## 1. What Saa9vi is

Saa9vi is a multi-tenant education business and commerce platform for coaching institutes, tutors, trainers and academies. Each academy operates its own workspace to manage its people, courses, services, learners, teaching activity and customer sales. Saa9vi provides shared discovery, tenant commerce, learning capabilities, live-teaching services and platform operations.

A tenant is represented by one Vendure Channel (INV-001). The tenant owns its customer relationships, catalogue and tenant-client revenue. Saa9vi supplies the shared platform and does not take a commission from tenant-client transactions.

The product brings together four connected journeys:

1. **Build an academy:** register, configure the tenant workspace, manage people and publish offerings.
2. **Teach and support learners:** handle enquiries and admission, deliver learning, schedule classes and support participation.
3. **Reach customers and sell:** publish eligible offerings to the tenant storefront and shared marketplace, collect payment and fulfil the sale.
4. **Operate the service:** manage platform subscription, identity, access, support, reconciliation and optional services.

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

### 2.2 Tenant administrator — run academy operations

The tenant administrator manages the academy's day-to-day work: catalogue, collections, learning content, learner enquiries, admission, instructors, schedules, communications, orders, collections and fulfilment.

All tenant business data and operations remain scoped to the academy's Channel. A tenant administrator must not be able to see or change another tenant's learners, products, orders, payment configuration or staff.

The academy separates three dimensions when it creates an offering:

| Dimension | Question | Examples |
|---|---|---|
| Product type | What is being offered? | Live course, recorded course, consultation, workshop, book |
| Billing model | How is the customer charged? | Free, one-time, recurring, fixed-term, per-session, package |
| Fulfilment model | What happens after acceptance/payment? | Academic admission, digital access, scheduled service, physical delivery |

These dimensions are independent. A course is not automatically recurring because it is a course, and a physical product is not digitally fulfilled because it is sold through the marketplace.

### 2.3 Instructor or moderator — teach and operate live classes

An instructor prepares course content, contributes learning materials, manages the teaching schedule, conducts classes and follows learner participation. The academy retains control over publication, learner admission and staff permissions.

An instructor who is also an authorised live-service moderator uses the existing Vendure identity and organization-membership paths to operate the academy's live rooms and meetings.

- Vendure Channel remains the tenant identity and SubscriptionPlugin owns the Saa9vi subscription.
- BigBlueButtonPlugin owns rooms, scheduled sessions, meetings, organization membership, attendance, recording metadata, provisioning, webhooks and reconciliation.
- BigBlueButton servers provide conferencing/media through the existing signed API adapter.

A Vendure login alone does not confer access to every tenant's live operations. The caller must satisfy the relevant tenant-owner or Customer-based organization-membership authorization checks. PILOS is a design reference, not a production dependency. Keycloak is not required for this architecture; future external SSO requires a separate ADR. The target Vendure-native ownership must not be read as confirmation that all future subscription gates and room policies are already implemented.

### 2.4 Learner — enquire, gain admission and learn

A learner discovers an academy, instructor, course or scheduled class through the shared marketplace or a tenant storefront. The learner can review the course, teaching format, schedule, requirements and any commercial offer.

The intended learner journey is **interest → contact → agreement → trainer-controlled admission → learning**:

1. The learner submits an enquiry or expresses interest.
2. The academy receives the enquiry and contacts the learner.
3. The learner and academy agree on joining details, such as the course, cohort or starting session.
4. An authorised trainer or administrator makes the explicit admission decision and uses the academy's invitation/enrollment workflow.
5. The learner participates according to the academic enrollment and access policy.

An enquiry, notification, contact, agreed joining time or active academy membership does not by itself create course enrollment or course access. Initial admission may be zero-cost and does not require a payment, mandate or payment gateway setup by default. Academic enrollment is a tenant decision, not a payment side effect.

**Free trial:** Where offered, a trial grants narrowly scoped, time-bounded access. It does not create a paid order, payment mandate or automatic paid-subscription conversion by default. The learner explicitly chooses a paid offer after the trial.

**Paid continuation:** After admission, the academy may offer a recurring or fixed-term paid continuation. The learner accepts the offer and pays through the tenant's configured collection method. Provider-confirmed online payment and tenant-attested/offline collection must retain distinct evidence. A verified payment may create or extend a bounded commercial access period, but it does not create initial academic admission or override an academic status such as suspended, withdrawn or completed. A paid course continuation is subject to the course-specific admission and enrollment rules.

**Learning and live participation:** Learner access is determined by the relevant academic enrollment and permitted content/session entitlements. The learner joins classes and uses course materials while the applicable access policy allows it. Expiry of a paid period affects the commercial access it governs; it does not rewrite the learner's academic history.

The learner-to-tenant recurring billing and course-access convergence model remains a separate design/implementation workstream. It must not reuse the tenant owner's Saa9vi subscription record.

### 2.5 Marketplace customer — discover and buy from a tenant

The shared marketplace helps customers discover offerings from multiple academies. The target experience may provide product pages, cart and checkout on the Saa9vi marketplace domain while preserving the academy as the seller and payee.

The contract for a tenant-client marketplace sale is:

1. The server resolves the actual tenant that owns the selected offering.
2. Each cart and order belongs to exactly one non-default tenant Channel.
3. The customer sees payment methods eligible for that tenant and checkout context.
4. The tenant's own payment account receives the customer payment.
5. The tenant fulfils the sale and owns the customer relationship.

A cart containing items from different tenants is handled as separate seller orders; the initial contract does not create one cross-tenant Vendure order. Marketplace attribution records the origin of a sale. It does not determine the payee, override tenant ownership or authorise a Channel switch.

**Zero commission is binding:** Saa9vi does not deduct, withhold, split or settle a commission from tenant-client payments. Marketplace order attribution and a zero-value commission record are analytics/accounting history, not money owed to Saa9vi. The shared marketplace checkout experience is a target capability governed by proposed ADR-055 and its implementation worklist; this product story does not assert that the complete buyer journey is already released.

### 2.6 Physical-product buyer — receive goods from the tenant

A customer may buy books, printed materials or other physical learning products through the shared marketplace or the tenant storefront. A tenant does not need a custom domain to list eligible products in the marketplace.

Before a physical listing is made available, the tenant must opt in and satisfy the applicable readiness requirements: available product, payment readiness, inventory policy, shipping or delivery coverage, tax handling and returns/refund information.

The tenant is responsible for stock allocation, packing, dispatch, delivery, customer support, cancellations, returns and refunds. Physical fulfilment is independent of digital learning access. Expiry of a learner's subscription does not undo a delivered physical order.

### 2.7 Advertiser — reach relevant customers

A tenant or other approved advertiser can purchase approved visibility, such as homepage and collection banners or sponsored product, course and instructor placements.

Campaigns have an approved placement, period and budget. Sponsored content is labelled. Impression- or click-based charging requires explicit, deduplicated and fraud-resistant billable events; returning an advertisement from a search or catalogue API is not itself a billable impression.

### 2.8 Saa9vi platform operator — operate the shared service

The Saa9vi platform operator manages the shared marketplace, tenant onboarding controls, platform subscriptions, service availability, advertising controls, payment integration boundaries, support, security, reconciliation and release operations.

The operator may manage Saa9vi's platform services and enforce platform policy, but does not become the owner of tenant-client funds, the tenant's academic admission decisions or tenant-owned moderator membership decisions.

## 3. Commercial model

The commercial model separates tenant-to-Saa9vi revenue from tenant-to-customer collections.

| Revenue stream | Payer | Payee | Commercial basis |
|---|---|---|---|
| Tenant platform subscription | Tenant owner/admin | Saa9vi | Fixed monthly subscription for the selected platform plan; includes the tenant-level entitlement for Vendure-native live-classroom services |
| Marketplace advertising | Tenant/approved advertiser | Saa9vi | Approved campaign or placement; CPC/CPM only after billable-event rules are accepted and implemented |
| Optional tenant-domain storefront hosting | Tenant owner/admin | Saa9vi | Separate optional hosting service |
| Optional platform services | Tenant owner/admin | Saa9vi | Separately agreed service fees |
| Tenant-client course, service and product sales | Learner/customer | Tenant | Tenant's own pricing and payment account; Saa9vi commission is 0% |

**Live-classroom subscription boundary (ADR-058):** the tenant pays a fixed monthly Saa9vi subscription. Meeting count, meeting duration, participant count, attendee minutes and moderator count do not calculate the monthly subscription amount. Plan differences may control included capabilities or operational limits, but do not create attendee-hour or per-meeting charges.

Existing BBB capacity grants, usage ledgers and metered-usage records are historical/operational facts to be retained and remain immutable. They are not inputs to new fixed monthly tenant subscription invoices. A controlled cutover is required before legacy grant/metered billing paths are disabled; this document does not claim that cutover is implemented.

### 3.1 Payment flows

**Flow A — tenant pays Saa9vi:** the tenant owner/admin pays Saa9vi for the tenant platform subscription and any separately offered Saa9vi services through Saa9vi's platform payment account. The recurring tenant subscription lifecycle is owned by Vendure.

**Flow B — customer pays the tenant:** the learner/customer pays the tenant through the tenant's own configured payment account, currently designed around per-tenant Razorpay. The tenant remains the payee and Saa9vi commission remains 0%. Flow B is separate from Flow A; account credentials, orders, payment records and webhook recovery must not cross the two flows.

A tenant may also accept collections outside the integrated online gateway where the approved learner-commerce policy supports it. Provider-verified collections and tenant-attested/offline collections must never be represented as the same kind of evidence.

## 4. Product and service boundaries

| Concern | Product/system authority | User-visible meaning |
|---|---|---|
| Tenant identity and scope | Vendure Channel | Each academy has its own workspace and business-data boundary |
| Tenant subscription and Saa9vi billing | Vendure Subscription domain | One authoritative platform subscription and renewal journey per tenant |
| Authentication | Vendure's existing identity path at launch | A person authenticates; authentication alone does not grant tenant operational rights |
| Academy admission and course enrollment | Vendure learning/admission domains | The academy makes explicit academic decisions |
| Trainer/moderator membership | Existing Customer-based BBB organization membership models | Only authorized organization members may operate rooms and start classes |
| Live rooms, meetings, attendance, recording metadata and meeting lifecycle | Vendure BigBlueButtonPlugin | One Channel-scoped classroom operations domain; external BBB servers provide conferencing/media |
| Tenant customer collection | Tenant's own payment account | The tenant receives its customers' payments |
| Marketplace discovery and attribution | Saa9vi marketplace | Customers discover offerings; attribution does not change seller or payee |
| Storefront presentation | Next.js storefront | Presents platform and tenant experiences; it is not the business or payment authority |

ADR-058 selects the existing Vendure BBB implementation as the production classroom runtime; it is not scheduled for retirement. The [roadmap](../implementation/roadmap.md) and [Live Classrooms specification](../implementation/saa9vi-live-classrooms-specification.md) define the hardening and acceptance sequence. The prior [PILOS/BBB migration audit](../implementation/pr1-bbb-retirement-pilos-integration-audit.md) is retained as historical evidence and marked superseded.

## 5. Binding product guardrails

1. **Channel = Tenant (INV-001).** Do not create a second tenant identity or a redundant tenantId field.
2. **Tenant isolation.** Tenant catalogue, learners, staff, carts, orders, payment configuration and business operations are scoped to the owning Channel.
3. **Zero commission.** Saa9vi does not deduct or withhold a percentage from tenant-client sales.
4. **Separate payment flows.** Flow A pays Saa9vi; Flow B pays the tenant. Platform credentials are never a fallback for tenant collections.
5. **One tenant per order.** The initial marketplace contract does not put different tenants' products in one Vendure order.
6. **Admission is not payment.** Enquiry, payment or active academy membership alone does not create course enrollment. The academy controls admission.
7. **Separate commercial lifecycles.** Tenant-to-Saa9vi `OrganizationSubscription` is not a learner-to-tenant subscription.
8. **Bounded digital access.** Verified collection or a permitted trial may create only the access period allowed by the relevant policy.
9. **Live service is not the subscription meter.** Meeting activity does not determine the fixed monthly Saa9vi tenant subscription price.
10. **Optional storefront hosting.** A custom domain is not required for marketplace discovery or listing.
11. **Physical and digital fulfilment differ.** Academic access rules do not govern physical delivery and returns.
12. **Trusted server-side decisions.** Browser-supplied tenant, payee, credential, price or entitlement claims are not authoritative.

## 6. Product narrative versus delivery status

This document describes the intended product outcomes and boundaries. It is not an implementation checklist, release declaration or production-readiness report.

- The [Platform Capability Map](platform-capability-map.md) identifies the capabilities that compose the product.
- The [Product & Engineering Roadmap](../implementation/roadmap.md) describes strategic programme sequencing.
- The [Integration Gaps Worklist](../implementation/integration-gaps-worklist.md) and [Marketplace Commerce & Revenue Worklist](../implementation/marketplace-commerce-revenue-worklist.md) hold detailed engineering work and acceptance criteria.
- [Production Readiness](../implementation/production-readiness.md) is the release-evidence source of truth.
- Product/architecture decisions remain governed by their ADRs, including [ADR-051](../adr/adr-051-seller-payment-model.md), [ADR-053](../adr/adr-053-learning-plugin-course-domain.md), [ADR-054](../adr/adr-054-per-tenant-razorpay-flow-b.md), [ADR-055](../adr/adr-055-marketplace-commerce-and-revenue-model.md), [ADR-056](../adr/adr-056-course-product-integration-contract.md) and [ADR-058](../adr/adr-058-vendure-native-live-classrooms.md). ADR-057 remains as a superseded historical record.

When this story conflicts with an accepted ADR or invariant, the accepted ADR/invariant governs. Proposed ADRs and learner-commerce contracts remain proposals until their stated review gates are closed.
