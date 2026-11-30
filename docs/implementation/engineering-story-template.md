# <STORY-ID> — <Outcome-oriented title>

**Primary capability:** `CAP-XX` or `PLAT`  
**Related capabilities:** `CAP-XX`, `CAP-YY` or `N/A`  
**Priority:** P0 | P1 | P2 | P3  
**Status:** DRAFT | PROPOSED | READY | IN_PROGRESS | CODE_COMPLETE | VERIFIED | RELEASED | BLOCKED | SUPERSEDED | CANCELLED  
**Owner:** <role/team or Unassigned>  
**Updated:** YYYY-MM-DD  
**Source baseline:** <repository/branch and commit SHA, or documentation baseline/date>

> Use this template for a new engineering story. Follow the [Engineering Story Standard](engineering-story-standard.md). Keep detailed task checklists in the canonical worklist; do not copy an existing worklist into a second document.

## 1. User story and outcome

As a **<actor>**,  
I want **<capability>**,  
so that **<observable benefit>**.

**Problem / context:** <What problem or opportunity does this story address?>

**Success outcome:** <What is observably different when this story is complete?>

## 2. Business rules and decisions

**Binding decisions**
- ADRs:
- Invariants:
- Architecture/product contracts:

**Decision state:** <Accepted / unresolved / proposed. Link any required decision story.>

**Business rules**
- <Tenant, payment, admission, access or operational rules relevant to this story>

## 3. Scope

**Included**
- ...

**Excluded**
- ...

**Primary capability rationale:** <Why this story belongs to its primary CAP ID, or why it needs PLAT.>

## 4. Dependencies

| Dependency ID / reference | Type (BLOCKING / NON-BLOCKING) | Required exit condition | Current evidence/status |
|---|---|---|---|
| ... | ... | ... | ... |

**External repositories / systems:** <PILOS, Keycloak, Razorpay, storefront, infrastructure, or N/A. State which side owns each required change.>

## 5. Contracts affected

| Contract area | Change or constraint | Owner / source |
|---|---|---|
| GraphQL / HTTP API | ... | ... |
| Data / entity / migration | ... | ... |
| Events / jobs / outbox | ... | ... |
| Identity / permissions / tenant scope | ... | ... |
| Provider / external system | ... | ... |
| UI / operator workflow | ... | ... |

Mark non-applicable rows N/A with a reason. Do not invent schema or API changes before confirming a gap.

## 6. Acceptance criteria

Write numbered Given / When / Then criteria. Each criterion must have an observable result.

### AC-01 — <specific behavior>

- **Given:** <precondition, actor and tenant/context>
- **When:** <action or event>
- **Then:** <deterministic result>
- **And:** <required denial, persisted fact, side effect or audit result>

### AC-02 — <failure / denial / isolation behavior>

- **Given:**
- **When:**
- **Then:**

### AC-03 — <replay / recovery / expiry / compatibility, if applicable>

- **Given:**
- **When:**
- **Then:**

## 7. Scenario applicability

| Scenario | Applies? | Required test or rationale |
|---|---|---|
| Happy path | YES / NO | ... |
| Validation and denial | YES / NO | ... |
| Tenant/channel isolation | YES / NO | ... |
| Identity and permissions | YES / NO | ... |
| Idempotency and replay | YES / NO | ... |
| Ordering and concurrency | YES / NO | ... |
| Failure and recovery | YES / NO | ... |
| Time, grace and expiry | YES / NO | ... |
| Audit and operator support | YES / NO | ... |
| Backwards compatibility / historical data | YES / NO | ... |

## 8. Non-functional and operational requirements

- **Security / tenant isolation:** ...
- **Reliability / idempotency / recovery:** ...
- **Audit / observability:** ...
- **Performance / resource constraints:** ...
- **Migration / rollout / rollback:** ...
- **Compatibility / retention:** ...

Use N/A with a reason where appropriate.

## 9. Implementation tasks

Implementation subtasks are optional. They do not replace acceptance criteria.

- [ ] ...
- [ ] ...
- [ ] ...

## 10. Verification plan and evidence

Record exact commands, test names, environment, source baseline and results. Do not pre-fill PASS. Use the evidence labels from [Production Readiness](production-readiness.md) and keep release evidence in that canonical checklist.

| Acceptance criteria | Verification type | Exact command / test / environment | Result (PASS / FAIL / NOT RUN / N/A) | Evidence reference |
|---|---|---|---|---|
| AC-01 | Unit / policy | ... | NOT RUN | ... |
| AC-02 | Service / integration | ... | NOT RUN | ... |
| AC-03 | GraphQL / security / tenant isolation | ... | NOT RUN | ... |
| AC-04 | Provider / external system | ... | NOT RUN | ... |
| AC-05 | Runtime / operations | ... | NOT RUN | ... |

**Evidence summary**
- `CODE VERIFIED`: ...
- `DOCUMENTATION VERIFIED`: ...
- `PROVIDER CONTRACT VERIFIED`: ...
- `RUNTIME VERIFIED`: ...
- `NOT VERIFIED` / `BLOCKED` / `CODE/DOC DRIFT`: ...

## 11. Definition of Ready

- [ ] Actor, problem and outcome are clear.
- [ ] Primary capability is assigned and justified.
- [ ] Scope and exclusions are explicit.
- [ ] Relevant accepted ADRs/invariants/contracts are linked.
- [ ] Required decisions are accepted or tracked separately.
- [ ] Blocking dependencies and exit conditions are explicit.
- [ ] API/data/provider/security boundaries are identified.
- [ ] Migration and backwards-compatibility impact are understood.
- [ ] Acceptance criteria are deterministic and testable.
- [ ] Verification and operational evidence plan is defined.

**Ready decision:** READY / NOT READY — <reason>

## 12. Completion and status

**Current status:** <one status from the standard>  
**Status updated:** YYYY-MM-DD  
**Acceptance criteria:** <passed / total / not run>  
**Outstanding blockers:** <none or linked IDs>  
**PRs / commits:** <links>  
**Release evidence:** <production-readiness section or N/A>

A merged PR alone does not make a story VERIFIED or RELEASED. See the [Engineering Story Standard](engineering-story-standard.md) for status transitions and Definition of Done.
