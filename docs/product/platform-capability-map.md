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
| CAP-01 | Tenant onboarding and workspace | Tenant owner, platform operator | Establish an isolated academy workspace, Seller relationship, owner access and tenant profile. |
| CAP-02 | Academy configuration and team management | Tenant owner, tenant administrator | Configure academy identity, policies, staff, roles, instructors and tenant-owned operating settings. |
| CAP-03 | Identity and access | Tenant owner, administrator, instructor/moderator, learner | Authenticate people and apply tenant membership, role and entitlement rules without confusing identity with authorisation. |
| CAP-04 | Catalogue and course management | Tenant administrator, instructor | Create and publish academy offerings, learning courses, content, services and eligible physical products. |
| CAP-05 | Learner enquiry, admission and enrollment | Learner, tenant administrator, instructor | Capture interest, contact learners, agree joining details and make explicit trainer/admin-controlled academic admission decisions. |
| CAP-06 | Teaching schedule and live delivery | Instructor/moderator, learner | Schedule teaching, conduct live sessions, manage participation and retain the operational meeting history. |
| CAP-07 | Tenant platform subscription | Tenant owner, Saa9vi operator | Subscribe to Saa9vi's fixed monthly platform service, manage plan and renewal, and determine the tenant's classroom service entitlement. |
| CAP-08 | Tenant-client payment collection | Tenant administrator, learner/customer | Configure the tenant's payment account and collect tenant-client payments with tenant-owned credentials and auditable payment evidence. |
| CAP-09 | Marketplace discovery | Learner, marketplace customer | Discover academies, instructors, courses, sessions and products across tenants from shared search and discovery surfaces. |
| CAP-10 | Marketplace tenant-channel checkout | Marketplace customer, tenant | Complete a marketplace purchase while the tenant remains seller and payee and each initial order belongs to one tenant Channel. |
| CAP-11 | Digital fulfilment and learner access | Learner, tenant administrator | Converge verified commercial facts and permitted trial/admission decisions into bounded learning/content access without changing academic history. |
| CAP-12 | Physical order fulfilment | Physical-product buyer, tenant administrator | Allocate stock, dispatch and deliver physical goods and manage cancellation, returns and refunds independently of digital access. |
| CAP-13 | Advertising and sponsored visibility | Tenant, approved advertiser, marketplace customer | Buy approved visibility and report campaign performance using explicit, auditable billable events. |
| CAP-14 | Storefront publishing, branding and hosting | Tenant owner, marketplace customer | Publish through the central seller route and optionally use a verified custom-domain, tenant-branded storefront. |
| CAP-15 | Platform operations and governance | Saa9vi operator, tenant owner/admin | Monitor service health, reconcile external systems, support tenants, manage operational controls and establish release evidence. |

## 3. Capability boundaries and business rules

### CAP-01 — Tenant onboarding and workspace
- A tenant is one Vendure Channel (INV-001); do not introduce a parallel tenant identity.
- The tenant receives its Seller relationship, profile and owner administration as part of onboarding.
- Generated seller storefront subdomains are retired. The central seller route is available independently of optional custom-domain hosting.
- Tenant activation must not imply that every optional service or payment gateway has been configured.

### CAP-02 — Academy configuration and team management
- Academy settings, catalogue and staff are scoped to the tenant Channel.
- Tenant administrators manage academy business operations; the Saa9vi operator retains platform-level controls.
- The academy controls instructor assignment, publication and learner admission policy.
- A user-to-Channel identity relationship does not automatically create membership in a tenant's BBB organization.

### CAP-03 — Identity and access
- Vendure's existing identity and Channel authorization model is used for Live Classrooms at launch. Keycloak is not a production dependency under ADR-058; future external SSO requires a separate ADR.
- Vendure owns tenant identity and the Saa9vi subscription lifecycle.
- BigBlueButtonPlugin uses the existing Customer-based organization membership and internal-staff membership boundaries for trainer/moderator authorization; no third membership model is introduced.
- Protected room and meeting operations require the appropriate tenant ownership or organization membership/role checks as well as the effective subscription/room entitlement. Authentication alone is insufficient.
- The tenant owner must retain the Vendure renewal path when paid classroom access is suspended or expired.

