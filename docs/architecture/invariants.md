# Architectural Invariants

> **Purpose:** The non-negotiable rules that the platform must never violate. These are load-bearing — violating any one of them requires a full data migration to fix. Extracted from ADR §2 and §2B.

---

## INV-001: Channel = Tenant. One Identity System.

```
                 Channel (Vendure core)
                    Tenant identity
                         │
              ┌──────────┴──────────┐
              │                     │
       TenantProfile              Seller
        (1:1 profile)       (tenant's seller record)

BbbOrganization (legacy BigBlueButtonPlugin)
    └── Transitional operational aggregate linked to Channel;
        it is not the tenant identity and is not the PILOS tenant key.

KeycloakIdentity (TenantPlugin)
    └── Validated (issuer, subject) → scalar channelId mapping;
        no second tenant identity and no Channel join-table mapping.
```

**Rule:** Every tenant-scoped entity must either implement `ChannelAware` and be assigned to the current channel, or use an explicitly documented scalar/inherited scope with equivalent service-layer enforcement. Every channel-scoped read must apply the effective channel from `RequestContext`; no client-supplied tenant identifier is trusted without an ownership check.

**Documented scalar/inherited-scope patterns include:**
- `KeycloakIdentity` — scalar `channelId`, unique validated `(issuer, subject)`; this is the identity-to-tenant mapping, not a second tenant entity
- `InstructorProfile` — scalar `channelId` (DL-010)
- `BbbEntitlement` — scalar `channelId` (DL-011)
- `BbbOrganizationMembership` — scalar `channelId` (DL-017)
- `TenantLearnerMembership` / `TenantLearnerMembershipLog` — scalar `channelId`
- `TenantTheme` — scalar `channelId` (INV-025 / ADR-043)
- LearningPlugin course, enrollment, scheduled-session, and announcement records — scalar `channelId`; `CourseTool` inherits through its course, and `CourseTemplate` may be platform-default (`channelId IS NULL`) (ADR-053)
- `BbbMeteredUsage` and `SessionAttendance` — scalar `channelId` with meeting/session identity
- `SubscriptionBillingAttempt` and `ProviderWebhookEvent` — denormalized scalar `channelId` (webhook channel is resolved from the provider binding)
- `TenantPaymentAccount` — tenant `channelId` plus provider identity
- `CustomerChannelStatus` / `CustomerStatusChangeLog` — per-channel or optional scalar `channelId`
- BBB room/member/enrollment records may inherit channel ownership through `BbbOrganization` and must be checked by `BbbChannelAccessService`

- **Inherited tenant scope (ADR-documented aggregates):** BBB entities (`BbbScheduledSession`, `BbbMeeting`, `BbbRoom`, etc.) are intentionally **not** channel-scoped directly; their tenant scope is **inherited through the authoritative channel-scoped aggregate** `BbbOrganization → channelId`. This is an accepted scoping pattern, not a violation: tenant scope may be inherited through an ADR-documented channel-scoped aggregate (e.g. ADR-012 for scheduled sessions). All reads/writes must still enforce the effective channel via `BbbChannelAccessService`.

- **Channel assignment mechanism (ADR-036):** `CmsPlugin` entities (`Article`, `Page`, `Banner`) implement `ChannelAware` but do **not** use the generic `assignToCurrentChannel()` helper. Instead, `CmsChannelAssignmentPolicy.assign()` resolves channel assignment by the creator's role: SuperAdmin → default channel only; Tenant Admin → tenant channel only (never default). This two-class ownership model prevents tenant-created CMS content from leaking onto `__default_channel__` (BUG-031).

**Rejection criterion:** Any PR introducing a `tenantId` column that is not `ctx.channelId` is rejected without review.

---

## INV-002: Every Billing Fact Is an Immutable Ledger Row.

**Rule:** Historical `BbbUsageLedger` and `BbbMeteredUsage` rows are immutable and must not be updated or deleted. They remain historical BBB usage/billing facts and may be used for audit or historical reconciliation. Under ADR-057, they are **not** inputs to the new fixed monthly tenant subscription for PILOS access. Meeting state columns (`BbbMeeting.durationMinutes`) are operational convenience fields, never an authoritative billing source.

**Concurrency rule:** Ledger creation must be concurrency-safe and database-idempotent. The idempotency decision must be made by the database write itself (`INSERT ... ON CONFLICT DO NOTHING` + `RETURNING`, winning insert ⇒ grant increment), never by check-then-insert. Check-then-insert is prohibited for billing facts: two concurrent workers can both pass a read guard and race. The grant increment and `GrantConsumedEvent.remainingMinutes` must derive from committed post-increment values (`UPDATE ... RETURNING`), never from a pre-transaction entity read. Billing failure after a meeting reaches `COMPLETED` is recovered by the scheduled `reconcilePendingBilling()` scan (COMPLETED + no ledger row + persisted grantId → replay billing).

**Extended to:**
- `AdSpendLedger` (INV-010)
- `AdWalletLedger`
- `BbbCapacityAlertLog`
- `CommissionLedger` (DL-030)
- `TenantRegistrationLog` (DL-028)

**Rejection criterion:** Any service method that calls `.update()` on a ledger row is rejected.

---

## INV-003: One Access-Control System via Entitlement.

**Scope:** This invariant governs Vendure learner/content access — live sessions, recorded courses, workshops and coaching packages — through the Vendure entitlement model. It does not make `BbbEntitlement` the authority for PILOS tenant operations. PILOS operational access is a separate tenant-level gate governed by INV-032: active PILOS membership/role AND active tenant entitlement.

**Current status:** `BbbEntitlement` and `BbbEntitlementService` are live and are the primary paid-access model. `BbbEnrollment` remains a legacy room-access source used by the shared room evaluator (INV-027), as well as a compatibility record in trial conversion (`convertTrialToEnrollment`). It must not be removed until legacy access and conversion consumers are explicitly migrated.

**Rejection criterion:** Any new entity named `*Enrollment` or `*Access` that is not `BbbEnrollment` backward-compatibility is rejected.

