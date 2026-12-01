# ADR-059 — Saa9vi Clean Baseline, Decision Governance and Greenfield Implementation

**Status:** ACCEPTED — process and repository strategy  
**Date:** 1 December 2026  
**Deciders:** Saa9vi platform architecture  
**Supersedes:** No product or domain ADR. This ADR governs how the next implementation baseline is established and how future decisions are recorded.  
**Related:** ADR-051, ADR-053, ADR-054, ADR-055, ADR-056, ADR-058; [Clean Rebuild Blueprint](../architecture/clean-rebuild-blueprint.md); [Platform Story](../product/platform-story.md); [Capability Map](../product/platform-capability-map.md)

## 1. Context

Saa9vi has accumulated substantial implementation and documentation across several architectural directions. Examples include a PILOS/Keycloak production direction later replaced by Vendure-native Live Classrooms, legacy BBB grant/attendee-hour billing alongside a fixed monthly subscription direction, multiple implementation plans, and detailed design decisions that have not all been translated into verified runtime behavior.

The repository currently contains two ADR locations (`docs/adr` and `docs/architecture`), two documents named Platform Story in different locations, numerous worklists and implementation audits, and a historical PILOS retirement audit whose original direction is superseded by ADR-058. Some decisions are accepted, some proposed, some superseded, and some are merely implementation assumptions. Their status is not always obvious to an engineer starting a task.

Repeatedly editing accepted ADRs to reflect implementation discoveries makes it difficult to identify the stable product contract. It also encourages speculative code, schema, configuration and dependencies to be added before the associated user outcome and responsibility boundary are stable.

A fresh Vendure skeleton is a sensible implementation reset. It is not a reason to erase the beta repository, discard evidence, or declare all previous work incorrect. The existing repository is a reference implementation and evidence archive. The new implementation should copy only capabilities that pass an explicit inventory and acceptance process.

The existing [Clean Rebuild Blueprint](../architecture/clean-rebuild-blueprint.md) already describes a greenfield strategy. This ADR elevates that strategy into the governed direction and adds the missing decision and story controls.

## 2. Decision summary

1. **Greenfield implementation:** Create a separate clean implementation repository from a fresh, version-pinned `@vendure/create` installation. Do not describe a branch from the current beta repository as a fresh installation.
2. **Preserve the beta:** Keep `ashishkpaul/saa9vi.com` intact as the beta/reference repository during the transition. No mass deletion, destructive cleanup or history rewrite is authorized by this ADR.
3. **Product contract before code:** Reconfirm the product story, capability boundaries and launch scope before creating plugins, entities, GraphQL operations or migrations in the clean repository.
4. **Small, stable ADR set:** Keep accepted ADRs short and decision-oriented. Put detailed implementation plans and task status in their canonical worklists, not in ADRs.
5. **No silent decision reversal:** An accepted ADR is immutable in meaning. A change creates a new ADR that explicitly supersedes the affected decision and describes the transition. Historical ADRs are not rewritten to pretend that the old decision never existed.
6. **No speculative implementation:** Every custom plugin, entity, resolver, API field, worker, provider integration and dependency must trace to an accepted product story and an approved architecture contract.
7. **No legacy code migration by default:** Existing code is evidence to inspect, not a template to copy. Each retained capability must pass the inventory rules in this ADR and the Clean Rebuild Blueprint.
8. **No production migration until parity gates pass:** The beta remains operational until the greenfield implementation has passed the agreed data, security, integration, operational and release gates.

## 3. Repository strategy

### 3.1 Repositories and purpose

| Repository | Purpose | Change policy |
|---|---|---|
| Existing `ashishkpaul/saa9vi.com` | Beta source, historical implementation, test evidence, migration history and reference documentation | Stabilization and evidence capture only during greenfield build; no broad cleanup as part of this ADR |
| New clean Saa9vi repository | Authoritative forward implementation after the reset | Fresh Vendure skeleton; only accepted stories, ADRs and implementation slices |
| Storefront repository (if retained separately) | Tenant/marketplace presentation | Integrate against the clean backend's published Shop API contract; do not assume beta API compatibility |

The new repository name, ownership, visibility and deployment target are operational setup details to be recorded before repository creation. This ADR does not create the repository or authorize a production cutover.

### 3.2 Fresh installation requirements

The clean implementation starts from a generated Vendure project, not a copy of the existing source tree.

Before Saa9vi customization, record and verify:

- exact Vendure package versions, Node.js version and package-manager version;
- generated configuration and dependency manifest;
- generated Admin API and Shop API SDL;
- successful server and worker startup;
- successful default Dashboard build;
- a clean database migration run against the selected development database;
- reproducible build and test commands.

Pin all Vendure packages to one compatible release. Do not upgrade the baseline during the first custom-plugin slice unless a separate compatibility decision is required.

### 3.3 Existing code inventory

Before porting anything from beta, classify every candidate:

- **KEEP:** required V1 behavior, with evidence and a clear owner;
- **REBUILD:** required behavior whose current implementation is too coupled, duplicated or unsafe to port;
- **USE VENDURE CORE:** existing Vendure capability replaces the custom code;
- **DEFER:** useful but outside the approved launch scope;
- **RETIRE:** confirmed obsolete after dependency and data-use checks;
- **INVESTIGATE:** insufficient evidence to decide.

Every inventory record must include source path/component, current runtime consumers, data/migration implications, proposed clean destination, owner, tests/evidence, and disposition rationale. An item marked INVESTIGATE must not be copied or deleted by default.

## 4. Product baseline and scope control

The canonical product definition remains in `docs/product/platform-story.md` and `docs/product/platform-capability-map.md` in the beta reference until the clean repository establishes its own reviewed copies.

The product contract must distinguish:

- **Committed V1:** user outcomes explicitly approved for the first release;
- **Later:** accepted product direction but not part of V1;
- **Deferred:** deliberately excluded pending evidence or capacity;
- **Open decision:** a business or product choice not yet approved.

A capability map is not a release commitment. A roadmap is not an implementation status report. Code presence is not evidence of a complete user journey.

Before any clean-repository plugin work, create a concise V1 scope table. Each row must have a primary actor, user outcome, preconditions, success result, failure/denial result, tenant boundary, data owner, and acceptance evidence.

Do not use an ADR to decide unapproved prices, tax treatment, numeric plan limits, grace periods, feature packaging or other commercial parameters unless the business decision has actually been made by the deciders.

## 5. Stable architecture guardrails

The following guardrails are treated as the current reference baseline unless changed by a new explicit ADR:

1. **Vendure is the application foundation.** Prefer Vendure core entities, APIs, services, permissions, lifecycle hooks, job queue and Dashboard before adding custom equivalents.
2. **Tenant = Channel.** One Vendure Channel represents one tenant. Resolve the active Channel from trusted RequestContext; never trust a browser-supplied Channel or tenant identifier.
3. **One owner per fact.** Each domain fact has one authoritative aggregate/service. Avoid duplicate tenant, product, order, payment, learner, subscription or meeting representations.
4. **Payment is not academic admission.** Initial course admission is an explicit academy decision. A payment may support a separately approved continuation/fulfilment path; it does not silently create initial enrollment.
5. **Tenant-client commerce is distinct from platform billing.** Tenant collections and the tenant's Saa9vi subscription are separate business relationships and payment flows.
6. **No commission on tenant-client collections.** The current product baseline is 0% Saa9vi commission on tenant-client revenue; a new commercial decision is required to change it.
7. **Live classrooms use the accepted ADR-058 direction.** Vendure's BigBlueButtonPlugin owns classroom operations; BigBlueButton servers provide conferencing/media. PILOS and Keycloak are not production dependencies under the accepted baseline.
8. **Fixed monthly platform subscription.** Meeting count, duration and attendee-hours do not calculate the Saa9vi tenant subscription fee under ADR-058. Existing grant/metering code and records require an audited cutover; this ADR does not claim that retirement is implemented.
9. **Marketplace discovery is not ownership or authorization.** Search projections do not own products, orders, payment or tenant permissions.
10. **Core-first API design.** Do not wrap Vendure core operations in Saa9vi-named mutations. Every custom operation must correspond to a specific actor outcome and permission.
11. **Business-data mutations use application paths.** Do not edit application records directly in SQL. Schema changes use reviewed Vendure CLI migrations.
12. **Evidence over assertion.** Build success, tests, GraphQL schema presence, provider configuration or a successful server start cannot by themselves establish production readiness.

These guardrails summarize the current accepted direction; they do not replace the source ADRs or authorize implementation of unapproved details.

## 6. Plugin and API admission policy

A custom plugin is admitted only when its proposal includes:

- product story IDs and actors served;
- bounded-context responsibility and explicit exclusions;
- facts it owns and facts it only reads;
- core Vendure capabilities evaluated and why they are insufficient;
- entity and migration proposal, including tenant/channel scope;
- Admin/Shop API operations and permission matrix;
- transaction, idempotency, event, retry and failure behavior;
- data retention and audit implications;
- unit, integration and cross-tenant acceptance tests;
- operational observability and support requirements.