### CAP-04 — Catalogue and course management
- Product type, billing model and fulfilment model are independent dimensions.
- Vendure Product is the canonical catalogue identity for catalogue courses under the proposed ADR-056 contract; LearningCourse remains the academic extension.
- Productless internal courses may exist. Public catalogue/marketplace exposure and paid purchase have the additional Product/Variant mapping requirements described in ADR-056.
- Do not treat a proposed course-product integration as an implemented schema change.

### CAP-05 — Learner enquiry, admission and enrollment
- Interest submission, notification, contact and joining-time agreement do not themselves enroll a learner or grant course access.
- Initial academic admission is controlled by an authorised tenant trainer/administrator and may be zero-cost.
- Academy membership and course-specific enrollment are distinct checks.
- Paid continuation is optional and does not make payment the authority for initial academic admission.
- Academic statuses must not be overwritten to make a payment or subscription appear successful.

### CAP-06 — Teaching schedule and live delivery
- The product supports scheduled teaching and live class participation.
- BigBlueButtonPlugin remains the operational system of record for rooms, scheduled sessions, meetings, membership, attendance, recording metadata, provisioning and reconciliation; external BigBlueButton servers provide conferencing/media.
- PILOS is a reference for operator experience and room-policy ideas, not a production runtime. Existing Vendure BBB code and data are retained and hardened rather than retired.
- Learner join/access policy remains distinct from trainer/moderator operational membership and must follow the applicable enrollment, resource-entitlement and tenant subscription contracts.

### CAP-07 — Tenant platform subscription
- The tenant-to-Saa9vi subscription is owned by Vendure and is separate from learner-to-tenant commercial arrangements.
- The tenant service basis is a fixed monthly subscription. Meeting count, duration, participant count and attendee-hours do not calculate its price (ADR-058).
- Plan differences may control included capabilities, paid-room allowances or operational limits; they do not create per-meeting or attendee-hour billing.
- Historical BBB grants and usage records remain immutable audit/history facts; they are not inputs to new monthly tenant subscription invoices. The existing metered/grant code paths require a controlled cutover.
- Expiry/suspension blocks new paid classroom activity according to the approved service-access policy but must not block the tenant owner's Vendure renewal path.

### CAP-08 — Tenant-client payment collection
- Flow A pays Saa9vi using platform credentials; Flow B pays the tenant using that tenant's configured account.
- Tenant-client revenue belongs to the tenant. Saa9vi commission is 0%.
- Tenant credentials are resolved from trusted tenant context, encrypted at rest and never returned as secrets through GraphQL.
- Provider order creation, browser return, or a local success flag is not proof of settled payment. Provider verification and webhook recovery remain necessary.
- Provider-verified payment and tenant-attested/offline collection are distinct evidence types.

### CAP-09 — Marketplace discovery
- Marketplace search is a cross-tenant discovery projection; it does not make the default Channel the owner of tenant products or orders.
- Listings must respect tenant publication and commercial eligibility rules.
- Search/index results are not the final authority for price, payment, stock or tenant ownership at checkout.

### CAP-10 — Marketplace tenant-channel checkout
- The target marketplace storefront may host product pages, cart and checkout UI.
- The server resolves the owning Channel. The initial cart/order contract is one non-default tenant per order.
- Payment method, merchant account, amount, customer and order ownership are revalidated in the owning tenant context.
- Signed marketplace attribution records origin; it cannot choose the tenant or payee.
- ADR-055 remains proposed in the reviewed documentation baseline; implement and release according to its review gates and the MCR worklist.