---

## INV-004: External Webhooks Are Persisted Before Processing

**Rule:** All external webhooks follow this persist-first pattern. The
persisted inbox row is an **immutable webhook receipt plus mutable
processing metadata**: the receipt fields (`provider`, `providerEventId`,
`eventType`, `payloadHash`, `rawPayload`, `receivedAt`, `verifiedAt`) are
never modified after insert, while processing metadata (`channelId`,
`attemptCount`, `processingStatus`, `processedAt`, `failedAt`,
`errorMessage`) is updated by the worker as the event moves through its
processing lifecycle.

```
POST /webhook
  → validate signature
  → persist inbox event { status: PENDING }
  → enqueue event ID to BullMQ (never the transient payload)
  → return 2xx immediately

BullMQ processor
  → fetch inbox event by ID
  → resolve channel from binding (INV-001)
  → process
  → mark PROCESSED or FAILED (terminal states)
```

**Implementations:**

```
BBB:
  POST /bbb/webhook → BbbWebhookEvent → BullMQ → BBB processor

Payments:
  POST /payments/razorpay/webhook → ProviderWebhookEvent → BullMQ → Razorpay processor
  POST /payments/razorpay/checkout-webhook → PaymentWebhookEvent → BullMQ → payment reconciliation worker
  (The legacy Juspay provider implementation was fully removed in the provider-neutral
  refactor (9a31beb) and its legacy tables dropped (466a4ef, ADR-040). Only the
  Razorpay provider/controller is present — ADR-038.)
```

**Rejection criterion:** Any webhook controller that calls a service method before persisting the raw event is rejected.

---

### Outbound integration events — PILOS (ADR-057)

PILOS entitlement synchronization is an outbound integration and follows the same durability intent as the webhook inbox:

- The preferred path writes the outbox event in the same database transaction as the subscription state transition it represents.
- The dispatcher sends persisted event IDs/payload snapshots, not transient in-memory EventBus data as the only record of the change.
- Delivery is at-least-once; the receiver must be idempotent and reject stale tenant versions.
- Workers claim events atomically, use a recoverable lease, retry due failures with bounded backoff, and expose exhausted events for controlled dead-letter recovery.
- Reconciliation is required to repair missed transitions. Read-only status queries must not mutate the outbox; repair is an explicit idempotent operation.
- A local delivery acknowledgement is not proof of remote persistence unless PILOS returns or exposes the durable tenant version it accepted.

These are architecture requirements, not a claim that the current PR6 working-tree implementation has already satisfied every item. See INV-032 and ADR-057.

## INV-005: One Shared Storefront. Tenants Own Content, Not Code.

**Rule:** All tenants share a single Next.js storefront. Each academy customises: logo, theme, CMS pages, products, instructors, BBB rooms, custom domain. Each academy does **not** own: application code, GraphQL queries, business rule evaluation.

**Rejection criterion:** Any architecture that requires per-tenant code fork, per-tenant build pipeline, or per-tenant deployment of the Next.js storefront is rejected.

---

## INV-006: Storefronts Consume Domain APIs, Not Plugin Internals.

**Rule:** The storefront must query **domain-oriented GraphQL operations** that hide internal plugin structure. Plugin-internal entity names, field names, and relationship traversals are implementation details.

**Rejection criterion:** Any Shop API resolver that exposes a plugin-prefixed type (`Bbb*`, `Cms*`) as a top-level storefront query is rejected.

---

## INV-007: GraphQL Schema Changes Are Additive. Breaking Changes Are Prohibited.

**Rule:** Schema evolution must follow this order:
1. Add the new field/argument alongside the old one
2. Mark old field `@deprecated` with migration guidance
3. Keep old field working for at minimum one major release cycle
4. Remove only after all consumers have migrated

**Rejection criterion:** Any PR that removes or renames a GraphQL field or required argument without a prior deprecation cycle is rejected.

---

## INV-008: Business Logic Lives in Vendure. The Storefront Is a Renderer.

**Rule:** Access control, eligibility checks, pricing, capacity enforcement, trial rules, and fulfillment decisions must be evaluated by Vendure plugins — never by the Next.js storefront.

**Rejection criterion:** Any PR that adds business logic (if/else on access, pricing, or eligibility) to the Next.js storefront is rejected.

---

## INV-009: Marketplace Indices Are Read Projections.

**Rule:** The platform-level Elasticsearch indices (`saa9vi_marketplace_sessions`, `saa9vi_marketplace_instructors`) are derived read projections. Authoritative data always lives in channel-scoped PostgreSQL tables. No marketplace write operation may bypass channel context.

**Rejection criterion:** Any mutation that creates or modifies a channel-scoped entity without a `RequestContext.channelId` is rejected.

---

## INV-010: Ad Spend Truth Is the AdSpendLedger.

**Rule:** `MarketplaceAdCampaign.spentInPaise` is a convenience cache. Truth is `SUM(AdSpendLedger.amountInPaise) WHERE campaignId = X`. Extends INV-002 to the advertising domain.

**Rejection criterion:** Any service method that calls `.update()` on an `AdSpendLedger` row is rejected.

> **INV-011 is intentionally reserved and must not be reused.** The catalog now includes invariants through **INV-031** (including INV-028, INV-029, and INV-030). Before assigning a new number, check this file, the ADR index, and `src/platform/invariants/` for existing or reserved IDs; do not infer availability from a numbering gap.

---

## INV-012: Capacity Intelligence Is Advisory. Meetings Are Never Blocked for Capacity Reasons.

**Rule:** The `CapacityIntelligenceService` warns operators when forecast load approaches pool capacity. It does not block meeting provisioning. Capacity is a signal for operators, not a gate for students.

**Delivery (amended 2026-10-02, production-readiness review item 6):** an `urgency: 'immediate'`
warning must reach a channel an operator sees during an incident — not only the
`BbbCapacityAlertLog` row. `CapacityAlertEvent` therefore requires at least one registered
subscriber that emits the ops-alert channel (`BbbCapacityAlertListener` →
`BbbOpsAlertService`, log + optional `OPS_ALERT_WEBHOOK_URL`), enforced structurally by
`AdrChecker.capacityAlertHasSubscriber()` in `npm run verify:invariants`.

