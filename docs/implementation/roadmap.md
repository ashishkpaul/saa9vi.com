# Saa9vi Product & Engineering Roadmap

**Updated:** 30 November 2026  
**Baseline:** `main` at `fd83295c5d41c858ae8287074a43a2631c2ddb80`  
**Master action index:** [What Next — Master Delivery Plan](../what-next.md)

> **Purpose:** Show the strategic programmes, capability alignment, cross-programme dependencies and intended outcomes. This file is not a task tracker. Task-level status and acceptance criteria remain in the linked canonical worklists.

## 1. How to read this roadmap

- **Foundation present** means the current documentation/source baseline records a foundation; it does not prove end-to-end completion or production readiness.
- **Partial** means an initial slice exists but the programme outcome is incomplete.
- **Proposed** means a product or architecture contract remains under review.
- **Open** means an implementation, integration or verification gate remains.
- **Deferred** means the work is intentionally outside the current delivery slice.
- Use [What Next](../what-next.md) for the immediate priority order. Use the implementation worklists for exact task status. Use [Production Readiness](production-readiness.md) for release evidence.

The capability IDs below refer to the product outcomes in [Platform Capability Map](../product/platform-capability-map.md). They are not engineering story IDs or a statement of implementation status. Engineering-story IDs and acceptance practices follow the adopted [Engineering Story Standard](engineering-story-standard.md); detailed stories remain in their canonical worklists.

## 2. Strategic programme roadmap

