# Engineering Story Standard

**Updated:** 30 November 2026  
**Status:** ACCEPTED (adopted in PR14)  
**Applies to:** New and materially revised engineering stories in the Saa9vi repository  
**Template:** [Engineering Story Template](engineering-story-template.md)  
**Product taxonomy:** [Platform Capability Map](../product/platform-capability-map.md)

> **Purpose:** Make engineering work independently understandable, implementable, reviewable and verifiable. This standard defines story identifiers, sizing, dependencies, readiness, acceptance criteria, verification evidence and completion states. It does not replace product decisions, ADRs, architecture contracts, programme roadmaps or existing canonical worklists.

## 1. Document hierarchy and ownership

Use the following hierarchy. Each level answers a different question and should link to the level below it rather than copy its entire contents.

| Level | Answers | Canonical home |
|---|---|---|
| Product story | Who uses Saa9vi, what outcome do they need and why? | `docs/product/platform-story.md` |
| Product capability | What durable capability enables that outcome? | `docs/product/platform-capability-map.md` |
| Epic / programme | Which related outcomes are delivered together? | Roadmap or programme worklist |
| Engineering story | What independently testable change delivers one outcome? | Canonical implementation worklist or a linked story document |
| Implementation task | What code/configuration/documentation steps are needed? | Story checklist or implementation notes |
| Acceptance / verification evidence | What proves the story meets its contract? | Story verification table and, for release gates, `production-readiness.md` |

**Ownership rules**

- Product documents define user outcomes and business boundaries, not code task sequences.
- ADRs and accepted architecture contracts define binding design decisions. A story must cite them; it must not silently redefine them.
- The roadmap owns strategic programme order. A worklist owns detailed implementation order and current task status.
- `production-readiness.md` remains the release-evidence source of truth. A story's `VERIFIED` state does not automatically mean the platform or feature is production-ready.
- Historical identifiers, archived plans and completed work remain traceable. Do not create a second checklist for a task already owned by another worklist.

## 2. Story identifiers

### 2.1 Product capability-linked stories

PR11 established the stable product capability identifiers `CAP-01` through `CAP-15`. New stories should use the capability that most directly owns their primary user outcome:

```text
CAP-<capability-number>-S<story-number>
```

Examples of identifier shape only:

- `CAP-07-S01`
- `CAP-10-S02`
- `CAP-15-S01`

The capability number is two digits. The story number is a two-digit, monotonically allocated sequence within that capability. The story heading also includes a short outcome-oriented title.

### 2.2 Cross-cutting stories

For work with no honest single primary capability, use:

```text
PLAT-S<story-number>
```

A cross-cutting story must list the affected capability IDs and explain why it cannot be owned by one capability. Do not use `PLAT` merely because an implementation touches multiple plugins.

### 2.3 Identifier rules

1. Allocate an ID once when the story is first accepted into a canonical worklist; never renumber it because of priority or delivery order.
2. Never reuse a retired, cancelled or superseded ID. Link the replacement story when one exists.
3. A story has exactly one primary capability or the `PLAT` cross-cutting namespace. Other capabilities are listed as related capabilities.
4. Do not derive IDs from plugin names, branch names, PR numbers, dates or sprint numbers.
5. Existing programme/worklist identifiers such as `MCR-1.3`, `G-3`, `PR6-G` and ADR/INV/BUG identifiers remain valid historical and programme references. PR12 does not rename them. Later worklist decomposition may add capability story IDs and map them to the existing references.
6. Do not assign capability story IDs retroactively to historical completed work unless a specific traceability need is approved.

## 3. Story shape and sizing

A story should describe one independently reviewable, observable outcome for an actor or platform operator.

A well-sized story:

- Has one primary outcome and a clear owner.
- Can be accepted or rejected using a finite set of observable acceptance criteria.
- Has explicit included and excluded scope.
- Has dependencies that can be checked without reading an entire historical conversation.
- Can normally be reviewed as one coherent PR or a small, explicitly linked set of cross-repository PRs.
- Leaves the system in a coherent state; it does not knowingly introduce a temporary security or tenant-isolation bypass.

**Split a story** when it combines independent actor outcomes, unrelated state machines, distinct release gates, or multiple features that could be accepted/released independently. Split when one part can be merged and verified without the other, unless a documented invariant requires atomic delivery.

**Keep a story together** when splitting would create an unsafe intermediate state, break a single transaction/invariant, or make acceptance impossible to verify at the boundary being changed.

Do not use a fixed number of code files or estimated days as the sizing rule. Prefer a small vertical slice with an observable result over a broad layer-based task such as "implement all services" or "finish the UI".

### 3.1 Story versus implementation task

A story states the outcome and the conditions of acceptance. Its implementation checklist may contain smaller tasks, but task completion is not story completion.