**Rejection criterion:** Any code path that throws an error or returns an access-denied response solely because pool capacity is high is rejected. Removal or unregistration of the `CapacityAlertEvent` subscriber (reducing immediate alerts back to table-only) is also rejected.

---

## INV-013: Customer Deletions Are Always Anonymizations. No Cascade Deletes.

**Rule:** Customer deletion must **anonymize** all personal data rather than hard-deleting rows. Financial and audit data must retain immutable foreign key references.

**Rejection criterion:** Any schema change that adds `onDelete: CASCADE` from `Customer` or `User` to financial/audit tables is rejected.

---

## DL-030: CommissionLedger $0-Row Pattern (Stream 2 Only)

**Rule:** `CommissionLedger` rows are written for every marketplace order. Commission is permanently 0% under ADR-051 (Option C) — every row carries `commissionPercent: 0` and `commissionAmountInPaise: 0`. No commission is ever calculated, deducted, or payable. The `MARKETPLACE_COMMISSION_PERCENT` env var must be 0; any non-zero value aborts boot.

This pattern preserves complete `orderSource = 'marketplace'` GMV and attribution history for analytics. It does **not** imply commission can be enabled later.

This pattern does **not** apply to Stream 1 (`BbbUsageLedger`) or Stream 3 (`AdSpendLedger`).

---

## INV-014: BBB Infrastructure Capacity Is a Single Mutable Integer Per Organization (Current)

**Rule (current):** `BbbOrganization.maxParticipantsPerMeeting` is a single mutable integer set via admin dashboard form. `BbbRoom.maxParticipants` defaults from this value on room creation (`input.maxParticipants ?? org.maxParticipantsPerMeeting`). Any user with access to the org edit form can set this value directly.

**Rejection criterion:** `BbbRoom.maxParticipants` must never exceed `BbbOrganization.maxParticipantsPerMeeting` at provisioning time.

> **Transition note (2026-08, ADR-031 implementation):** once Portal Admin creates any `BbbPlatformCapacityPolicy` row, `maxParticipantsPerMeeting` becomes a write-through denormalized cache of the effective policy limit (`maxRoomCapacity`) — synced on organization creation and on room provisioning; manual form edits are then overridden by policy. The rejection criterion above is preserved by construction (the cache holds the ceiling). Pre-adoption (zero policy rows), the rule above applies unchanged. See `BbbPlatformCapacityPolicyService` and the roadmap Phase 2 entries.

---

## INV-016: Administrator Visibility Is Channel-Scoped

**Rule:** The `administrators` Admin API query must never leak administrators from other channels (including SuperAdmin/global administrators) to a tenant administrator. A tenant admin operating under channel X may only see administrators whose `Role.channels[]` includes channel X.

**Rationale:** Vendure's built-in `administrators` query is not channel-aware — it returns all administrators regardless of the active channel. If a tenant role is ever granted `ReadAdministrator`, the built-in query would expose global/SuperAdmin accounts to tenant admins. The TenantPlugin must override the `administrators` query to filter by the active channel's role membership.

**Rejection criterion:** Any PR that grants `ReadAdministrator` to a tenant role without also overriding the `administrators` query to be channel-scoped is rejected.

---

## INV-017: Subscription Renewals Use CAS Optimistic Locking.

**Rule:** `OrganizationSubscription` renewals must use a version-incrementing Compare-And-Swap (CAS) update to ensure idempotency across multiple workers. The worker must verify `affectedRows === 1` before publishing events or initiating billing.

**Rejection criterion:** Any renewal logic that updates `currentPeriodEnd` without checking a `version` column is rejected.

---

## INV-018: Billing Context Requires Explicit Channel Resolution.

**Rule:** Services operating on tenant subscriptions outside of a standard request-response cycle must resolve the `Channel` entity by ID and use its `token` or entity reference for `RequestContext` creation. Raw IDs must never be used for channel-based context resolution (BUG-021).

**Rejection criterion:** Any code that passes a raw database `channelId` to `RequestContextService.create({ channelOrToken })` is rejected.

---

## INV-019: Subscription Payment Attempts Are Independently Recorded Financial Facts.

**Status:** Live (registered 2026-08-30 with the recurring billing foundation; semantics decided in the Step 2 review as the "stateful attempt record" model). **Provider-neutral per ADR-038:** Razorpay is the sole active/selectable provider; the legacy Juspay implementation was removed in the provider-neutral refactor (9a31beb) and its legacy tables dropped (466a4ef, ADR-040).

**Rule:** Every recurring billing attempt against an `OrganizationSubscription` is recorded as a `SubscriptionBillingAttempt` row **before** provider execution. The only permitted mutation of an attempt row is the single lifecycle transition `initiated → succeeded | failed`, performed exclusively by the tightly-scoped attempt-recording service (renewal worker or webhook processor). A retry is always a **new** row; terminal results are never overwritten, history is never rewritten, and no API surface may expose mutation of an existing attempt.

