# Saa9vi Master Delivery Plan — What Next

**Updated:** 30 November 2026  
**Repository baseline:** `main` at `fd83295c5d41c858ae8287074a43a2631c2ddb80`  
**Related roadmap:** [Product & Engineering Roadmap](implementation/roadmap.md)

> **Purpose:** Provide one current, prioritized entry point for the next delivery actions across Saa9vi. This document orders the work and identifies dependencies; it does not duplicate implementation checklists or release evidence.

## 1. How to use this plan

There are four complementary planning sources:

| Source | Owns |
|---|---|
| **This document — What Next** | Immediate priorities, cross-workstream order and the next dependency to close |
| [Product & Engineering Roadmap](implementation/roadmap.md) | Strategic programmes, capability alignment and dependency sequence |
| [Integration Gaps Worklist](implementation/integration-gaps-worklist.md) and [Marketplace Commerce & Revenue Worklist](implementation/marketplace-commerce-revenue-worklist.md) | Detailed implementation tasks, acceptance criteria and task-level status |
| [Production Readiness](implementation/production-readiness.md) | Release gates and code/provider/runtime evidence |

The [Platform Story](product/platform-story.md) describes actor journeys. The [Platform Capability Map](product/platform-capability-map.md) gives those outcomes stable `CAP-01`–`CAP-15` identifiers. The [Engineering Story Standard](implementation/engineering-story-standard.md) and [Engineering Story Template](implementation/engineering-story-template.md) provide the accepted engineering-story convention.

**Do not create a second status checklist.** Update a task only in its canonical worklist; update release evidence only in Production Readiness. This document may summarize a task's current state, but its linked worklist remains the detailed status owner.

**Story-ID rule:** Existing programme references such as `G-1/G-2/G-3`, `MCR-1.3`, `MCR-2.1/MCR-2.2` and `PR6/PR6-G` remain unchanged. PR14 adopted the engineering-story standard. PR15 allocates the first capability-linked IDs beside those references in their canonical worklists; each story has one primary capability and one canonical owner.