For example, "add a resolver", "create an entity" or "write a dashboard page" is usually an implementation task, not a user story on its own. It becomes a story only when tied to an outcome and a verifiable contract.

## 4. Required story metadata

Every story must record:

| Field | Requirement |
|---|---|
| ID and title | Stable ID and outcome-oriented title |
| Primary capability | One `CAP-xx` or `PLAT` |
| Related capabilities | Optional list of other affected capabilities |
| Actor / beneficiary | Person or system receiving the outcome |
| Priority | One agreed priority: P0, P1, P2 or P3 |
| Status | One status from §9 |
| Source baseline | Branch and commit SHA used for code observations; date for document-only work |
| Owner | Responsible role/team; use `Unassigned` rather than inventing a person |
| Decisions | Accepted ADRs, invariants and contracts; unresolved decisions marked explicitly |
| Dependencies | Blocking and non-blocking dependencies with IDs and exit conditions |

Use priorities consistently:

- **P0:** blocks a release, critical user journey, security/tenant-isolation invariant or another explicitly declared launch gate.
- **P1:** important for the planned launch/programme, but does not meet the P0 definition.
- **P2:** planned improvement or follow-on capability.
- **P3:** optional enhancement or later opportunity.

Priority is not a substitute for severity, status or dependency. A blocked P0 remains blocked; it must not be represented as in progress merely to make the plan look active.

## 5. Definition of Ready

An implementation story may enter `READY` only when all applicable conditions are satisfied:

1. **Outcome:** actor, problem and intended result are explicit.
2. **Capability:** primary capability ID exists in the Platform Capability Map, or the story justifies the `PLAT` namespace.
3. **Scope:** included and excluded work are clear; the story is sized as one coherent outcome.
4. **Authority:** relevant ADRs, invariants and architecture contracts are cited and consistent.
5. **Decision state:** required product/security/data decisions are accepted. An unresolved decision becomes a separate design/decision story; an implementation story remains `PROPOSED` until that gate is resolved.
6. **Dependencies:** hard blockers are complete or have explicit exit criteria and sequencing; there are no circular dependencies.
7. **Contracts:** affected APIs, events, data ownership, external provider boundaries and user-visible errors are understood enough to test.
8. **Security:** tenant/channel scope, authentication, authorisation and trust boundaries are identified.
9. **Data and migration:** required schema changes, data migration/backfill and compatibility/retention impact are identified.
10. **Verification:** each acceptance criterion is observable, and the required test/evidence types are named.
11. **Operations:** relevant observability, reconciliation, failure handling and rollout concerns are identified.

A proposed ADR or contract is not automatically permission to implement. Cite its current status. If implementation needs a decision that has not been accepted, first resolve that decision or explicitly record the approved exception.

## 6. Dependencies and sequencing

Every dependency must be classified:

- **Blocking:** the story cannot safely begin or be accepted until the dependency's stated exit condition is met.
- **Non-blocking / coordination:** work may proceed in parallel, but integration or final acceptance requires coordination.

For each dependency record its story/ADR/PR/reference, the required exit condition and the consequence if it is late. Link external-repository dependencies explicitly; do not imply that a Vendure PR proves a PILOS-side change.

Rules:

1. Dependencies point to stable IDs or exact versioned decision references, not vague phrases such as "backend done".
2. A dependency is complete only when its exit condition and evidence are recorded.
3. Do not create circular dependencies. If two stories are mutually dependent, split out and accept their shared contract first.
4. A later story may be developed in parallel with a dependency only when the interface is agreed and the story marks integration acceptance as blocked on that dependency.
5. Record migration order and backwards-compatibility requirements whenever producer and consumer changes deploy separately.
6. A release sequence belongs in the canonical worklist/roadmap; do not rely on document order alone to imply dependencies.

## 7. Acceptance criteria

Acceptance criteria define externally observable behavior, not implementation activities. Use numbered, uniquely addressable criteria in Given / When / Then form.

Each criterion must:

- State the actor/context and relevant preconditions.
- State the action or event that occurs.
- State a deterministic expected result, including persisted or returned state where relevant.
- Be testable without subjective interpretation.
- Include applicable rejection/failure behavior, not only the successful path.
- Reference the invariant or policy it protects when useful.

Prefer a small set of complete criteria. Split the story rather than hiding multiple unrelated outcomes in one criterion. Do not write "works correctly", "secure", "fast", "fully integrated" or "production-ready" without measurable conditions.

### 7.1 Mandatory scenario review

Not every story needs every scenario below, but the author must explicitly consider each relevant category and mark it applicable or not applicable:

| Scenario | Questions to answer |
|---|---|
| Happy path | Does the intended actor achieve the stated outcome? |
| Validation and denial | What happens for invalid, unauthorised, expired or unsupported inputs? |
| Tenant isolation | Can one tenant read, mutate, pay for or receive another tenant's data or access? |
| Identity and permissions | Is the authenticated identity bound to the correct customer, administrator, role and Channel? |
| Idempotency and replay | Can a duplicate request, webhook or job create duplicate money, access or side effects? |
| Ordering and concurrency | What if events arrive out of order or two workers/requests race? |
| Failure and recovery | What is persisted, retried, surfaced to operators or reconciled after failure? |
| Time and expiry | Are period boundaries, time zones, grace and expiry deterministic? |
| Audit and support | Can the operator explain who did what and the state transition that occurred? |
| Backwards compatibility | What existing data, API clients, storefronts or historical records must continue to work? |

For payment, entitlement, webhook, subscription and cross-system synchronization stories, explicitly address provider truth, duplicate/out-of-order events, amount/currency/owner binding, durable persistence, retries and reconciliation where applicable.

For tenant-facing stories, explicitly test cross-Channel access denial. A happy-path test from one tenant is not proof of isolation.

## 8. Verification and evidence

### 8.1 Verification is separate from status

A story status describes delivery progress. Evidence labels describe what has actually been verified. Record evidence against the exact source baseline and test/runtime environment.

Use the evidence vocabulary already established by `production-readiness.md`:

| Evidence label | Meaning |
|---|---|
| `CODE VERIFIED` | Current source was inspected and supports the claim. |
| `DOCUMENTATION VERIFIED` | ADR, contract, runbook or specification supports the claim. |
| `PROVIDER CONTRACT VERIFIED` | External provider documentation/API contract supports the behavior. |
| `RUNTIME VERIFIED` | Behavior was observed against the actual runtime/infrastructure. |
| `NOT VERIFIED` | Required evidence is missing. |
| `BLOCKED` | A known defect or prerequisite prevents verification. |
| `CODE/DOC DRIFT` | Current source and documentation disagree. |

Do not translate one evidence type into another. In particular:
- TypeScript compilation is compile evidence, not proof of business behavior.
- Unit tests do not prove Shop/Admin GraphQL authorization, database transaction behavior or cross-tenant isolation unless they explicitly exercise those boundaries.
- A mocked provider client does not prove a live provider contract or real delivery.
- HTTP success from an outbound sender does not prove that a remote service durably persisted the state unless the receiver contract confirms it.
- Server startup does not prove the required migrations are applied or that production services are correctly configured.
- A passing test suite does not by itself establish production readiness.

### 8.2 Verification matrix

For each story, record a matrix with at least the relevant rows:

| Acceptance criteria | Verification type | Exact command / test / environment | Result | Evidence reference |
|---|---|---|---|---|
| AC-01 | Unit / policy | Exact test name or command | PASS / FAIL / NOT RUN | CI run, commit or log |
| AC-02 | Service / integration | Exact test name or command | PASS / FAIL / NOT RUN | CI run, commit or log |
| AC-03 | GraphQL / authorization / tenant isolation | Exact test or API scenario | PASS / FAIL / NOT RUN | Test output or evidence record |
| AC-04 | Provider / external system | Test mode, contract or real delivery | PASS / FAIL / NOT RUN | Provider record / receiver acknowledgement |
| AC-05 | Runtime / operations | Environment and procedure | PASS / FAIL / NOT RUN | Logs, dashboard or runbook result |

Rows that do not apply may be marked `N/A` with a short reason. Never pre-fill a result as PASS. Record the command, environment, baseline SHA, date and the actual outcome. Link test output, CI run, API evidence or deployment record where available.

For release-bound work, map applicable evidence into `docs/implementation/production-readiness.md`; do not create a competing release checklist inside the story.

## 9. Story status model

Use one status at a time. Status and evidence must remain separate.

| Status | Meaning | Exit condition |
|---|---|---|
| `DRAFT` | Initial note; outcome or scope is incomplete. | Becomes PROPOSED or is discarded. |
| `PROPOSED` | Story is described, but a decision, contract or readiness condition remains unresolved. | Definition of Ready satisfied. |
| `READY` | Definition of Ready is satisfied; implementation can begin. | Work starts or a blocker is discovered. |
| `IN_PROGRESS` | Implementation or coordinated delivery is underway. | Implementation is code-complete, blocked or superseded. |
| `CODE_COMPLETE` | Intended implementation is present; one or more required verification criteria remain unverified. | Required acceptance verification passes or defects reopen the work. |
| `VERIFIED` | All story acceptance criteria within the stated verification scope have passed and evidence is recorded. | Release/deployment acceptance completes, or new evidence invalidates the result. |
| `RELEASED` | The change is deployed to the intended target and required runtime/operational acceptance is recorded. | Remains released or is superseded/rolled back. |
| `BLOCKED` | Work cannot proceed or acceptance cannot complete because of a named blocker. | Blocker is removed and work resumes at the appropriate status. |
| `SUPERSEDED` | A newer decision or story replaces this one. | Terminal; link the replacement. |
| `CANCELLED` | The outcome is no longer required or approved. | Terminal; record the reason. |