Related constraints:
- `OrganizationSubscription` period advancement must never be treated as equivalent to successful payment — the renewal flow is CLAIM CAS → attempt → charge → FINALIZE CAS (see `SubscriptionRenewalService` state model; a finalize conflict after a successful charge is an operator-visible reconciliation incident, never an automatic retry).
- `SubscriptionBillingAttempt` carries a denormalized scalar `channelId` (ADR-003 scalar-only exception); all ledger queries must scope by it — a bare `repository.find()` is a BUG-031-class channel-isolation bug.
- Provider webhook events must reconcile an existing `initiated` attempt for the matching provider charge (oldest first, FIFO on `attemptedAt`) and must never create a parallel attempt while one exists. When NO initiated attempt exists (e.g. the initial `subscription.activated` payment outside the renewal scan window), the webhook creates **exactly one** terminal webhook-only attempt via `recordAttemptFromWebhook()`. Attempts must only be written via the provider-neutral `SubscriptionBillingAttemptService` — no provider-specific parallel attempt ledger may exist. Provider-issued identifiers (`providerPaymentId`, `providerEventId`, `providerInvoiceId`) are persisted in the same atomic CAS UPDATE as the terminal status — never via a separate pre-write — so a crash between metadata write and terminal transition cannot cause a replayed event to be swallowed while the attempt remains `initiated`. Concurrent webhook workers persisting the same provider payment are additionally guarded by `UNIQUE(provider, providerPaymentId) WHERE providerPaymentId IS NOT NULL` (index `UQ_billing_attempt_provider_payment`); the unique-violation loser re-resolves the winning terminal attempt and converges through the same replay-safe reconciliation helper rather than silently returning.

**Rejection criterion:** Any code path that updates a `SubscriptionBillingAttempt` row already in a terminal state (`succeeded`/`failed`), collapses retries into an existing row, advances the subscription period without a successful payment finalize, or queries the ledger without channel scoping is rejected.

---

## ADR-037: Separation of Subscription Discovery and Execution.

**Rule:** To ensure durability and horizontal scalability, subscription renewal is split into two phases:
1. **Discovery (ScheduledTask):** Identifies due subscriptions and enqueues BullMQ jobs.
2. **Execution (JobQueue):** Performs the actual renewal, billing, and event publication.

---

## INV-015: BBB Infrastructure Capacity Is Platform-Controlled.

**Status:** Live (ADR-031).

**Rule:** BBB infrastructure capacity limits (`BbbRoom.maxParticipants`, `BbbOrganization.maxParticipantsPerMeeting`, `BbbOrganization.concurrentMeetingLimit`) are governed by `BbbPlatformCapacityPolicy` controlled by Portal Admin. Tenant administrators control commercial capacity (`ProductVariant.stockLevel`) but cannot increase BBB resource limits beyond what the platform policy allows.

**Three distinct capacity layers (live):**

| Layer | What it controls | Who controls | Entity |
|---|---|---|---|
| Platform infrastructure | BBB server load, concurrent participants, simultaneous live rooms | Portal Admin | `BbbPlatformCapacityPolicy` |
| Academy commercial | How many customers can buy | Tenant Admin | `ProductVariant.stockLevel` |
| Session enrollment | How many students can attend a session | Tenant Admin (capped by policy) | `BbbScheduledSession.maxAttendees` |

**Packaging ceiling vs consumption allowance (added 2026-09-25).** A *packaging* ceiling — how many things may exist **at once** (`defaultRoomCapacity`, `maxRoomCapacity`, `maxConcurrentParticipants`, `maxConcurrentMeetings`) — lives in `BbbPlatformCapacityPolicy` and is denormalized onto the organization. A *consumption* allowance — how much may be **used** per day or per billing period — lives in `BbbCapacityGrant` and is never a policy field. Concurrency is a ceiling; daily live minutes are an allowance. The two must not be conflated (ADR-031 amendment).

**Write-through caches are tier-aware.** `BbbOrganization.maxParticipantsPerMeeting` caches `defaultRoomCapacity`; `BbbOrganization.concurrentMeetingLimit` caches `maxConcurrentMeetings`. Both are synced from the policy, and a value is applied **only** when resolution came from Tier 1 (channel override) or Tier 2 (plan-matched). A Tier 3 platform-default or Tier 4 hardcoded fallback must **never** overwrite an Admin-set organisation value — `getEffectivePolicy()` always returns a policy, so an unconditional sync would silently reset every paid tenant lacking a plan-specific row.

**Convergence, not listener ordering (added 2026-09-25).** `TenantRegisteredEvent` has two independent subscribers in different plugins with no guaranteed relative order, so an org-creation sync may legitimately resolve before the subscription row exists. Plan-derived values therefore converge: org-creation sync, a `SubscriptionPlanChangedEvent` consumed by a BBB-side listener, and a startup reconciliation pass. No part of this invariant may depend on subscriber ordering.