**PR15 first decomposition:** Vendure-native Live Classrooms — governed by [ADR-058](adr/adr-058-vendure-native-live-classrooms.md) and the [Live Classrooms specification](implementation/saa9vi-live-classrooms-specification.md); Flow B — `CAP-08-S01`–`CAP-08-S03` ([Integration G-1/G-2/G-3](implementation/integration-gaps-worklist.md#track-g--current-code-audit-follow-ups-baseline-2026-11-16)); marketplace checkout — `CAP-10-S01`; learner billing/admission/access — `CAP-08-S04`, `CAP-05-S01`, `CAP-11-S01` ([MCR worklist](implementation/marketplace-commerce-revenue-worklist.md)). Detailed criteria and status remain in those canonical worklists.

## 2. Current baseline and known state

This is a documentation baseline, not a fresh end-to-end code or runtime audit. Status statements below are deliberately limited to evidence described by the current `main` documentation and linked worklists.

| Workstream | Current documented state | Open outcome |
|---|---|---|
| **Tenant identity and storefront reachability** | Channel = Tenant is binding. Generated `{tenantSlug}.saa9vi.com` seller subdomains are retired. The central `/sellers/{tenantSlug}` route and verified seller-owned custom domain are the intended destinations. | Complete B-1 reachability, B-3 two-tenant isolation E2E and B-5 deployed proxy trust verification. The B-5 worklist records a deployed-vhost configuration gap. |
| **Vendure-native Live Classrooms** | ADR-058 is accepted: SubscriptionPlugin owns the fixed monthly tenant subscription; BigBlueButtonPlugin owns rooms, sessions, meetings, attendance, recording metadata and BBB lifecycle. PILOS/Keycloak are not production dependencies. | The architecture/specification baseline is documented. The room allowance, flat-fee cutover, service-access gate, Razorpay lifecycle hardening, meeting-to-room integrity and Dashboard work remain implementation tasks. Do not claim the target gates are already implemented. |
| **Tenant-client payment collection (Flow B)** | The integration worklist records G-1 and G-3 implementations on a PR branch, with local verification outstanding; G-2 is recorded as implemented with 10/10 focused tests reported by the user. | Complete the G-1 build/test verification; generate and inspect the G-3 ChannelAware webhook migration through Vendure CLI; run G-3 tests and real Razorpay Test Mode checkout, signed webhook, replay and recovery verification. Do not claim production readiness yet. |
| **Marketplace tenant-channel checkout** | The first MCR-0.1/MCR-0.3/MCR-1.3 backend slice was merged in PRs #19 and #20. It prepares the owning tenant's cart; it is not the complete storefront checkout. | Complete the marketplace projection test rerun with `PaymentsPlugin`, full two-tenant Shop API E2E, and the storefront path through tenant payment and order confirmation. ADR-055 remains proposed in the reviewed baseline. |
| **Learner admission and digital commerce** | LearningPlugin backend foundations exist. The learner-commerce contract and ADR-056 remain proposals in the reviewed documentation. | Accept the admission-first commercial/access contracts before adding entities, API fields or migrations. Complete learner enquiry, trainer-controlled admission, paid continuation, trial and digital fulfilment as separate outcomes. |
| **Advertising** | AdWallet, AdSpendLedger, campaign, sponsored-ranking and banner-scope foundations are recorded. | Finalize eligible inventory and explicit, deduplicated, fraud-resistant impression/click semantics before usage-based ad charging. |
| **Physical commerce** | Tenant-channel product and commerce foundations exist. | Define listing readiness and verify tenant-owned inventory, shipping, delivery, cancellation, returns and refunds. |
| **Production readiness** | The Production Readiness document reports the platform as **NOT READY** and contains dated evidence from earlier baselines. | Re-run and refresh the relevant evidence against the current source and target deployment before making a release decision. |

## 3. Prioritized delivery order

The first three workstreams below can proceed in parallel where their contracts permit. Their integration and launch gates are linked; do not interpret the table as permission to enable checkout or remove BBB before the relevant evidence exists.

### Priority 0 — Tenant trust boundary and reachability

**Capability alignment:** CAP-01, CAP-03, CAP-09, CAP-10, CAP-14

1. **B-1 — Tenant storefront reachability:** verify the central seller route for tenants without a custom domain and the verified custom-domain path for tenants that have one.
2. **B-3 — Multi-tenant storefront isolation:** create at least two tenants through supported APIs and test seller identity, CMS, products, sessions, carts, checkout, orders, payment methods, entitlements and customer visibility.
3. **B-5 — Production proxy trust:** correct and verify the deployed proxy/vhost so a client-supplied channel token cannot select another tenant. The worklist's live probe showed the reference trust boundary but also recorded a deployed-vhost gap.
4. **A-1/A-2 — Marketplace destination and projection:** verify seller destinations and required projection/deep-link fields; reindex existing documents through the supported marketplace mechanism where needed.
5. **A-3/A-4/A-5 — Attribution transport:** verify valid, tampered, expired and cross-channel marketplace references through to the tenant-owned order. Attribution must never select the payee or Channel.

**Exit condition:** tenant identity is resolved server-side; seller routes work; cross-tenant access and channel-header spoofing are rejected; attribution is verified independently of payment ownership.

Canonical detail: [Integration Gaps — Tracks A/B](implementation/integration-gaps-worklist.md).

### Priority 0 — Flow B tenant-client payment collection

**Capability alignment:** CAP-08, CAP-10, CAP-15

1. **G-1 — Tenant Razorpay settlement:** execute the focused settlement tests and full backend build for the `tenant-razorpay` PaymentMethodHandler. Keep platform Flow A credentials and handler separate.
2. **G-2 — Order/customer ownership:** retain the service-level authenticated customer and Channel ownership checks. Re-run the focused regression suite when the G-1/G-3 branch is integrated.
3. **G-3 — Webhook and recovery:** generate the `TenantPaymentWebhookEvent` and Channel join-table migration using `npx vendure migrate --generate`; inspect and commit the generated result. Verify raw-body signature checking, persist-before-enqueue, deduplication, worker claim/lease, retry and manual-review paths.
4. **Provider verification:** run a real Razorpay Test Mode tenant checkout and configure a signed `payment.captured` webhook. Verify valid, invalid, duplicate, delayed and replayed delivery, including database/queue failure and recovery.
5. **Concurrency follow-up:** address and test the known concurrent first-use payment-ID reservation race. Do not describe sequential duplicate rejection as proof of atomic concurrent replay protection.

**Exit condition:** the migration is applied through the approved Vendure CLI path in the target test environment; the supported Shop API lifecycle settles only the correct tenant order; signed provider events recover state idempotently; tenant isolation and recovery are demonstrated. Unit tests or provider-order creation alone are insufficient.

Canonical detail: [Integration G-1/G-2/G-3](implementation/integration-gaps-worklist.md#track-g--current-code-audit-follow-ups-baseline-2026-11-16) and [ADR-054](adr/adr-054-per-tenant-razorpay-flow-b.md).

### Priority 0 — Complete the first marketplace checkout journey

**Capability alignment:** CAP-04, CAP-08, CAP-09, CAP-10

1. Close the MCR-0.1/MCR-0.3 test-harness follow-up, including registering `PaymentsPlugin` so the test configuration includes `ManageTenantPaymentAccount`.
2. Complete MCR-1.3's storefront sequence: resolve the tenant, use its Channel cart, continue through the normal Shop API payment lifecycle, and confirm the tenant-owned order.
3. Run full two-tenant Shop API E2E for customer identity, cart separation, Channel switching, payment-method eligibility, order ownership and 0% commission attribution.
4. Complete MCR-1.4 storefront parity after the core tenant-channel checkout is verified.
5. Keep the first checkout scope at one tenant per cart/order. Cross-tenant parent checkout remains deferred.

**Blocking dependencies:** Flow B G-1/G-2/G-3 and the relevant tenant trust/route checks above.

**Exit condition:** a real end-to-end test purchase from the marketplace creates and settles the correct tenant-channel order through the tenant's payment account, with no commission and no cross-tenant data exposure.

Canonical detail: [Marketplace Commerce & Revenue — MCR-0/MCR-1](implementation/marketplace-commerce-revenue-worklist.md).

### Priority 0 — Vendure-native Live Classrooms and fixed-fee access

**Capability alignment:** CAP-03, CAP-06, CAP-07, CAP-15

1. **Documentation/ADR baseline:** ADR-058 and the [Live Classrooms specification](implementation/saa9vi-live-classrooms-specification.md) define the target ownership and build sequence. This documentation PR does not change runtime code or schema.
2. **Step 1 — Repair main:** scope room slug uniqueness to the owning organization; inspect deployed schema/migration history; inventory obsolete PILOS/Keycloak references and current membership consumers; remove obsolete runtime dependencies only through reviewed implementation work.
3. **Steps 2–3 — Subscription and Razorpay:** establish the fixed-fee cutover for existing tenants; enforce one shared classroom entitlement before enqueue and again in the worker; preserve the old effective plan during pending plan changes; handle pause/resume/completion and approved grace behavior.
4. **Step 4 — Meeting-to-room integrity:** require a valid room for new scheduled sessions and meetings; propagate room IDs through all start/retry paths; centralize transactional room reservation and one-live-meeting enforcement.
5. **Steps 5–6 — Room governance:** add paid-room allowance and freeze/restore; classify exactly one learning room per tenant; enforce participant, duration and recording policy on the server/BBB create request.
6. **Step 7 — Dashboard:** extend the Vendure React Dashboard for plan status, room usage, downgrade retention, server health, running meetings and read-only recordings.

**Exit condition:** a tenant's fixed subscription and approved plan govern new paid room/class operations through every API and worker path; existing running meetings and history are preserved; tenant owner renewal remains available. Keep all unapproved plan prices, tax treatment, numeric caps and grace rules out of production constants until approved.

Canonical detail: [ADR-058](adr/adr-058-vendure-native-live-classrooms.md) and [Live Classrooms specification](implementation/saa9vi-live-classrooms-specification.md).

### Priority 1 — Learner admission, paid continuation and digital fulfilment

**Capability alignment:** CAP-04, CAP-05, CAP-06, CAP-08, CAP-11

1. Accept or revise the learner admission and commerce decisions in the [Learner Commerce Domain Contract](architecture/learner-commerce-domain-contract.md) and proposed [ADR-056](adr/adr-056-course-product-integration-contract.md).
2. Resolve open course/product, variant/fulfilment, digital shipping, paid-continuation eligibility and refund/manual-resolution decisions before implementation.
3. Implement enquiry and tenant notification without creating enrollment or access.
4. Implement trainer/admin-controlled invitation and zero-cost admission separately from paid continuation.
5. Design and implement learner-to-tenant recurring/fixed-term commercial lifecycle separately from tenant-to-Saa9vi `OrganizationSubscription`.
6. Complete bounded trial and digital fulfilment only after their entitlement and retry/reconciliation contracts are accepted.

**Hard rule:** do not add learner-commerce entities, GraphQL fields or migrations merely because a proposal describes them. The worklist explicitly requires policy acceptance first.

Canonical detail: [MCR Phase 2](implementation/marketplace-commerce-revenue-worklist.md#phase-2--learner-subscriptions-and-digital-fulfilment), [ADR-053](adr/adr-053-learning-plugin-course-domain.md), [ADR-056](adr/adr-056-course-product-integration-contract.md), and the [Learner Commerce Domain Contract](architecture/learner-commerce-domain-contract.md).

### Priority 1 — Physical commerce and fulfilment

**Capability alignment:** CAP-04, CAP-08, CAP-09, CAP-10, CAP-12

1. Complete MCR-0.2's product, billing and fulfilment taxonomy before introducing new mapping/schema.
2. Define tenant opt-in and marketplace listing readiness for product publication, payment readiness, inventory, shipping/delivery, tax and returns/refunds.
3. Verify tenant-owned stock allocation, picking, packing, dispatch, delivery, cancellation, returns and refunds.
4. Preserve one tenant per initial cart/order and keep physical fulfilment separate from digital entitlement expiry.

**Dependencies:** tenant payment and marketplace checkout foundations, accepted product taxonomy and fulfilment contracts.

Canonical detail: [MCR Phase 3](implementation/marketplace-commerce-revenue-worklist.md#phase-3--physical-listing-and-fulfilment).

### Priority 1/2 — Advertising and sponsored visibility

**Capability alignment:** CAP-13, CAP-15

1. Finalize approved placement inventory and campaign rules.
2. Define impression visibility, deduplication, bot filtering and click validation before usage-based charging.
3. Reconcile event charges to AdWallet and immutable AdSpendLedger.
4. Build advertiser setup, moderation and reporting after measurement semantics are dependable.

**Dependency:** no CPC/CPM charging until billable-event semantics are explicit and auditable.

Canonical detail: [MCR Phase 4](implementation/marketplace-commerce-revenue-worklist.md#phase-4--marketplace-advertising) and [Phase 3 audit](implementation/phase3-audit.md).

### Priority 2 — Optional hosting and other platform services

**Capability alignment:** CAP-07, CAP-14, CAP-15

Package custom-domain hosting, branding, support, capacity/limits and other optional Saa9vi services independently. Marketplace listing and sales must not require paid custom-domain hosting.

**Billing correction:** ADR-057 supersedes the previous grant-minute/attendee-hour model as the current PILOS subscription billing basis. Do not implement the old MCR-5.2 usage-based BBB subscription packaging as written. Historical usage records remain retained; plan limits/capabilities may be defined separately from meeting-based invoice calculations. The detailed MCR worklist requires a later consistency update.

Canonical detail: [MCR Phase 5](implementation/marketplace-commerce-revenue-worklist.md#phase-5--saa9vi-platform-monetization), [ADR-043](architecture/adr-043-tenant-storefront-theming-is-tenant-data.md), and [ADR-057](adr/adr-057-pilos-keycloak-monthly-subscription-gating.md).

## 4. Cross-workstream dependency map

| Prerequisite | Enables | Must not be bypassed |
|---|---|---|
| B-1/B-3/B-5 tenant reachability and trust | Public tenant pages, marketplace routing and safe tenant-channel checkout | No client-selected Channel; no retired generated seller subdomains |
| G-1/G-2/G-3 plus migration and provider evidence | Tenant-client online payment and marketplace checkout completion | No production enablement from provider-order creation or unit tests alone |
| MCR-0.2 accepted product/fulfilment taxonomy | General course, digital and physical product purchase/fulfilment | No speculative mapping entities or schema |
| Subscription entitlement, Razorpay lifecycle and BBB room/meeting integrity | Paid-room governance and Dashboard rollout | Keep BigBlueButtonPlugin active as the production classroom runtime |
| Learner admission and access decisions accepted | MCR-2.1/MCR-2.2/MCR-2.4 implementation | Payment must not create initial academic admission |
| Approved inventory and billable event semantics | Usage-based advertising charges | An API/search result is not a billable impression |
| Domain verification/hosting policy | Optional tenant-domain hosting | Hosting eligibility must not gate marketplace listing |

## 5. Release gates and completion discipline

- [Production Readiness](implementation/production-readiness.md) remains the sole release-evidence checklist. This master plan does not replace it.
- Keep R2 recurring tenant subscription, R3 one-time commerce and R4 BBB paid-access/usage evidence independently attributable.
- Recheck every historical verification claim against the exact current source baseline and intended runtime before changing a release status.
- Use the evidence labels in Production Readiness: `CODE VERIFIED`, `DOCUMENTATION VERIFIED`, `PROVIDER CONTRACT VERIFIED`, `RUNTIME VERIFIED`, `NOT VERIFIED`, `BLOCKED` and `CODE/DOC DRIFT`.
- Keep the application-data mutation policy: use approved Vendure Admin/Shop GraphQL/API paths; no direct SQL DML for business data.
- Use `npx vendure migrate` for schema changes. Generate, inspect, commit and apply migrations through the approved CLI process.
- Keep Flow A (tenant → Saa9vi) separate from Flow B (customer → tenant); Saa9vi's tenant-client commission remains 0%.
- Preserve immutable billing facts and historical BBB records. Do not remove BBB tables/entities without an accepted retention and migration plan.

## 6. Canonical worklist ownership

| Work | Detailed source |
|---|---|
| Tenant reachability, storefront isolation, proxy trust, marketplace routing/attribution, Flow B G-1/G-2/G-3, role repair, LearningPlugin API gaps | [Integration Gaps Worklist](implementation/integration-gaps-worklist.md) |
| Product taxonomy, marketplace checkout, learner commerce, digital/physical fulfilment, advertising, optional monetization and E2E commerce matrix | [Marketplace Commerce & Revenue Worklist](implementation/marketplace-commerce-revenue-worklist.md) |
| Vendure-native Live Classrooms architecture and build order | [ADR-058](adr/adr-058-vendure-native-live-classrooms.md) and [Live Classrooms specification](implementation/saa9vi-live-classrooms-specification.md) |
| Strategic programmes and cross-programme dependencies | [Roadmap](implementation/roadmap.md) |
| Release and runtime evidence | [Production Readiness](implementation/production-readiness.md) |
| Completed work summaries | [Release Notes](implementation/release-notes.md) |

## 7. Historical records

The long chronological execution notes previously kept in this file are preserved in [the 16 November 2026 What Next archive](implementation/archive/what-next-2026-11-16.md). That archive and older roadmap snapshots are historical evidence, not the current delivery order.
