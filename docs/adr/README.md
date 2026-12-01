# Saa9vi Documentation Baseline and ADR Index

**Updated:** 1 December 2026  
**Authority:** ADR-059 governs decision control and the greenfield implementation strategy.  
**Purpose:** This index is the entry point for current product and architecture decisions in the beta/reference repository. It is not a claim that every target decision is implemented.

## 1. Read in this order

1. [Platform Story](../product/platform-story.md) — actors, journeys and product outcomes.
2. [Platform Capability Map](../product/platform-capability-map.md) — stable capability taxonomy.
3. [ADR-059 — Clean Baseline and Decision Governance](adr-059-clean-baseline-and-decision-governance.md) — how decisions and the greenfield implementation are governed.
4. [ADR-058 — Vendure-Native Live Classrooms](adr-058-vendure-native-live-classrooms.md) — current classroom architecture direction.
5. [Clean Rebuild Blueprint](../architecture/clean-rebuild-blueprint.md) — detailed greenfield design input; align it with ADR-059 before implementation.
6. [Roadmap](../implementation/roadmap.md) — strategic sequence, not task-level status.
7. [Production Readiness](../implementation/production-readiness.md) — release evidence.

## 2. Current decision register

| Decision | Current status | Authority / note |
|---|---|---|
| Clean implementation and decision governance | ACCEPTED | [ADR-059](adr-059-clean-baseline-and-decision-governance.md) |
| Vendure-native Live Classrooms ownership and fixed-fee billing basis | ACCEPTED as currently recorded; commercial conflict raised by proposed attendee-meter direction | [ADR-058](adr-058-vendure-native-live-classrooms.md). Do not implement attendee-meter billing until a superseding ADR is accepted |
| PILOS + Keycloak production identity/meeting boundary | SUPERSEDED | [ADR-057](adr-057-pilos-keycloak-monthly-subscription-gating.md); historical record only |
| Tenant seller payment model and separation of platform vs tenant collections | Review required against current product story | [ADR-051](adr-051-seller-payment-model.md) |
| Learning domain ownership | Review required before clean V1 import | [ADR-053](adr-053-learning-plugin-course-domain.md) |
| Per-tenant Razorpay Flow B | Review required before clean V1 import | [ADR-054](adr-054-per-tenant-razorpay-flow-b.md) |
| Marketplace commerce and revenue model | PROPOSED in current documented baseline | [ADR-055](adr-055-marketplace-commerce-and-revenue-model.md) |
| Course/Product integration contract | PROPOSED in current documented baseline | [ADR-056](adr-056-course-product-integration-contract.md) |
| Older billing/provider/marketplace ADRs in `docs/architecture` | Historical/current status to be reconciled | Do not treat file location or numbering as acceptance evidence |

**Important:** "Review required" means do not blindly copy the decision into the clean baseline. It does not mean the decision is automatically rejected or that existing production behavior may be changed. The revised product story/capability map proposes BBB attendee-usage billing, which conflicts with ADR-058 D5 and its fixed-fee alternative. That proposal does not override ADR-058; a new billing ADR must be reviewed and accepted before implementing a meter or changing current billing behavior.

## 3. Canonical document locations

- Product story and capability vocabulary: `docs/product/`
- ADRs: `docs/adr/`
- Domain architecture and technical contracts: `docs/architecture/`
- Implementation worklists and evidence: `docs/implementation/`

The beta repository contains historical duplicates and legacy documents outside this convention. This PR does not move or delete them. The clean repository must use one canonical location per document type as specified by ADR-059.

## 4. Change control

- Never change an accepted ADR's meaning by editing it in place.
- A durable reversal requires a new ADR that names the superseded decision and covers data, code, migration, compatibility and rollout consequences.
- Implementation status belongs in the worklist and must cite verifiable build/test/runtime evidence.
- Product-story changes must update the Platform Story and Capability Map in the same documentation PR.
- No implementation PR may invent a business default for an open decision.