**Rejection criterion:** Any code path that allows a tenant administrator to set `BbbRoom.maxParticipants`, `BbbOrganization.maxParticipantsPerMeeting`, or `BbbOrganization.concurrentMeetingLimit` above the corresponding `BbbPlatformCapacityPolicy` limit is rejected. A policy value may additionally be applied *downward* (a free tier's ceiling of 1 lowers a default of 5).

---

## INV-020: Provider-Cycle Is the Identity of a Paid Period (ADR-041)

**Status:** Live (registered 2026-09-20, ADR-041).

**Rule:** A provider-originated successful billing event (Razorpay `subscription.charged` or charge-bearing `subscription.activated`) MUST finalize the exact provider billing cycle represented by that event (`current_start` → `current_end`). Local period arithmetic (`currentPeriodEnd + 1 month`) MUST NOT be used as the source of truth for period advancement on the provider-driven path.

**Corollary — monotonic progression:** The local `currentPeriodStart` may only advance to a provider cycle start that is strictly greater than its current value. A duplicate, stale, or out-of-order provider cycle cannot advance the local state. The finalization CAS expresses this as:

```sql
WHERE id = :id
  AND version = :guardVersion
  AND (currentPeriodStart IS NULL OR currentPeriodStart < :targetStart)
```

**Corollary — durable cycle carrier:** `SubscriptionBillingAttempt.billingPeriodStart` and `billingPeriodEnd` (YYYY-MM-DD UTC, both nullable) are the durable carrier of the provider cycle. Uniform semantics: `NULL` = cycle identity unknown/not applicable (initiated rows; failed rows without authoritative cycle). A date value = authoritative provider cycle start/end. `finalizeAfterPayment()` reads them from the attempt row on every call without re-parsing the original webhook payload.

**Corollary — failure-cycle guard requires only `current_start`:** G6's freshness comparison (`providerCycleStart <= localCurrentPeriodStart` → stale) requires only the cycle start. `current_end` is not required for cycle ordering. Contrast with G2 charge events where both fields are required to establish a billing period to finalize.

**Corollary — UTC date granularity:** Saa9vi models recurring billing cycles at UTC calendar-date granularity. Provider Unix timestamps are normalised to `YYYY-MM-DD` (UTC) before storage. This is an explicit design choice for monthly plans; sub-day timestamp precision is not preserved.

**Corollary — fail closed:** A charge-bearing webhook event that does not carry valid `current_start` / `current_end` fields MUST throw an error (not return silently) so the queue retry/terminal-failure machinery activates. Silent return would cause the inbox event to be marked `processed`, permanently losing the event.

**Corollary — no +1-month fallback:** A pre-G2 legacy attempt row lacking `billingPeriodEnd` MUST NOT be auto-finalized using `+1 month` arithmetic. A reconciliation incident is recorded instead so an operator can verify the correct provider cycle and apply it manually.

**Related invariants:** INV-017 (CAS optimistic locking), INV-019 (attempt record lifecycle).

**Rejection criterion:** Any code path that derives a provider-originated billing period from `new Date(currentPeriodEnd).setMonth(+1)`, or that allows a charge webhook with missing `current_start`/`current_end` to be marked `processed` without operator intervention, is rejected.


---

## INV-021: BbbScheduledSession Starts as DRAFT and Must Be Explicitly Published

**Rule:** A newly created `BbbScheduledSession` MUST start in `DRAFT` status. It MUST NOT be visible to learners, trial-registerable, or startable by a trainer until a platform operator or tenant admin explicitly calls `publishBbbScheduledSession`, which transitions it to `SCHEDULED`.

**FSM:**
```
DRAFT → SCHEDULED → LIVE → FINISHED
      ↘ CANCELLED         ↗ CANCELLED (from SCHEDULED)
```

**Corollaries:**
- `startScheduledSession` (Shop API) MUST reject any session not in `SCHEDULED` status with a clear message directing the caller to publish first.
- `publicScheduledSessions` (Shop API) MUST filter on `status IN (SCHEDULED, LIVE)` — DRAFT sessions MUST NOT appear in learner-facing queries.
- `TrialRegistrationService.register()` MUST reject registration for sessions in `DRAFT`, `FINISHED`, or `CANCELLED` status.
- Marketplace indexing eligibility: `visibility === PUBLIC AND status IN (SCHEDULED, LIVE)`. All other status values cause removal from the public index.

**Rejection criterion:** Any code path that allows a `DRAFT` session to appear in learner-facing Shop API queries, be started by a trainer, or receive trial registrations is rejected.

---

## INV-022: BbbOrganization Session Cap Is Enforced Atomically

**Rule:** When `BbbOrganization.maxSessionsPerOrg > 0`, the count of non-terminal sessions (`DRAFT + SCHEDULED + LIVE`) for that organization MUST NOT exceed the cap. The cap check and any new session insert MUST execute inside the same database transaction, with a pessimistic write lock (`SELECT … FOR UPDATE`) held on the `BbbOrganization` row for the duration of that transaction.

**Corollaries:**
- The resolver mutation (`createBbbScheduledSession`, `createSessionsFromTemplate`) MUST be decorated with `@Transaction()` so `ctx` carries an active transaction before the lock is acquired.
- `withTransaction()` MUST NOT be used to wrap the cap check — it creates a separate transaction boundary that releases the lock before the insert, making the check non-atomic.
- For batch generation (`createSessionsFromTemplate`), the cap is checked against the entire batch size in one locked check; partial batch creation is not permitted.
- `maxSessionsPerOrg = 0` means unlimited; no lock or count is required in that case.

**Rejection criterion:** Any cap enforcement that acquires the org lock in one transaction and inserts sessions in a separate transaction is rejected.

---

## INV-023: BbbSessionTemplate Is a Factory Entity, Not a Booking Entity

**Rule:** `BbbSessionTemplate` is a reusable configuration carrier for generating `BbbScheduledSession` instances. It MUST NOT be used as a booking record, a meeting proxy, or a source of truth for individual session lifecycle. Deleting a template MUST NOT affect already-generated sessions.

**Corollaries:**
- `defaultTrainerId` MUST reference an active `BbbOrganizationMember` belonging to the template's organization. This is validated at both template creation and session generation time.
- `durationMinutes` MUST be between 1 and 1440 (inclusive).
- A single `createSessionsFromTemplate` call MUST NOT generate more than 100 sessions.
- Duplicate ISO 8601 start times within a single batch MUST be rejected before any DB write.
- `channelId` on generated sessions is inherited from `template.channelId`, which is derived from the owning organization at template creation time (INV-001 authoritative aggregate).

---

## INV-024: Marketplace Listing Eligibility Is a Subscription Entitlement (ADR-042)

**Rule:** A tenant channel's marketplace listing eligibility is determined solely by:
(a) `SubscriptionPlan.marketplaceListingEnabled = true`, AND
(b) `OrganizationSubscription.status = 'active'` OR (`status = 'past_due'` AND `now() < marketplaceGraceUntil`).

Hostname configuration (`tenantSlug`, `customDomain`), Razorpay `providerStatus`, and provider subscription ID existence are NOT eligibility signals. `marketplaceGraceUntil` is set by the Saa9vi subscription FSM (on `past_due` transition) and evaluated using the Saa9vi server clock — never derived from provider state.

**Rejection criterion:** Any code path that grants or denies marketplace listing based on hostname, `providerStatus`, or provider subscription existence is rejected.

**Structural checker (since 2026-09-23):** `AdrChecker.marketplaceEntitlementInvariants()` (`src/platform/invariants/adr.checker.ts`) — verifies the plan flag defaults to false, the grace column exists, exactly one shared policy evaluator (`CommercialEntitlementService.channelMarketplaceEligible()`) gates `MarketplaceIndexerService.indexSession()`, the FSM owns the grace transitions, and no prohibited signal appears in the policy's executable code. Runs under `npm run verify:invariants`.

---

## INV-025: Tenant Theme Is Channel-Isolated, Immutable Once Published, and Commercially Gated (ADR-043)

**Rule:** A `TenantTheme` row is scoped to exactly one `channelId` (derived from the authoritative request channel, `ctx.channelId` — immutable thereafter). Tenant theme configuration (colours, logo, fonts, custom CSS) MUST NOT be applied to: the Saa9vi admin portal, the marketplace surface (`marketplace.saa9vi.com`), or any other tenant's storefront pages.

**Corollaries:**
- At most one `active` theme exists per channel — enforced by a PostgreSQL partial unique index (`UNIQUE(channelId) WHERE status = 'active'`), not merely by service convention. A losing concurrent publisher fails closed (23505).
- Published versions (`active`/`archived`) are immutable; only `draft` rows are editable. `version` is allocated at draft creation (`MAX(version)+1` under a per-channel advisory lock) and is NOT incremented on save. Live changes require a new draft version, which is what makes rollback deterministic.
- A non-null `logoAssetId` MUST resolve to an existing Asset whose `channels[]` contains the tenant's own channel.
- Commercial gating: creating, updating, publishing, rolling back, or draft-cloning a tenant theme — and the public storefront read (`myTenantTheme`) — require the L1 entitlement (subscription exists + `plan.whitelabelEnabled === true` + status ∈ {`trialing`, `active`, `past_due`}), evaluated solely by `TenantCommercialEligibilityService`. Ineligible storefront reads resolve to the platform default (`myTenantTheme` returns `null`).
- `resetTenantTheme` (removing branding) is always permitted — it can never create theming state.
- Custom CSS (L3), when enabled, MUST be constrained to a tenant-scoped stylesheet boundary. Prohibited constructs and external resource loading MUST be rejected at save time, not merely at render time. Scoping + CSP + prohibited-construct rejection together form the security boundary — CSS sanitization alone is insufficient.
- Tenant theme data MUST NOT include executable JavaScript in any form.
- The marketplace surface always renders with the Saa9vi platform theme regardless of which tenant's sessions are displayed.

**Rejection criterion:** Any code path that applies tenant theme data to the admin portal, marketplace pages, or another tenant's storefront — that permits two active themes per channel, that mutates a published version in place, that serves a tenant theme to a commercially ineligible tenant (other than the always-permitted reset), or that accepts a logo asset from another channel — is rejected.

---

## INV-026: The Daily Live Allowance Is a Server-Day Grant with Exactly One Writer (ADR-045)

**Rule:** A plan's live allowance is delivered through exactly one mechanism, selected by the
plan's provider identity, and the two mechanisms are **disjoint**:

- `SubscriptionPlan.providerPlanId IS NULL` (provider-free / Free Basic) → a **60-minute
  `BbbCapacityGrant(sourceType = 'subscription')` per Saa9vi server day**, written by
  `BbbDailyAllowanceService`. The plan receives **no** billing-period allowance.
- `providerPlanId IS NOT NULL` (provider-backed / paid) → an `includedBbbMinutes` pool written
  by the renewal path. The plan receives **no** daily grant, even when the pool is exhausted.

`BbbDailyAllowanceService` is the **only** writer of daily grants. Triggers are plural and
read-only with respect to the grant table: the hourly scheduled task
(`bbb-daily-allowance`, `cron.every(1).hours()`) and the `SubscriptionPlanChangedEvent`
consumer in `BbbSubscriptionListener` both call the service and never write grants themselves.

**Corollaries:**
- The identity of a daily grant is `(organizationId, validFrom = startOfServerDay(now),
  sourceType = 'subscription')`. A second grant for the same organization and server day MUST
  NOT be written — the `myLiveUsage` sum would silently report 120 minutes for a 60-minute day.
- `validFrom` is the server-clock midnight of the day and `validUntil` is the last millisecond
  of that same day (one millisecond before the next midnight), never the next day's `validFrom`.
  Both bounds are tested inclusively, so the windows of consecutive days are strictly disjoint.
- The one-writer rule is enforced by a read-then-insert existence check under a **per-key
  PostgreSQL advisory lock** (`pg_advisory_xact_lock(hashtextextended(key, 0))`) inside one
  transaction, so concurrent sweeps cannot both miss the check. The advisory lock is the
  current mechanism; a partial unique index on `(organizationId, validFrom, sourceType)
  WHERE sourceType = 'subscription'` is the recorded stronger form and is deferred (see
  ADR-045 residual).
- The server clock is authoritative for day boundaries. No per-tenant timezone is consulted,
  and no clock other than the one that computed `validFrom`/`validUntil` evaluates
  `validFrom <= now AND validUntil >= now` at read or provisioning time.
- Daily grants are ordinary commercial grants: `sourceType = 'subscription'`,
  `isUnbounded = false`, `grantedMinutes = DAILY_ALLOWANCE_MINUTES`, `exhausted = false`,
  `consumedMinutes = 0`. They are **not** the `internal_overhead` sentinel and MUST NOT be
  excluded from tenant-selectable source types.
- The daily set is read from the subscription table with `status IN ('trialing', 'active')`,
  mirroring plan-derived capacity's plan lookup (one definition of "the plan in force").
  `past_due` is a paid-only state and is excluded.
- A missing `BbbOrganization`, or a write failure, is fail-soft: the trigger logs and the
  hourly sweep retries. A daily allowance fault MUST NOT fail a tenant registration or abort a
  sweep, and MUST NOT mask a capacity-convergence fault.
- No backfill: a day whose window has closed is never re-granted.
- Allowance enforcement is unchanged — the daily grant is consumed and gated by the existing
  provisioning selection. No pre-enqueue allowance check may be added (D-6: the meeting FSM
  owns terminality; an exhausted allowance lands the meeting in terminal `Failed`).

**Rejection criterion:** Any code path that writes a daily allowance grant outside
`BbbDailyAllowanceService`, that grants a daily allowance to a provider-backed plan, that
grants a billing-period allowance to a provider-free plan, that grants twice for the same
organization and server day, that reads a day boundary from a clock other than the server
clock, or that blocks meeting enqueueing on allowance grounds — is rejected.

**Structural checker (since 2026-09-25):** `AdrChecker.dailyAllowanceInvariants()`
(`src/platform/invariants/adr.checker.ts`) — verifies the constant and discriminator exist, the
window is half-open-free and disjoint, the per-key advisory lock and the idempotency key are
present, the writer is the only module writing daily grants, the task is hourly and registered,
both triggers call the writer, the paid-plan ban is in the writer, the read model is unchanged,
and no pre-enqueue allowance probe was added. Runs under `npm run verify:invariants`.

## INV-027: Room Preview and Room Join Evaluate the Same Authorization Sources (BUG-045)

**Rule:** The customer-facing room access decision exists in exactly one place. The Shop API `bbbRoomStatus`
(preview), `bbbJoinRoom` (action; delegates to `BbbMeetingService.joinRoom()`), and any future room-access surface MUST derive their answer from
a single shared evaluation — the pure policy module `room-access.policy.ts` (expiry/role
semantics) plus the shared service evaluator — over the same four sources, in this order:

1. active `BbbOrganizationMembership` (FEAT-001 staff short-circuit; `org_admin`/`moderator` →
   `MODERATOR`, any other role → `VIEWER`),
2. active `BbbOrganizationMember` (legacy staff; moderator-capable roles → `MODERATOR`),
3. valid `BbbEntitlement { type: 'bbb_room', resourceId: roomId }` (`validFrom <= now <=
   validUntil`) → `VIEWER`,
4. valid `BbbEnrollment { roomId, customerId, active: true }` (legacy / admin-created; the same
   `validUntil`/`expiresAt` window semantics the preview applies today) → `VIEWER`.

`allowed = any source passes`; `isModerator` derives only from sources 1–2.

**Corollaries:**
- Authorization runs **before** provisioning is requested. The internal `BbbMeetingService.joinRoom()`
  path used by `bbbJoinRoom` MUST evaluate the shared decision before calling `requestProvisioning`; a denied customer must never enqueue a meeting,
  acquire a grant linkage, or reach BBB `createMeeting`.
- Preview denial ⇔ join denial for the same `(customer, room)` at the same instant. A source
  recognized by one surface MUST be recognized by the other (BUG-045's two contradictions:
  enrollment visible-but-unjoinable; membership joinable-but-preview-denied).
- Expiry and role semantics live in the policy module only; no call site re-implements
  `validUntil`/`expiresAt` comparisons or role-to-BBB-role mapping for room access.
- This invariant governs **room** access only. Session access (`getJoinUrl` for
  `BbbScheduledSession`) and tenant scoping (`BbbChannelAccessService`) are unchanged.

**Rejection criterion:** Any new room-access surface that hand-rolls its own source list, any
edit that adds or removes a source from `BbbMeetingService.joinRoom()` or `bbbRoomStatus` without changing the shared
evaluation, and any ordering that authorizes after `requestProvisioning` — is rejected.

**Structural checker (since 2026-09-30):** `RoomAccessChecker`
(`src/platform/invariants/room-access.checker.ts`) — verifies both resolver/service call paths delegate to the
shared evaluator, the policy module enumerates all four sources, and `BbbMeetingService.joinRoom()` evaluates access
before `requestProvisioning`. Registered in `src/platform/invariants/cli.ts`; runs under
`npm run verify:invariants`.

---

## INV-028: Metered Billing Truth Is `BbbMeteredUsage`; Money Is Rounded Once per Month (ADR-047)

**Rule:** For an organization with `billingMode = 'metered'`, the billing fact is the
**`BbbMeteredUsage` row** — one append-only row per completed meeting, `UNIQUE(meetingId)`,
written by the database write itself (`INSERT … ON CONFLICT (meetingId) DO NOTHING RETURNING id`),
never by check-then-insert (INV-002, extended). Four consequences are binding:

1. **Learner math is one formula.** `learnerCount = max(0, participantCount − moderatorCount)`;
   moderators/trainers are never billable; `learnerMinutes` is the sum of per-minute samples, so
   the charge tracks attendance, not wall-clock duration. The formula exists once, in the pure
   module `services/metered-billing.policy.ts`.
2. **Money is derived, never stored.** No `chargePaise` column exists on any metered entity.
   The rupee amount is computed by the single pure helper `computeMonthChargePaise(...)`, which
   **both** the read summaries and the spend-limit guard call — one rounding implementation, so a
   guard can never disagree with the number it protects. Money is integer paise; floats are
   prohibited. Rounding happens **once per month**, not per meeting.
3. **Every completed metered meeting produces a row, even at zero charge** (no learners,
   trainer-only, or under the fair-billing threshold). Absence of a row means "not yet billed",
   so the recovery scan terminates; the grant path's under-threshold gap is explicitly *not*
   inherited.
4. **`periodMonth char(7)` is snapshotted at write time**; month aggregation is string equality
   with no timezone arithmetic in SQL.

**Rejection criterion:** any service method that updates or deletes a `BbbMeteredUsage` row, any
second implementation of learner math or of monthly rounding (including a stored `chargePaise`),
any float in a money path, any metered meeting completed without a usage row, or any row written
outside the metered billing service — is rejected.

**Structural checker (since 2026-09-30):** `MeteredBillingChecker`
(`src/platform/invariants/metered-billing.checker.ts`) — Phase 0 asserts the documentation and
registration shape; Phase 2 extends it with the code-level assertions (metered provisioning never
consults grants, single rounding implementation, no money column, purity of the policy module).
Registered in `src/platform/invariants/cli.ts`.

---

## INV-029: Tenant-Tier Reads Resolve Their Organization From the Channel (ADR-047)

**Rule:** Every tenant-facing BBB read must be constrained by `ctx.channelId` through
`BbbChannelAccessService`. An explicit `organizationId`/resource ID is permitted only when the
resolver asserts ownership before the read. If an optional argument is omitted, the fallback must
still be channel-scoped — never widened to every tenant. Unrestricted cross-tenant reads are
reserved for platform-tier callers.

**Corollaries:**
- Cross-tenant reads are legitimate only on **platform-tier** surfaces gated by
  `BBBPlatformInfrastructure` / `BBBAdmin` (e.g. `bbbOrganizations`, platform billing summaries).
- A caller-supplied organization/resource ID is untrusted. Tenant paths must assert ownership
  through `BbbChannelAccessService`; platform paths may proceed only after the platform permission gate.
- `bbbMeetings` intentionally retains an optional `organizationId`: an explicit value is asserted
  against the caller's channel, while the no-ID tenant path joins `org.channels` on `ctx.channelId`.
  Platform callers may use the unrestricted no-ID path.
- Extended by SEC-008: the billing controls that guard postpaid exposure (`billingMode`,
  `ratePaisePerLearnerHour`, `monthlySpendLimitPaise`, `suspended`) are platform-only writes, so a
  tenant cannot widen its own exposure or clear its own suspension.

**Rejection criterion:** any tenant-tier resolver that threads a client-provided
`organizationId`/`channelId` into a read or write, any optional-argument path where omission
returns other tenants' data, and any tenant-callable mutation that mutates platform billing
controls — is rejected.

**Current implementation (verified on 2026-11-16):** BUG-046 is fixed in
`BbbMeetingService.findAll()`: explicit organization/room arguments are ownership-asserted, and
the no-argument tenant path derives the organization set through `org.channels` and
`ctx.channelId`. BUG-047 is fixed in `BbbOrganizationService.update()` by the tenant-editable
field allowlist (`name`, `recordingEnabled`); suspension, billing, and capacity controls remain
platform-only. See `docs/architecture/security.md` SEC-008.



## INV-030: Platform Payment Methods Are Not Auto-Assigned to Tenant Channels (ADR-051)

**Rule:** Saa9vi platform payment methods are not automatically assigned to tenant channels. Flow A (tenant-admin payments to Saa9vi) uses platform credentials; Flow B (tenant-client collections) is configured separately through tenant-owned payment accounts. Tenant roles may read Vendure PaymentMethods but must not hold PaymentMethod create/update/delete permissions. The dummy payment handler is permitted only for development and tests; production startup must reject enabled dummy handlers.

**Enforcement:** `PaymentHygieneChecker` (`src/platform/invariants/payment-hygiene.checker.ts`) statically verifies (1) tenant PaymentMethod permissions are read-only, (2) dummy-handler configuration is dev/test-gated, (3) tenant registration does not auto-assign the platform Razorpay handler, and (4) the production guard is registered. `PaymentsProductionGuard` performs the live per-channel dummy-handler check at application bootstrap outside development. The structural checker is run through `npm run verify:invariants`.

---

## INV-031: `BbbServer.currentLoad` Is Measured, Not Assumed (ADR-050)

**Rule:** `BbbServer.currentLoad` is a measured value in attendees, written only by `BbbServerLoadService` (its 1-minute poll) and the create-time increment (`noteMeetingCreated`). Selection never refuses a meeting solely for load.

**Rationale:** The native pool ranks servers by utilisation. If any other code path writes `currentLoad`, or any selection path returns no server while a healthy non-excluded server exists, load ceases to be a measured, trustworthy signal and the pool degrades to random selection again.

**Rejection criterion:** any other writer of `currentLoad`, or any selection path that returns no server while a healthy non-excluded server exists.

---

## INV-032: Keycloak Is Identity, Not Subscription Authority; PILOS Enforces Tenant Entitlement (ADR-057)

**Rule:** Keycloak is the shared OIDC identity provider for PILOS and Vendure Admin SSO, but it is **not** the subscription authority. Subscription state (effective status, plan, periodStart and validUntil) is owned by Vendure's subscription domain and must not be stored, calculated, or gated by Keycloak token claims.

**Tenant identity and user identity are distinct:**
- Vendure Channel ID is the stable tenant reference exchanged with PILOS.
- A Keycloak identity is linked by a validated OIDC issuer + subject pair (`iss + sub`); email alone is never an identity key.
- TenantPlugin owns the Vendure identity-to-Channel mapping. The mapping uses scalar `channelId` and must not create a second tenant entity or a redundant Channel join table.
- PILOS owns its local moderator membership and operational roles. Assigning a Keycloak identity to a Vendure Channel does not, by itself, create or authorise PILOS membership.

PILOS enforces both conditions on the backend for every protected operation (tenant/room/meeting administration, meeting start/join, and other tenant operations):
1. the user has an active membership and the required PILOS operational role for that tenant; and
2. the tenant entitlement is active and the current time is before its finite `validUntil`.

**Entitlement synchronization requirements:**
- There is one tenant-level entitlement, not a separate subscription for every moderator.
- The snapshot carries tenant reference, effective status, plan, period start, finite validUntil and a strictly increasing version.
- The version is monotonic per Channel across all subscription rows, including cancellation followed by resubscription; a row-local subscription version must not reset the tenant version.
- Duplicate delivery is a no-op; stale versions are rejected. Failed deliveries are retried and reconciliation restores the latest effective Vendure snapshot.
- Scheduled cancellation at period end preserves access until the paid period ends. Immediate suspension/cancellation and actual expiry block access; delayed delivery must not extend access beyond validUntil.
- Status/assessment reads are read-only. Reconciliation repair is explicit and idempotent.
- A sender-side `delivered` flag is not proof that PILOS persisted the version. Confirmed remote state must be based on an accepted durable version or a PILOS read/reconciliation response.

A frontend, middleware, or Keycloak role check alone is insufficient. Missing, unknown, expired, or suspended tenant entitlement fails closed.

**Rejection criterion:** any access check that grants PILOS operations based solely on a Keycloak login, email, or role claim without tenant-level entitlement and membership checks; any code path that stores subscription state in Keycloak; any tenant version reset; or any code path that treats sender-side delivery as proof of remote persistence without confirmation.