### CAP-11 — Digital fulfilment and learner access
- Academic admission, course enrollment, payment and time-bounded access are separate concepts.
- A settled payment may extend an eligible learner's paid continuation; it must not create initial academic admission or override suspended, withdrawn, completed or otherwise ineligible academic states.
- Free trials and trainer-approved zero-cost access have distinct provenance from paid access.
- Access grants must be bounded by the relevant policy and idempotent under retries/replays.
- Course/Product integration and learner-commerce contracts remain proposals until accepted and implemented.

### CAP-12 — Physical order fulfilment
- Physical products require tenant opt-in and readiness for payment, stock/inventory, shipping/delivery, tax and returns/refunds.
- The tenant owns packing, dispatch, delivery and customer support.
- Digital entitlement expiry does not revoke or reverse a physical delivery.

### CAP-13 — Advertising and sponsored visibility
- Supported product direction includes homepage, collection/sub-collection and sponsored product/course/instructor placements.
- Advertisers and placements require approval and clear sponsored labels.
- Impression/click billing must be explicitly defined, deduplicated and fraud-resistant before usage-based charging is enabled.

### CAP-14 — Storefront publishing, branding and hosting
- The central marketplace/seller route is not conditional on purchasing tenant-domain hosting.
- A tenant may connect a verified custom domain and use optional branding/hosting capabilities.
- Tenant branding must remain isolated from the marketplace surface and other tenants' storefronts.
- Generated seller subdomains are not part of the target product contract.

### CAP-15 — Platform operations and governance
- Operators need visibility into subscription state, service health, payment/webhook reconciliation, identity/access synchronization, advertising controls and support cases.
- Cross-system synchronization must be durable, retryable, idempotent and reconcilable.
- Sender-side delivery status must not be represented as confirmed remote persistence without a receiver acknowledgement or read-back.
- Production readiness is evidenced separately from implementation and documentation.

## 4. Cross-capability customer journey

| Journey stage | Capabilities involved | Primary result |
|---|---|---|
| Establish the academy | CAP-01, CAP-02, CAP-03, CAP-07 | Tenant workspace, team, identity and platform service entitlement |
| Prepare an offering | CAP-02, CAP-04, CAP-06, CAP-14 | Academy catalogue, course, schedule and storefront presence |
| Admit and teach | CAP-03, CAP-05, CAP-06 | Explicit academic admission and learning participation |
| Discover and purchase | CAP-04, CAP-08, CAP-09, CAP-10 | Tenant-owned sale with correct seller and payment recipient |
| Deliver the purchase | CAP-05, CAP-06, CAP-11, CAP-12 | Bounded digital access or tenant-managed physical fulfilment |
| Grow the academy | CAP-09, CAP-13, CAP-14 | Discovery, sponsored visibility and optional branded storefront |
| Operate and improve | CAP-03, CAP-07, CAP-08, CAP-15 | Renewals, access synchronization, reconciliation and support |

This table describes capability relationships. It is not a mandated sprint sequence. The implementation roadmap and worklists own sequencing and prerequisites.

## 5. Explicit product guardrails

1. One tenant is one Vendure Channel; no redundant tenant identity.
2. Flow A (tenant → Saa9vi) and Flow B (customer → tenant) remain separate.
3. Saa9vi's commission on tenant-client commerce remains 0%.
4. The initial marketplace order contains products from one tenant only.
5. Academic admission is not inferred from payment, enquiry or academy membership alone.
6. Tenant SaaS subscription is not the learner's subscription to a course or service.
7. The fixed monthly tenant subscription is not calculated from meeting usage.
8. SubscriptionPlugin owns the commercial subscription; BigBlueButtonPlugin enforces the effective classroom service entitlement with tenant/organization authorization.
9. A custom domain is optional and is not required for marketplace listings.
10. Digital access and physical fulfilment remain separate.
11. Application business-data mutations use approved Vendure GraphQL/API paths; schema changes use Vendure CLI migrations.
12. Code presence, a passing unit test or a successful server start is not by itself production-readiness evidence.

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