| Programme | Capability alignment | Target outcome | Current documented state | Canonical execution source |
|---|---|---|---|---|
| **1. Tenant foundation and reachability** | CAP-01, CAP-02, CAP-03, CAP-14 | A tenant can register, configure its academy and be reached through the central seller route or its verified custom domain. | Channel=Tenant and custom-domain mapping foundations exist. Generated seller subdomains are retired. Central route, tenant isolation E2E and deployed proxy trust acceptance remain open (B-1, B-3, B-5). | [Integration gaps — Tracks A/B](integration-gaps-worklist.md), [G1 hostname decision](g1-hostname-contract-decision.md) |
| **2. Vendure-native live classrooms and tenant subscription** | CAP-03, CAP-06, CAP-07, CAP-15 | Tenants pay a fixed monthly Saa9vi subscription; authorised trainers operate rooms and meetings through the existing Vendure BigBlueButtonPlugin and external BBB servers. | ADR-058 is accepted as the target architecture. Existing SubscriptionPlugin and BigBlueButtonPlugin foundations are retained and extended. Paid-room governance, the commercial cutover from legacy metering, lifecycle hardening and Dashboard acceptance remain implementation work. | [ADR-058](../adr/adr-058-vendure-native-live-classrooms.md), [Live Classrooms specification](saa9vi-live-classrooms-specification.md), [Production readiness](production-readiness.md) |
| **3. Learning and digital delivery** | CAP-04, CAP-05, CAP-06, CAP-11 | Tenants manage courses; learners enquire, receive tenant-controlled admission, attend teaching and obtain permitted bounded digital access. | LearningPlugin domain/API foundations exist. Learner invitation and full instructor/learner storefront workflows remain open. Learner commerce and course/product integration are design proposals; no new schema/API work should begin before the required decisions are accepted. | [ADR-053](../adr/adr-053-learning-plugin-course-domain.md), [ADR-056](../adr/adr-056-course-product-integration-contract.md), [Learning domain](../architecture/learning-domain.md), [Learner commerce contract](../architecture/learner-commerce-domain-contract.md), [MCR Phase 2](marketplace-commerce-revenue-worklist.md) |
| **4. Zero-commission marketplace commerce** | CAP-08, CAP-09, CAP-10 | Customers discover tenant offerings and check out while orders and payments remain in the owning tenant Channel. | Cross-tenant search, attribution and zero-commission ledger foundations exist. The MCR-1.3 backend session-checkout preparation slice is merged; storefront checkout, full two-tenant E2E and Flow B provider/webhook evidence remain open. ADR-055 remains proposed in the reviewed baseline. | [ADR-055](../adr/adr-055-marketplace-commerce-and-revenue-model.md), [MCR worklist](marketplace-commerce-revenue-worklist.md), [Integration G-1/G-2/G-3](integration-gaps-worklist.md#track-g--current-code-audit-follow-ups-baseline-2026-11-16) |
| **5. Marketplace advertising** | CAP-13, CAP-15 | Tenants/approved advertisers buy approved marketplace visibility with auditable spend and reporting. | AdWallet, AdSpendLedger, campaign spend, banner scope, sponsored ranking and Admin/dashboard foundations are recorded. Placement inventory, billable event semantics and reporting remain open. | [Phase 3 audit](phase3-audit.md), [MCR Phase 4](marketplace-commerce-revenue-worklist.md#phase-4--marketplace-advertising) |
| **6. Physical commerce and fulfilment** | CAP-04, CAP-08, CAP-09, CAP-10, CAP-12 | Tenants sell physical learning goods on the marketplace, their own storefront, or both, and fulfil tenant-owned orders. | Product discovery and Vendure commerce foundations exist. Marketplace listing readiness and complete stock/shipping/returns/refund acceptance remain open. Custom-domain hosting is not a prerequisite for marketplace sales. | [ADR-055](../adr/adr-055-marketplace-commerce-and-revenue-model.md), [MCR Phase 3](marketplace-commerce-revenue-worklist.md#phase-3--physical-listing-and-fulfilment) |
| **7. Optional hosting and premium platform services** | CAP-07, CAP-14, CAP-15 | Saa9vi offers optional tenant-domain hosting, branding, support and separately defined platform services. | Some theming and capacity foundations exist. Commercial packaging, domain/TLS operations, support boundaries and service limits remain staged work. | [ADR-043](../architecture/adr-043-tenant-storefront-theming-is-tenant-data.md), [MCR Phase 5](marketplace-commerce-revenue-worklist.md#phase-5--saa9vi-platform-monetization) |

## 3. Cross-programme delivery sequence

This is a dependency order, not a requirement to serialize all engineering work. Independent workstreams may proceed in parallel when their contracts are agreed and no hard dependency is bypassed.

### Gate 0 — Establish a trustworthy baseline

Before promoting any work to release-ready:
- Reinspect the current branch, source and runtime evidence.
- Reconcile source and documentation drift.
- Verify required PostgreSQL, Redis/BullMQ, migrations, secrets, CORS, GraphQL exposure, asset storage, email and backup/restore controls in [Production Readiness](production-readiness.md).
- Keep code, provider-contract and runtime evidence distinct.

### Workstream A — Tenant trust and reachability

1. B-1: central seller route and optional verified custom-domain reachability.
2. B-3: two-tenant E2E for data, order and authorization isolation.
3. B-5: deployed proxy trust correction; prevent client-supplied channel-token substitution.
4. A-1/A-2: verify marketplace seller destination and projection/deep-link completeness.
5. A-3/A-4/A-5: verify marketplace attribution transport and negative paths.

**Unlocks:** safe public tenant routes and the trust foundation for marketplace tenant-channel checkout.

### Workstream B — Tenant-client payment and marketplace checkout

1. G-1/G-2: complete and verify tenant Razorpay settlement and order/customer ownership.
2. G-3: complete the CLI-generated webhook inbox migration, local test/build validation and durable delivery/recovery verification.
3. Run Razorpay Test Mode checkout and real signed webhook delivery, replay and recovery tests.
4. Complete MCR-0.1/MCR-0.3 E2E and MCR-1.3 storefront checkout; verify one-tenant-per-order and 0% commission.
5. Complete MCR-1.4 storefront parity after the common tenant checkout path is accepted.

**Unlocks:** tenant-client online payment and the first complete marketplace checkout journey.

### Workstream C — Vendure-native live classrooms and fixed-fee subscription

1. **Documentation baseline:** ADR-058, the Live Classrooms specification, and the linked architecture/product documents define the Vendure-native target. This is the documentation/ADR PR; it does not change runtime code or schema.
2. **Repair and cutover audit:** inspect the deployed schema and migration history; fix room-slug tenant isolation; inventory PILOS/Keycloak references, current membership consumers and legacy metered/grant billing paths; map existing tenants to an approved plan without inventing assignments.
3. **Subscription entitlement and Razorpay lifecycle:** preserve the effective plan during pending plan changes; add the dedicated classroom service-access grace policy; explicitly handle pause, resume and finite subscription completion; keep marketplace grace separate.
4. **Meeting integrity:** require a valid room for new scheduled sessions and meetings; propagate room IDs through session starts, Admin creation, retries and automatic re-provisioning; share one transactional room reservation path.
5. **Paid-room and learning-room governance:** implement room kind/availability, atomic paid-room allowance and freeze/restore, one protected learning room per tenant, and approved learning-room recording/participant/duration policy.
6. **Dashboard and release verification:** extend the existing Vendure React Dashboard, exercise the full payment-to-meeting lifecycle, preserve historical records, and update production-readiness evidence.

**Unlocks:** a single Vendure-owned commercial and classroom runtime. The existing BigBlueButtonPlugin remains active; it is not retired in this programme.

### Workstream D — Learner commerce and digital fulfilment

1. Accept the admission-first learner commerce contract and course/product design decisions.
2. Complete MCR-2.2 enquiry, tenant notification and trainer-controlled admission without payment-gated initial enrollment.
3. Design MCR-2.1 learner-to-tenant recurring/fixed-term billing separately from tenant-to-Saa9vi `OrganizationSubscription`.
4. Implement MCR-2.3 free-trial reliability and MCR-2.4 digital fulfilment after the access/provenance contract is accepted.
5. Verify tenant isolation, paid-period boundaries, renewals, failure, cancellation, refunds/chargebacks and entitlement expiry.

**Unlocks:** optional paid continuation and a complete learner-facing learning-commerce journey.

### Workstream E — Physical commerce, advertising and optional services

1. MCR-3.1/MCR-3.2: accept physical listing readiness and verify tenant inventory/shipping/returns/refunds.
2. MCR-4.1/MCR-4.2: accept placements and billable impression/click semantics before usage charging.
3. MCR-4.3: advertiser UX, moderation and reporting.
4. MCR-5.1 and related premium service work: package optional custom-domain hosting and platform services without making them prerequisites for marketplace participation.

**Unlocks:** broader commerce and Saa9vi monetization beyond the first digital/marketplace slices.

## 4. Vendure-native live-classroom sequence and non-negotiable gates

ADR-058 retains the fixed monthly tenant subscription basis and selects the existing Vendure BigBlueButtonPlugin as the production classroom operations system. Meeting count, duration, participant count and attendee-hours do not calculate the monthly tenant subscription amount. Historical BBB usage and billing facts remain retained and immutable.

| Stage | Required outcome | Exit condition |
|---|---|---|
| Documentation/ADR baseline | ADR-058 and the Live Classrooms specification supersede the PILOS/Keycloak production architecture | Architecture references and this roadmap agree; no runtime/schema change is claimed by the documentation PR |
| Step 1 — repair main | Tenant-safe room slug uniqueness; inventory and safely retire obsolete PILOS/Keycloak assumptions; inspect deployed schema | Fresh and upgraded database paths verified; foreign room lookups cannot return another tenant's room |
| Steps 2–3 — subscription gate and Razorpay | Fixed-fee access evaluator, explicit tenant cutover, safe plan changes, paused/resumed/completed handling and separate classroom grace | All subscription states and alternate meeting-start paths have deterministic test evidence |
| Step 4 — meeting-to-room integrity | New scheduled sessions and meetings are room-bound; all starts/retries share transactional room reservation | Concurrent starts create at most one live meeting and one BBB create operation per room |
| Step 5 — paid rooms | Plan-linked `maxPaidRooms`, atomic create/restore, downgrade freeze and archive behavior | Parallel create/restore cannot exceed active allowance; frozen rooms remain retained but unavailable |
| Step 6 — learning room | Exactly one protected learning room per tenant, with approved recording/duration/participant policy | Migration preserves existing learner/product/session relationships; server-side BBB behavior is verified |
| Step 7 — Dashboard | Extend Vendure React Dashboard for operator and tenant administration | Dashboard values and permissions match server-enforced policy; no secrets are exposed |
| Later — operator enhancements | Room Types, server pools and advanced retention tooling | Implement only after core billing and meeting lifecycle are stable |

**Do not remove or disable the existing BigBlueButtonPlugin.** It remains the production classroom runtime under ADR-058. Do not claim that subscription gates, fixed-fee cutover or room policies are implemented until their implementation PRs and migration/test evidence are accepted.

### Superseded usage-billing item

The prior MCR-5.2 proposal for grant-based/prepaid/metered BBB usage packaging is not the current tenant subscription billing direction. Do not implement attendee-hour or per-meeting invoices. Historical grant and usage records remain available for audit. Operational capacity limits and plan entitlements are separate from the fixed monthly price.

## 5. Release and completion rules

- A programme may have a merged implementation foundation while its provider or production gates remain open.
- A merged PR is not a story's `VERIFIED` or `RELEASED` state. Apply the [Engineering Story Standard](engineering-story-standard.md) and record evidence in the canonical source.
- R2 recurring tenant subscription, R3 one-time commerce and R4 BBB access/usage evidence must remain independently attributable.
- Do not combine local/feature-branch reports with current-main source verification.
- Do not enable tenant-client checkout without provider and webhook recovery evidence.
- Keep BigBlueButtonPlugin as the production classroom runtime under ADR-058; do not plan its retirement as part of PILOS migration.
- Keep cross-tenant marketplace parent checkout deferred until separate orders, payment attempts, refunds and fulfilment orchestration are designed.
- Preserve zero-commission tenant-client commerce.
- Preserve immutable billing facts and historical BBB records; no destructive cleanup is authorised by this roadmap.

## 6. Source-of-truth documents

| Question | Canonical source |
|---|---|
| What does Saa9vi provide to actors? | [Platform Story](../product/platform-story.md) |
| What capabilities make up the product? | [Platform Capability Map](../product/platform-capability-map.md) |
| What should be acted on next? | [What Next — Master Delivery Plan](../what-next.md) |
| What is the marketplace commerce policy? | [ADR-055](../adr/adr-055-marketplace-commerce-and-revenue-model.md) and [Marketplace Commerce Policy](../product/marketplace-commerce-policy.md) |
| What should engineering implement in integration work? | [Integration Gaps Worklist](integration-gaps-worklist.md) |
| What should engineering implement in marketplace/learner commerce? | [Marketplace Commerce & Revenue Worklist](marketplace-commerce-revenue-worklist.md) |
| What governs Vendure-native live classrooms? | [ADR-058](../adr/adr-058-vendure-native-live-classrooms.md) and [Live Classrooms specification](saa9vi-live-classrooms-specification.md) |
| Is the platform ready to release? | [Production Readiness](production-readiness.md) |
| What has shipped? | [Release Notes](release-notes.md) |

## 7. Historical detail

The detailed chronological status narrative previously embedded in this roadmap is preserved in [the 16 November 2026 roadmap archive](archive/roadmap-2026-11-16.md). That snapshot is historical evidence, not the current delivery sequence.