A custom GraphQL field is admitted only when the proposal specifies actor, user outcome, permission, RequestContext/channel resolution, validation, transaction semantics, idempotency, error contract and tests.

Do not create a plugin merely to group folders or create a resolver merely to expose an internal service. Keep the initial plugin count small; split a bounded context only when ownership, security, scaling or release independence justifies it.

## 7. ADR governance — decision freeze and change control

### 7.1 When an ADR is required

Create an ADR only for a durable decision with material consequences for one or more of:

- domain ownership or source of truth;
- tenant isolation or security boundaries;
- provider or external-system integration;
- persisted data model or migration compatibility;
- payment, billing or entitlement semantics;
- cross-context contracts;
- operational reliability, recovery or retention;
- a significant technology choice that is expensive to reverse.

Do not create ADRs for routine code structure, function names, individual GraphQL fields, test mechanics, task sequencing or implementation discoveries that do not change an accepted architectural decision.

### 7.2 Required ADR states

Use only these states:

- **PROPOSED:** under review; no implementation authority.
- **ACCEPTED:** binding direction for new implementation.
- **REJECTED:** considered and declined; retained as a decision record.
- **SUPERSEDED:** replaced by a named later ADR; historical only.
- **RETIRED:** no longer relevant; retained for traceability.

Do not use vague states such as "in progress", "implemented" or "mostly accepted" for an ADR. Implementation status belongs in a worklist.

### 7.3 Changing an accepted ADR

An accepted ADR is not edited to alter its decision. The change process is:

1. Open a decision change proposal that states the newly discovered evidence or changed business requirement.
2. Identify the exact paragraphs/decisions affected and list downstream contracts, stories, code, data and migrations.
3. Write a new ADR with alternatives, decision, consequences, compatibility/cutover plan and rollback or recovery strategy.
4. Obtain explicit acceptance from the named deciders.
5. Mark the former ADR SUPERSEDED with a short pointer only; preserve the historical decision text.
6. Update the ADR index, product story/capability map and relevant architecture contracts in the same documentation PR.
7. Create implementation tasks only after the documentation decision is accepted.

A code discovery may invalidate an assumption or trigger a proposal. It does not automatically change the product decision.

### 7.4 Decision freeze

After the clean V1 baseline is accepted, freeze domain boundaries and cross-context contracts for the duration of each implementation slice. Changes are allowed for correctness, security or newly evidenced requirements, but must use the change process above. Do not reopen a settled question merely because a different implementation is convenient.

## 8. Canonical documentation structure for the clean repository

Use one canonical location per document type:

```text
docs/
  README.md
  product/
    platform-story.md
    capability-map.md
    glossary.md
    v1-scope.md
  architecture/
    system-context.md
    domain-ownership.md
    plugin-map.md
    api-policy.md
    security-and-tenancy.md
    data-and-migration-policy.md
  adr/
    README.md
    templates/
      adr-template.md
    adr-001-...
  stories/
    README.md
    epics/
      E01-...
  implementation/
    roadmap.md
    inventory/
      beta-code-inventory.md
    worklists/
  operations/
    production-readiness.md
    runbooks/
```

Do not keep duplicate platform stories under `docs/adr` and `docs/product`. Do not split ADRs across multiple directories. A single index lists every decision with status, date, and supersession link.

Historical reference documents stay in the beta repository. In the clean repository, import only the relevant decision summary and a link to the historical source; do not copy every old plan and audit.

## 9. Initial story model

Use three levels only:

- **Capability:** durable product outcome (CAP-xx).
- **Epic:** coherent actor journey within a capability (E-xx).
- **Story:** independently testable user outcome (S-xxx).

An engineering task is not a product story. Every story must state:

- ID, title, capability and epic;
- actor and user outcome;
- business rules and explicit non-goals;
- tenant/channel scope and authorization;
- preconditions and resulting state;
- acceptance criteria, including denial/failure cases;
- relevant ADRs and API/domain owners;
- test evidence expected.

Keep the initial story set small and prioritize by the V1 journey. Split a story only when it is not independently estimable or testable. Do not create story IDs for technical chores unless they deliver a user-visible or necessary platform acceptance outcome; track such work as tasks under the parent story.

## 10. Clean implementation sequence

The clean baseline is established in these gates:

| Gate | Outcome | Exit evidence |
|---|---|---|
| G0 — Product reset | V1 scope, actor journeys, capability boundaries and open decisions reviewed | Accepted product baseline; no unapproved assumptions disguised as requirements |
| G1 — Vendure skeleton | Fresh pinned Vendure project runs without Saa9vi extensions | Server, worker, default Dashboard, migrations, Admin/Shop SDL and CI build verified |
| G2 — Architecture contracts | Tenant, domain ownership, permissions, API policy and plugin map accepted | No overlapping owners; core-vs-custom API inventory reviewed |
| G3 — Minimal platform foundation | Channel isolation, auth, permissions, configuration and observability | Cross-tenant denial tests and production-safe startup checks |
| G4 — V1 domain slices | Implement only approved user stories in dependency order | Story acceptance evidence and no unused schema/API/code |
| G5 — Integration acceptance | Payment, storefront, learning, Live Classrooms and marketplace paths tested within approved V1 | End-to-end evidence, replay/idempotency and failure-recovery evidence |
| G6 — Migration/cutover | Decide whether and which beta records must move | Rehearsed export/import, reconciliation, rollback and operator sign-off |
| G7 — Production release | Security, operations, backup/restore and support are ready | Production-readiness gates pass; beta retirement separately authorized |

Gates are sequential where dependencies require it. Do not start implementation in a later gate merely because its code is available in the beta repository.

## 11. Open decisions — must be resolved before their dependent code

This ADR intentionally does not decide:

- clean repository name, visibility, ownership and deployment topology;
- exact Vendure/Node/package-manager versions for the new skeleton;
- precise V1 capability scope and which marketplace, advertising, CMS and physical-commerce outcomes are launch requirements;
- plan prices, tax/GST invoicing responsibility, billing cycle count and commercial packaging;
- fixed-subscription payment recovery, service grace rules and approved classroom plan limits;
- whether the storefront remains a separate repository and the exact backend contract;
- trainer identity model and the minimum role/permission matrix;
- learner identity, invitation, consent and interest-submission policies;
- which existing beta records, if any, must be migrated at launch.

Resolve a question only when its dependent story needs it. Record the decider, options, decision and date. Do not turn an open item into a default by hardcoding it.

## 12. Consequences

### Positive

- The beta remains available as a factual reference without dragging its accumulated coupling into the new codebase.
- Product, architecture and implementation changes are separated.
- Every custom plugin and API is traceable to an accepted user outcome.
- Historical decisions remain auditable while current direction is easy to identify.
- The clean codebase begins with Vendure's actual core capabilities and a small custom surface.
- Unapproved business assumptions remain visible instead of becoming production constants.

### Costs and risks

- A separate repository requires new CI, deployment, secrets, monitoring and environment setup.
- Some beta features may need to be rebuilt, and data migration may be expensive.
- A clean baseline delays feature work while V1 scope and code inventory are completed.
- The beta and clean implementation may temporarily diverge; compatibility must be deliberate.

### Non-goals

This ADR does not:
- declare the beta implementation unusable;
- authorize deletion of code, tables, migrations, data or documentation;
- authorize a production data migration or cutover;
- decide all V1 business rules;
- claim ADR-058's target architecture is fully implemented;
- require all existing capabilities to be recreated in the clean repository.

## 13. Acceptance checklist

- [ ] The product V1 scope and actor journeys are reviewed and approved.
- [ ] Every existing ADR is indexed with a current state and owner.
- [ ] Duplicate and conflicting product/architecture documents are identified.
- [ ] The beta inventory covers plugins, entities, resolvers, permissions, workers, queues, events, HTTP routes, dashboard extensions, dependencies and migrations.
- [ ] The clean repository and exact Vendure baseline are approved.
- [ ] Fresh Vendure server, worker, Dashboard, migrations and default GraphQL schemas pass.
- [ ] Core-versus-custom API matrix is approved.
- [ ] Initial story set is actor/outcome-oriented and traceable to capabilities.
- [ ] No beta code or data is retired before explicit compatibility and cutover approval.

## 14. References

- [Clean Rebuild Blueprint](../architecture/clean-rebuild-blueprint.md)
- [Saa9vi Platform Story](../product/platform-story.md)
- [Platform Capability Map](../product/platform-capability-map.md)
- [ADR-058 — Vendure-Native Live Classrooms](adr-058-vendure-native-live-classrooms.md)
- [ADR-057 — PILOS/Keycloak direction (superseded)](adr-057-pilos-keycloak-monthly-subscription-gating.md)
- [Engineering Story Standard](../implementation/engineering-story-standard.md)
