# Saa9vi Product & Engineering Roadmap

**Updated:** 30 November 2026  
**Baseline:** `main` at `57cbee6d267d01ad241d74c7b1b3e54780e9c4b4` (documentation alignment branch is based on this main head)

> **Purpose:** Show the strategic programmes, their current state and their exit outcomes. This file is not a task tracker and does not repeat detailed implementation checklists.

## How to read this roadmap

- **Implemented foundation** means the repository contains the relevant backend/UI capability; it does not imply production readiness.
- **Open** means a known implementation or verification gap remains.
- **Proposed** means an agreed product direction or target architecture has not yet been implemented.
- Detailed work and acceptance criteria belong in the linked worklists. Production evidence belongs only in `production-readiness.md`.

## Programme roadmap

| Programme | Target outcome | Current state | Canonical execution source |
|---|---|---|---|
| **1. Tenant foundation and reachability** | A tenant can register, configure its academy and be reached through the central marketplace route or its verified custom domain. | Registration, Channel=Tenant and custom-domain mapping foundations exist. Storefront onboarding, route contract and deployed proxy verification remain open. Generated `*.saa9vi.com` seller storefront subdomains are retired. | [Integration gaps — Tracks A/B](integration-gaps-worklist.md), [G1 hostname decision](g1-hostname-contract-decision.md) |
| **2. Saa9vi subscriptions and PILOS operations** | Tenants pay a fixed monthly Saa9vi subscription; authorised moderators use the shared PILOS service while the tenant entitlement is active. PILOS owns rooms, meetings, attendance and recordings. | Vendure subscription and tenant entitlement projection foundations exist. The Vendure-side PR6 sync implementation is under development; PR6-G reliability corrections, merged-code verification, PILOS-side receiver/enforcement evidence and production release gates remain open. BBB retirement is gated on those outcomes. Historical BBB usage records remain retained and do not determine the new monthly subscription amount. | [ADR-057](../adr/adr-057-pilos-keycloak-monthly-subscription-gating.md), [PR1 BBB/PILOS audit](pr1-bbb-retirement-pilos-integration-audit.md), [Production readiness](production-readiness.md) |
| **3. Learning and digital delivery** | Tenants manage courses and services; learners trial, subscribe/enroll, attend classes and access content for the valid period. | LearningPlugin backend entities, Admin APIs and authenticated learner reads exist. Learner invitation/self-enrollment, the complete learner storefront, and learner-to-tenant recurring subscriptions remain open. | [ADR-053](../adr/adr-053-learning-plugin-course-domain.md), [Learning domain](../architecture/learning-domain.md), [MCR worklist](marketplace-commerce-revenue-worklist.md) |
| **4. Zero-commission marketplace commerce** | Learners and customers discover tenant products and can check out on the marketplace while orders and payments remain in the owning tenant Channel. | Search, attribution and zero-commission ledger foundations exist. Marketplace-hosted tenant-channel checkout is a proposed target; Flow B tenant payment settlement/webhooks are incomplete. | [ADR-055](../adr/adr-055-marketplace-commerce-and-revenue-model.md), [MCR worklist](marketplace-commerce-revenue-worklist.md), [Integration Track G](integration-gaps-worklist.md#track-g--current-code-audit-follow-ups-baseline-2026-11-16) |
| **5. Marketplace advertising** | Tenants/advertisers buy homepage, collection, sub-collection, sponsored listing and product/course detail placements with auditable spend. | AdWallet, AdSpendLedger, campaign spend, banner scope, sponsored boost and Admin/dashboard foundations are present. Remaining placement inventory, impression/click semantics and reporting are tracked separately. | [Phase 3 audit](phase3-audit.md), [MCR worklist](marketplace-commerce-revenue-worklist.md) |
| **6. Physical commerce and fulfilment** | Tenants can sell books and physical goods on the marketplace, their own storefront, or both, while fulfilling orders themselves. | Product discovery and Vendure commerce foundations exist; marketplace listing-readiness policy and complete physical fulfilment acceptance need implementation/verification. Custom-domain hosting is not a prerequisite for marketplace sales. | [ADR-055](../adr/adr-055-marketplace-commerce-and-revenue-model.md), [MCR worklist](marketplace-commerce-revenue-worklist.md) |
| **7. Premium services and scale** | Saa9vi monetizes optional tenant-domain storefront hosting, premium capacity/support and future platform capabilities. | Some theming and capacity foundations exist. Commercial packaging, operational limits and scale features remain staged work. | [ADR-043](../architecture/adr-043-tenant-storefront-theming-is-tenant-data.md), [ADR-047](../architecture/adr-047-bbb-attendee-hour-billing.md), [MCR worklist](marketplace-commerce-revenue-worklist.md) |

## Delivery order

1. **Establish reliable tenant reachability and onboarding.** Keep the retired generated-subdomain model retired. The central `/sellers/{tenantSlug}` route is the fallback storefront identity; a seller-owned verified custom domain is optional.
2. **Complete tenant-client payment collection (Flow B).** Finish the tenant PaymentMethodHandler, settlement, order-customer ownership proof and tenant webhook/reconciliation path before enabling real tenant checkout.
3. **Implement marketplace tenant-channel checkout.** Marketplace UI may host checkout, but each initial cart/order belongs to one tenant Channel. Do not create tenant-owned orders in the default marketplace Channel.
4. **Build the learner subscription and digital fulfilment lifecycle.** Keep learner subscriptions separate from tenant-to-Saa9vi `OrganizationSubscription`; retain free trials as no-payment, bounded access by default.
5. **Complete physical listing readiness and fulfilment.** Allow marketplace, tenant storefront or both, gated by tenant opt-in, payment readiness, inventory, shipping, tax and returns policy.
6. **Expand advertising inventory and measurement.** Define valid billable impressions/clicks before enabling CPC/CPM charging.
7. **Package optional hosting and premium platform services.** Keep tenant-domain hosting optional. Preserve historical BBB usage facts, but do not calculate the fixed monthly PILOS subscription from meeting or attendee usage.

## PILOS migration sequence

The PILOS migration is governed by ADR-057 and is delivered separately from marketplace/learner commerce work:

1. **PR6 — Initial Vendure synchronization:** tenant entitlement projection, outbox/delivery foundation, lifecycle listener, reconciliation/dashboard and identity-to-Channel administration. The initial implementation has been supplied in the local working tree; it is not treated as production-ready on the basis of TypeScript compilation or server startup alone.
2. **PR6-G — Reliability gate:** retry due failed events, atomic claim/lease recovery, committed-state payload snapshots, complete lifecycle coverage, tenant-wide monotonic versioning, read-only assessment plus idempotent repair, truthful remote-delivery confirmation, and working dashboard retry.
3. **PILOS-side acceptance:** verify the Laravel tenant entitlement receiver, persistence, stale-version rejection, duplicate idempotency, finite expiry and backend enforcement of both tenant entitlement and moderator membership/role.
4. **PR7 — BBB retirement:** remove Vendure BBB operational code only after PR6/PR6-G and PILOS-side acceptance are complete. Preserve historical BBB billing and audit records.
5. **PR8/PR9 — Data and release gates:** review/apply schema changes only through `npx vendure migrate`; then complete tenant lifecycle, isolation, renewal/expiry and production deployment verification.

## Release and completion rules

- A roadmap programme may be implementation-complete while its live-provider or production-readiness gates remain open.
- Do not treat code presence, schema presence or unit tests as production evidence.
- Keep cross-tenant marketplace purchases out of the initial scope until independent tenant orders, payment attempts, refunds and fulfilment are designed.
- Keep tenant-client commission at 0%. Saa9vi revenue streams are tenant SaaS subscriptions, advertising, optional tenant-domain storefront hosting, BBB usage/capacity and optional platform services.

## Source-of-truth documents

| Question | Document |
|---|---|
| What does the product do? | [Platform story](../product/platform-story.md) |
| What is the marketplace commerce policy? | [ADR-055](../adr/adr-055-marketplace-commerce-and-revenue-model.md) and [policy](../product/marketplace-commerce-policy.md) |
| What should engineering implement next in commerce? | [MCR implementation worklist](marketplace-commerce-revenue-worklist.md) |
| What are the broader integration gaps? | [Integration gaps worklist](integration-gaps-worklist.md) |
| Is the system ready to release? | [Production readiness](production-readiness.md) |
| What has shipped? | [Release notes](release-notes.md) |

## Historical detail

The detailed build-order checklists and status narrative formerly embedded in this roadmap are preserved in [the 16 November 2026 roadmap archive](archive/roadmap-2026-11-16.md). That snapshot is historical and must not be used as the current task list.