**Status safeguards**

- A story may not be `VERIFIED` while any required acceptance criterion is `FAIL` or `NOT RUN`.
- A story may not be `RELEASED` solely because its PR merged.
- A documentation-only story can be `VERIFIED` after its defined document/link/consistency checks; do not imply application runtime verification.
- When a new defect invalidates an acceptance criterion, reopen the story or create a linked defect and update status honestly.
- Record `Updated`, source baseline and evidence references whenever a status changes.

## 10. Definition of Done

A story can move to `VERIFIED` only when all applicable conditions are satisfied:

1. All acceptance criteria pass, including negative and tenant-isolation cases where applicable.
2. Unit, service, integration, GraphQL/E2E and external-system tests required by the story have been run; failures and unrun tests are disclosed.
3. TypeScript/build/codegen/lint/invariant checks required by the changed surface pass.
4. Authorization and tenant/channel ownership are enforced server-side, not only in the storefront.
5. External events are persisted before processing; retries, idempotency, ordering and reconciliation are tested where relevant.
6. Schema and data migration are reviewed, backward-compatible where required, and verified through the approved migration path.
7. Operational logs, metrics, alerts, dashboards or runbook changes needed to diagnose the feature are present.
8. Documentation, GraphQL generated types and API contracts are aligned with the implementation.
9. No known blocker, security bypass, data-loss risk or unresolved required decision is concealed by the status.
10. Verification results and exact evidence references are recorded.

A story can move to `RELEASED` only after the required target-environment deployment, provider/runtime checks, migration verification, monitoring and operational acceptance are recorded. This is distinct from the platform's overall production-readiness decision.

## 11. Saa9vi implementation constraints

All stories must preserve the repository's operating constraints and applicable invariants:

- **Tenant identity:** Channel = Tenant (INV-001). Do not introduce a redundant `tenantId`; derive tenant authority from the server-resolved RequestContext and verify ownership for explicit resource IDs.
- **Billing facts:** preserve immutable billing/financial facts (INV-002). Correct mistakes with explicit compensating/reconciliation facts rather than overwriting history.
- **Access:** distinguish Vendure learner/content entitlements from PILOS operational access (INV-003 and INV-032).
- **Webhook/event durability:** external webhook receipts and outbound PILOS entitlement events follow persist-before-process/delivery requirements (INV-004 and ADR-057).
- **Payment boundaries:** keep Flow A (tenant pays Saa9vi) separate from Flow B (customer pays tenant); preserve the 0% tenant-client commission boundary (ADR-051).
- **Business-data mutation:** mutate application business data through approved Vendure Admin/Shop GraphQL APIs or application paths invoked by those APIs. Do not use direct SQL `INSERT`, `UPDATE` or `DELETE` for business data. Isolated E2E suites may construct fixtures through their sanctioned service/repository fixture pattern where the public API cannot create a required test precondition; they must not use direct SQL DML.
- **Schema change:** use Vendure CLI migration tooling (`npx vendure migrate`); inspect and commit generated migrations. Do not use schema synchronization or hand-written production DDL as a repair mechanism.
- **Testing:** use isolated, deterministic fixtures and assert both the allowed tenant path and a cross-tenant denial when applicable.
- **Generated artifacts:** regenerate codegen output from the source schema; do not manually patch generated types as a substitute for schema changes.
- **Historical records:** do not remove BBB usage, payment, enrollment or audit records without an accepted retention/migration decision and a separately reviewed migration plan.

## 12. Relationship to existing worklists

This standard is adopted prospectively. Adoption does not rename or duplicate existing tasks, programme references or historical work.

When an existing worklist is decomposed:
1. Keep the current programme/worklist identifier in place for traceability.
2. Add the new capability story ID beside the existing identifier.
3. Link the story to exactly one canonical worklist owner.
4. Move status only in that canonical owner; other documents may summarize or link, but should not maintain divergent copies.
5. Preserve historical status and source baselines when archiving or superseding a task.

The first planned consumers are the PILOS migration work, Flow B tenant payment collection, marketplace checkout, learner admission/commerce and physical fulfilment. Their current task status remains governed by the existing roadmap and worklists until a later decomposition PR updates them.

## 13. Change control

- Changes to identifier grammar, status meanings, evidence labels or readiness/done gates require an update to this standard and template in the same PR.
- When an accepted ADR or invariant changes an engineering constraint, update affected stories and reference the decision.
- Do not create a second story template for a single project without an explicit reason.
- The story author is responsible for keeping scope, status, dependencies and evidence accurate; reviewers should reject unsupported completion claims.
