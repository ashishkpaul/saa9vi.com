# Architecture Decision Record

> **Purpose:** Document enduring architectural decisions, their rationale, alternatives considered, and consequences. This document is **timeless** — it does not track implementation status, bugs, or roadmaps. Those belong in `docs/implementation/`.
>
> **Canonical source.** This is the authoritative ADR archive and supersedes the legacy `docs/adr/platform-adr.md` (whose archived ADR/DL numbering differs). Invariants live in `docs/architecture/invariants.md`. Add new ADRs/invariants here, not in the legacy file.

---

## ADR-001: Channel = Tenant

**Status:** Active

**Decision:** The Vendure `Channel` is the sole tenant identity system. Every tenant-scoped entity is scoped to a Channel.

**Rationale:** Vendure's `RequestContext` carries the active `channelId`. `ListQueryBuilder` and `TransactionalConnection.findOneInChannel` automatically filter by this channel. A parallel identity system creates two sources of truth that drift in production under concurrent writes.

**Alternatives Rejected:**

- Separate `tenantId` column (dual source of truth)
- Separate database per tenant (operational overhead)

**Consequences:**

- All tenant-scoped entities must implement `ChannelAware`
- Exceptions documented for `InstructorProfile` (DL-010), `BbbEntitlement` (DL-011), `BbbOrganizationMembership` (DL-017)
- See INV-001 in `docs/architecture/invariants.md`

---

## ADR-002: BbbEnrollment Interim, Entitlement Target

**Status:** Active

**Decision:** `BbbEnrollment` is an interim access mechanism. `BbbEntitlement` is the target access primitive. The primary join path (`joinRoom()`) has been migrated to use `BbbEntitlementService.hasAccess()`. `BbbEnrollment` is retained for the trial-conversion audit trail (`convertTrialToEnrollment` still creates `BbbEnrollment` rows via `trial_conversion` source) pending Phase 1.5 cleanup.

**Rationale:** Generalizing now prevents 5 separate access tables in 18 months. The migration is complete for the primary room-access path; `BbbEnrollment` cleanup is deferred to avoid breaking the trial-conversion audit trail.

**Alternatives Rejected:**

- Keep `BbbEnrollment` forever (accumulates tech debt per new product type)
- Migrating trial-conversion path in Phase 1 (breaks audit trail for existing trial conversions)

**Consequences:**

- `BbbEntitlement` supports `bbb_session` and `bbb_room` types
- `BbbEnrollment` remains as legacy room-access path for trial conversions only
- `convertTrialToEnrollment` still writes `BbbEnrollment` rows (Phase 1.5 cleanup pending)
- See INV-003 in `docs/architecture/invariants.md`

---

## ADR-003: `channels[]` ManyToMany + `channelId` Scalar

**Status:** Active

**Decision:** Entities carry both a `@ManyToMany(() => Channel) channels[]` join table and a scalar `channelId` column.

**Rationale:** `channels[]` enables framework tooling (`assignToCurrentChannel`, `findOneInChannel`). `channelId` scalar enables efficient direct joins without querying the join table.

**Alternatives Rejected:**

- `channelId` scalar only (loses framework channel-safety)
- `channels[]` only (loses query efficiency)

---

## ADR-004: Append-Only BbbUsageLedger

**Status:** Active

**Decision:** `BbbUsageLedger` rows are never updated, never deleted.

**Rationale:** Immutable billing facts; no retroactive mutation risk; enables audit.

**Alternatives Rejected:**

- Live calculation from `BbbMeeting.durationMinutes` (fragile, mutation risk)

**Consequences:**

- Extended to `AdSpendLedger`, `AdWalletLedger`, `BbbCapacityAlertLog`, `CommissionLedger`, `TenantRegistrationLog`
- See INV-002 in `docs/architecture/invariants.md`

---

## ADR-005: Webhook Persist-Before-Process

**Status:** Active

**Decision:** BBB webhooks are persisted to `BbbWebhookEvent` before any processing occurs. Processing happens asynchronously via BullMQ.

**Rationale:** Enables replay, audit, recovery; idempotency guaranteed by job deduplication.

**Alternatives Rejected:**

- Inline processing (no replay, silent loss on crash)

**Consequences:**

- See INV-004 in `docs/architecture/invariants.md`

---

## ADR-006: BbbScheduledSession as Commercial Product Entity

**Status:** Active

**Decision:** `BbbScheduledSession` is the commercial product entity, not `BbbRoom`.

**Rationale:** Trainers sell scheduled time slots, not abstract rooms. Marketplace requires browsable sessions with price and capacity.

**Alternatives Rejected:**

- `BbbRoom` as the product entity (too abstract, no time dimension)

---

## ADR-007: Postgres for Transactions, Elasticsearch for Search

**Status:** Active

**Decision:** PostgreSQL is the single source of truth for all transactional data. Elasticsearch is a derived read projection rebuilt on events.

**Rationale:** Single source of truth in PG; ES as a derived read projection rebuilt on event.

**Alternatives Rejected:**

- Dual-write to ES (synchronization failures)
- PG-only search (performance degrades at 10K+ instructors)

---

## ADR-008: Self-Hosted BBB

**Status:** Active

**Decision:** BigBlueButton is self-hosted.

**Rationale:** Data residency (India), cost control, integration depth.

**Alternatives Rejected:**

- Zoom/Meet (no API for room-level access control)
- BBB SaaS (loses per-meeting credential control)

---

## ADR-009: Caddy for Reverse Proxy and Custom Domain TLS

**Status:** Active

**Decision:** Caddy handles TLS termination and custom domain routing.

**Rationale:** Automatic Let's Encrypt; Caddyfile is programmable via Admin API.

**Alternatives Rejected:**

- Nginx (manual cert management)
- Traefik (more complex for this use case)

---

## ADR-010: InstructorProfile Not ChannelAware (DL-010)

**Status:** Active

**Decision:** `InstructorProfile` uses scalar `channelId` without full `ChannelAware` implementation.

**Rationale:** 1:N channel-to-instructors; `assignToCurrentChannel` overhead per create not warranted; all queries are explicit and code-verified.

**Alternatives Rejected:**

- Full `ChannelAware` implementation (adds join table, no practical benefit)

---

## ADR-011: BbbEntitlement Not ChannelAware (DL-011)

**Status:** Active

**Decision:** `BbbEntitlement` uses scalar `channelId` without full `ChannelAware` implementation.

**Rationale:** Same pattern as DL-010: simple access checks rarely need the join table.

**Alternatives Rejected:**

- Full `ChannelAware` implementation (adds join table with no query-benefit at current access-check volume)

---

## ADR-012: BbbScheduledSession Uses (organizationId, slug) Not (channelId, slug)

**Status:** Active

**Decision:** Sessions use `(organizationId, slug)` composite unique index, not `(channelId, slug)`.

**Rationale:** Sessions are scoped to organizations. Org-to-channel is 1:1 making org-scoped slugs equivalent to channel-scoped slugs while matching domain semantics.

**Alternatives Rejected:**

- `(channelId, slug)` composite (requires joining org to resolve channel for every slug lookup)

---

## ADR-013: BbbWebhookEvent Uses simple-json Not jsonb

**Status:** Active

**Decision:** `BbbWebhookEvent.payload` uses `simple-json` column type, not `jsonb`.

**Rationale:** Keeps Postgres as the only DB dependency; avoids migration if switching DB provider; no query-time JSON-path queries needed.

**Alternatives Rejected:**

- `jsonb` (enables PG-specific JSON queries not needed for the replay/audit use case)

---

## ADR-014: BbbServerSelectionService Uses Opaque currentLoad

**Status:** Active

**Decision:** `BbbServerSelectionService` uses opaque `currentLoad` integer for server selection, not a hard-coded formula.

**Rationale:** Decouples selection algorithm from scoring formula; reconciliation service owns scoring logic and can evolve it without touching selection.

**Alternatives Rejected:**

- Hard-coded `activeMeetingCount × avgParticipants` formula inside selection service (couples two concerns)

---

## ADR-015: navMenuItem on Route Definitions, Never items Inside navSections

**Status:** Active

**Decision:** Dashboard nav links are registered via `navMenuItem` on route definitions. `navSections` only defines section containers.

**Rationale:** `DashboardNavSectionDefinition` type constraint enforced by TypeScript; confirmed by BBB and Tenant plugin code audit.

**Alternatives Rejected:**

- `items` array inside section (fails at compile time — TS-2353)

---

## ADR-016: Single Shared Next.js Storefront

**Status:** Active

**Decision:** A single shared Next.js storefront serves all tenants. Tenant identity is resolved from hostname.

**Rationale:** Eliminates per-tenant code deployments; backend plugin evolution is decoupled from storefront deployments; matches Shopify/Kajabi/Teachable operating model at scale.

**Alternatives Rejected:**

- Per-tenant Next.js fork (500 tenants = 500 deployment pipelines)
- iframe embedding (SEO dead, mobile broken)

**Formerly:** the legacy `docs/adr/platform-adr.md` recorded this decision as **DL-016** and discussed it under legacy **ADR-013 "Frontend Independence & API Evolution"**. Renumbered to **ADR-016** here to resolve the two-file collision. Cite **ADR-016** for the shared-storefront decision (see INV-005 in `docs/architecture/invariants.md`).

> **ⓘ Historical collision (see SEC-004 precedent in `docs/architecture/security.md`):** the legacy `docs/adr/platform-adr.md` also uses **ADR-016** for an unrelated decision — *"Platform Dashboard Branding Layer"* (`PlatformDashboardPlugin`). That decision was never ported into this canonical numbering, so **ADR-016 is unambiguously the shared storefront here**. The legacy branding entry and its release-notes citation retain ADR-016 for historical reasons only and are superseded by this canonical ADR-016.

---

## ADR-017: BbbOrganizationMembership Uses Scalar channelId (DL-017)

**Status:** Active

**Decision:** `BbbOrganizationMembership` uses scalar `channelId` without `ChannelAware`.

**Rationale:** Membership checks are high-frequency, low-data-volume queries. The join table overhead of full `ChannelAware` implementation adds no practical channel-safety benefit since all queries include explicit `organizationId` which already implies the channel via the 1:1 org-to-channel mapping.

**Alternatives Rejected:**

- Full `ChannelAware` implementation (adds join table, redundant with org-scoped filter)

---

## ADR-018: Internal Room Access via Membership Waterfall Gate

**Status:** Active

**Decision:** Internal room access is granted via an organizational membership check as a waterfall gate prior to entitlement check, not as a separate access-control system.

**Rationale:** Preserves INV-003 (one access-control system). Membership short-circuits the waterfall rather than replacing it. Commercial and internal access paths are additive, not competing.

**Alternatives Rejected:**

- Separate `InternalRoomAccess` entity (creates a second access-control system, violates INV-003)
- Adding `isInternal` flag to `BbbRoom` and bypassing all checks (no audit trail)

---

## ADR-019: Multivendor Plugin Rejected (DL-019)

**Status:** Active

**Decision:** The Vendure example `multivendor-plugin` is not installed.

**Rationale:** The plugin implements cross-vendor order splitting for the Amazon/Etsy model. Saa9vi uses the Shopify/Kajabi model — each academy is a completely isolated storefront; cross-academy carts do not exist.

**Alternatives Rejected:**

- Vendure multivendor-plugin (wrong data model)
- Separate marketplace microservice (operational overhead, dual source of truth)

---

## ADR-020: Platform-Level Elasticsearch Index (DL-020)

**Status:** Active

**Decision:** A single platform-level Elasticsearch index spans all channels for marketplace discovery.

**Rationale:** Marketplace discovery requires reading across tenant boundaries. A single platform index is a derived read projection — PG remains authoritative per-channel. INV-001 (Channel = Tenant for writes) is preserved.

**Alternatives Rejected:**

- Per-tenant index only (no cross-tenant discovery)
- PG-only search (performance degrades at 10K+ sessions)

---

## ADR-021: Three-Stream Revenue Model (DL-021)

**Status:** Active

**Decision:** Three-stream revenue model: subscription + (0% commission) + advertising. Marketplace commission is permanently 0% under ADR-051 (Option C). The CommissionLedger writes $0 rows per marketplace order for GMV and attribution history only — no commission is calculated, deducted, or payable.

**Rationale:** Streams are additive and reinforce each other. Subscription provides predictable base revenue (tenant admin pays Saa9vi for platform services). Marketplace commission is permanently 0% — tenant-client collections belong entirely to the tenant. Advertising creates a self-serve high-margin stream (tenant pays Saa9vi for marketplace banner/sponsored placement). Zero commission on direct traffic protects academy relationships.

**Alternatives Rejected:**

- Single-stream SaaS only (leaves growth revenue on table)
- Commission on all traffic (penalises academies for existing students, risks churn)
- Non-zero marketplace commission (violates ADR-051 Option C — Saa9vi does not participate in tenant revenue)

**Open Design Questions:**

- **Stream 2 commission attribution:** `Order.customFields.orderSource = 'marketplace'` is set at checkout for marketplace attribution (analytics only — commission is 0%). **Resolved by the ADR-021 addendum below (Marketplace Attribution Contract).** The storefront passes an opaque, signed `marketplaceRef`; Vendure-side logic verifies and classifies the order. The storefront never stamps `orderSource` directly (INV-008). See RFC-001 Appendix C-2 for the subscription checkout equivalent.

---

## ADR-021 Addendum — Marketplace Attribution Contract

**Status:** Active (Phase 3B design baseline — settles the classification contract before `CommissionLedger` is implemented)

**Context:** This addendum resolves the ADR-021 Open Design Question for Stream 2. It fixes *who* decides an order is marketplace-originated and *how*, before any schema or service is built. The controlling invariants are **INV-008** (business logic in Vendure) and **INV-009** (marketplace is a read projection; authoritative data is in channel-scoped Postgres).

**The locked flow:**

```text
Marketplace search result
        ↓
user clicks academy/session
        ↓
signed marketplace attribution reference (marketplaceRef)
        ↓
Next.js storefront (carries, never interprets)
        ↓
checkout request (shop API)
        ↓
Vendure server verifies + resolves reference
        ↓
orderSource = marketplace   (server-side)
        ↓
Order.customFields.orderSource
        ↓
CommissionLedger (Stream 2)
```

**Non-negotiable invariant:**

```text
CLIENT  marketplaceRef ─────────────┐
                                    ↓
                            Vendure server ── verify + resolve ──► orderSource = marketplace
```

The client carries a signed reference but **cannot** choose `orderSource = 'marketplace'`. Any schema/service path that classifies an order from an unsigned, client-supplied `orderSource` string is rejected (INV-008).

### Decision 1 — What is attributed?
- Attribution is bound to the **specific marketplace result the user clicked** — for the commerce MVP this is a **`BbbScheduledSession`** (its `productVariantId`), and equivalently a `SubscriptionPlan` for RFC-001 C-2.
- The `marketplaceRef` encodes a **`resourceType` + `resourceId`** (e.g. `session:<id>` or `plan:<id>`), so `orderSource='marketplace'` is scoped to the purchased resource's source claim.
- Academy-level attribution is a **derived fallback** (resolve resource → channel → academy), never a separate first-class attribution target. This keeps a single source of truth.

### Decision 2 — Validity
- The reference has an **explicit TTL** (baseline: **30 minutes** from issue). A reference older than the TTL is rejected as expired.
- Expired-reference checkout falls back to `orderSource = 'direct'` (no marketplace commission) rather than failing the order — a stale attribution must never block a legitimate purchase.

### Decision 3 — Navigation persistence
- Attribution **survives marketplace → academy → session/product → checkout**, because the reference is carried in client state and re-attached to the checkout mutation, not tied to a single redirect hop.
- A single "active" reference is retained per navigation session. Navigating deeper within the same marketplace visit does **not** rotate the reference (the original click is the source).
- Only an explicit fresh marketplace click replaces the active reference.

### Decision 4 — Precedence
- Precedence is explicit and deterministic, evaluated **server-side**:
  1. A **valid, unexpired `marketplaceRef`** → `orderSource = 'marketplace'`.
  2. Else a generic signed/`utm_source` referral → `orderSource = 'referral'` (if that mechanism exists).
  3. Else (no token / expired token / direct entry) → `orderSource = 'direct'`.
- The storefront never resolves precedence. It forwards any reference it carries plus a raw `referrerCode`/`utm_source` if present; Vendure applies the single rule above.

### Decision 5 — Scope: Order vs OrderLine
- `orderSource` is stamped at **Order scope** (`Order.customFields.orderSource`). It is the one field used for commission eligibility in the commerce MVP.
- Marketplace attribution is **not** extended to individual `OrderLine`s in this addendum. Per **ADR-019**, Saa9vi has no cross-vendor marketplace cart, so an order's lines all originate from the same channel/academy. Order-level classification is therefore sufficient and avoids per-line attribution complexity.
- **Deferral note:** if a future product allows mixed-source lines, a `OrderLine.customFields.sourceRef` (per-line reference) may be added. That is explicitly out of scope for Phase 3B and must not be pre-built speculatively.

### Decision 6 — Replay prevention
- The reference is **single-use per (resource, customer, reference)** for commission purposes. Once a valid `marketplaceRef` has been consumed by a successful marketplace order, **reuse of the same reference for a second order classifies it as `orderSource = 'direct'`** (no commission), recorded as a duplicate/replay event rather than silently granting a second attribution.
- The replay guard is keyed on the reference **nonce/id**, not on the customer, so a node re-sending the same checkout mutation in a retried request does not create a second marketplace order.
- **Interplay with retries:** a retried checkout that carries the same reference and resolves to the *same* order is idempotent (safe); a retried checkout that resolves to a *new* order with an already-consumed reference is reclassified to `direct`. This matches the project's webhook-idempotency discipline (provider-webhook-event inbox idempotency, BBB proposal-variant idempotency).

### Decision 7 — Verification without exposing the signing secret
- `marketplaceRef` is an **HMAC-signed token** issued by a Vendure-owned signing service. The signing secret (e.g. a `MARKETPLACE_REF_SIGNING_SECRET` env var) is known **only to Vendure** — never to the Next.js storefront, browser, or any external party.
- The storefront merely **carries** the opaque token as an HTTP/query payload; it cannot mint or modify it (it does not hold the secret), so it cannot forge `orderSource = 'marketplace'`.
- Vendure verifies the token server-side (HMAC + TTL + nonce) before resolving `resourceType:resourceId` and stamping the order.
- **Alternatives rejected:** exposing the secret to Next.js (lets the storefront forge classifications); trusting a plaintext `orderSource` / `referrerCode` value from the browser (INV-008 violation — client controls business classification).

### Decision 8 — Multi-line orders
- An order that contains a marketplace-derived session line plus other lines is still **classified at order level**: if the verified `marketplaceRef` points at the session that is actually on the order, the order is `orderSource = 'marketplace'`.
- Commission applies to the **entire order** gross in the commerce MVP (no per-line split), because under ADR-019 all lines share a single channel/academy.
- **Edge:** if the referenced resource is *not* present on the final order (e.g. user clicked session A, added session B, purchased session B only), the reference is **ignored — `orderSource = 'direct'`**. The reference only attributes commerce tied to the actual clicked resource; it is never a blanket marketplace tag for an unrelated cart.

## Schema & API consequences
- `Order.customFields` must add **`orderSource`** (`'marketplace' | 'referral' | 'direct'`, default `'direct'`, non-null). Stamped server-side only.
- A Vendure-owned signer service issues/validates `marketplaceRef`; the Next.js storefront reads the token from the marketplace API response and forwards it to checkout. No new storefront business logic.
- `CommissionLedger` (Task 16, DL-030) consumes only orders where the *server-verified* `orderSource = 'marketplace'`. It must never read a client-passed `orderSource` value.

## Rejection criteria (any one fails this addendum)
- A client can cause `orderSource = 'marketplace'` by supplying an arbitrary unsigned string.
- Vendure trusts the browser's `orderSource` or `referrerCode` for commission classification without server-side verification.
- The HMAC signing secret is shared with the storefront/browser.
- Referencing a resource absent from the final order still produces a marketplace commission.
- `CommissionLedger` is written before this contract is implemented and enforced.

---
## ADR-022: Sponsored Listings Use Elasticsearch Function-Score Bid-Boost (DL-022)

**Status:** Active

**Decision:** Sponsored listings use Elasticsearch function-score bid-boost, not position injection.

**Rationale:** Bid-boost multiplier (`weight: 3.0` on `isSponsored: true`) integrates cleanly with existing `bayesianRating` function score. Organic ranking below sponsored results. Organic ordering is never manipulated.

**Alternatives Rejected:**

- Position injection (couples ranking and ad logic, fragile)
- Separate sponsored endpoint (bad UX, no interleaving)

> **ADR-023 and ADR-024 are intentionally unassigned.** The canonical sequence runs **ADR-022 → ADR-025**; no ADR-023 or ADR-024 exists in the canonical archive or the legacy file, and neither is referenced anywhere. When adding a new decision, use the next free number after the highest claimed ADR (**ADR-037 is already claimed** — see `docs/architecture/adr-037-juspay-provider-contract.md`); do not claim ADR-023/024.

---

## ADR-025: Proactive Capacity Intelligence Over Reactive Throttling (DL-025)

**Status:** Active

**Decision:** The platform implements 48-hour load forecasting with operator notification rather than capacity-based meeting blocking.

**Rationale:** The education context makes reactive throttling uniquely harmful. A live class with enrolled students cannot be cancelled at provisioning time. A 48-hour forecast with 15-minute alert cadence gives operators enough warning to add infrastructure before any student is affected.

**Alternatives Rejected:**

- Hard capacity ceiling blocking meetings (rejected — INV-012)
- Per-join capacity checks (too late — meeting already provisioned)
- Cloud auto-scaling (deferred to Phase 4 — current BBB servers are self-hosted)

---

## ADR-026: SubscriptionEntitlement as Pure Computed State (DL-026)

**Status:** Active

**Decision:** `SubscriptionEntitlement` is pure computed state from `SubscriptionEnrollment.status`, not a persisted entity.

**Rationale:** Access is computed at runtime. The transition `IN_GRACE → SUSPENDED` is driven by an async BullMQ cron job — a student technically past grace expiry retains access until the job processes. In a live education billing context, granting a few extra minutes during a queue delay is an acceptable business tolerance.

**Alternatives Rejected:**

- Persisting `SubscriptionEntitlement` explicitly (creates fragile sync between billing state and access state, introduces drift risk on job failure)

---

## ADR-027: Session Products Assigned to Tenant Channel Only (DL-027)

**Status:** Active

**Decision:** Session products are assigned to the tenant channel only — never to the default channel.

**Rationale:** Vendure assigns new products to both the default channel and the current channel by default. Allowing session products on the default channel would create an accidental cross-tenant product listing visible to all storefronts. The marketplace ES index is the correct and only cross-tenant discovery surface.

**Alternatives Rejected:**

- Allow default channel assignment (creates uncontrolled cross-tenant product leakage)
- Per-tenant index only for discovery (acceptable for Phase 1.5; not scalable for Phase 3 marketplace)

---

## ADR-028: TenantRegistrationLog Append-Only Pattern (DL-028)

**Status:** Active

**Decision:** `TenantRegistrationLog` uses append-only pattern — PENDING → COMPLETED/FAILED transition only, rows never updated after final status.

**Rationale:** Registration is a critical platform operation. Append-only logging provides an immutable audit trail for every tenant creation attempt, enabling retrospective analysis of registration failures and abuse patterns.

**Alternatives Rejected:**

- Mutable `TenantRegistrationLog` (loses audit trail on failure)
- No log at all (no observability into registration failures)

---

## ADR-029: TenantProfileService.create() Resolves Channel to token String (DL-029)

**Status:** Active

**Decision:** `TenantProfileService.create()` resolves `Channel` entity to `channel.token` string before passing to `RequestContextService.create()`.

**Rationale:** `RequestContextService.create()` expects a `channelToken: string` parameter. Passing a raw `Channel` entity object causes `TypeError: channelOrToken.startsWith is not a function`.

**Alternatives Rejected:**

- Passing `Channel` entity directly (crashes with TypeError)
- Refactoring `RequestContextService.create()` to accept both types (adds complexity to a Vendure core method)

---

## ADR-030: CommissionLedger $0-Row Pattern (DL-030)

**Status:** Active

**Decision:** `CommissionLedger` always writes a row per marketplace order, even at 0% rate ($0 rows). The env var is named `MARKETPLACE_COMMISSION_PERCENT` (not `PLATFORM_FEE_PERCENT`). Commission is permanently 0% under ADR-051 (Option C) — any non-zero value aborts boot.

**Rationale:** Three-stream revenue model has three separate control mechanisms. Stream 2 (marketplace commission) records marketplace attribution and GMV history at 0% commission. Writing $0 rows preserves complete `orderSource = 'marketplace'` GMV and attribution history for analytics. No commission is ever calculated, deducted, or payable. The env var name must be unambiguous about which stream it controls, and must reject any non-zero value at startup.

**Alternatives Rejected:**

- `PLATFORM_FEE_PERCENT` (ambiguous — reads like it controls all three streams)
- Not writing $0 rows (loses GMV history)
- Applying $0-row pattern to Stream 1 or 3 (incorrect — absence of rows in those streams correctly means no usage/no ad spend)
- Configurable non-zero commission (violates ADR-051 Option C)

---

## ADR-031: Platform-Owned BBB Capacity Policy

**Status:** Active (implemented in Phase 2; extended 2026-09-25 with a plan-derived concurrent-rooms ceiling — see the amendment below)

**Decision:** BBB infrastructure capacity limits are controlled by Portal Admin through a platform-level `BbbPlatformCapacityPolicy`. Tenant administrators can manage courses and commercial enrollment but cannot increase BBB resource limits beyond what the policy allows.

**Rationale:** BBB servers are Saa9vi-owned infrastructure. Allowing tenant-controlled capacity creates unpredictable resource consumption that impacts other tenants and infrastructure costs. Three distinct capacity layers must be separated:

1. **Platform infrastructure capacity** — controlled by Portal Admin via `BbbPlatformCapacityPolicy`
2. **Academy commercial capacity** — tenant controls `ProductVariant.stockLevel` (how many can buy)
3. **Individual class/room capacity** — governed by platform policy, tenant can set within limits

**Capacity Model:**

```
ProductVariant.stockLevel
  → "How many customers can buy?" (tenant-controlled)

BbbScheduledSession.maxAttendees
  → "How many students can attend this session?" (tenant-controlled, capped by policy)

BbbRoom.maxParticipants
  → "What is the BBB infrastructure limit?" (governed by platform policy)

BbbPlatformCapacityPolicy
  → "What is the platform-wide default and maximum?" (Portal Admin controlled)
```

**Plan-Based Capacity (Recommended):** Capacity limits are tied to subscription plans:

| Plan | Default Room Capacity | Max Room Capacity | Max Concurrent Participants | Max Concurrent Rooms |
|---|---|---|---|---|
| Starter | 50 | 100 | 500 | *not frozen — Admin-set* |
| Growth | 200 | 500 | 2000 | *not frozen — Admin-set* |
| Enterprise | 500 | 1000 | 5000 | *not frozen — Admin-set* |

> The `maxConcurrentMeetings` column carries **no tier numbers**: only **Free Basic = 1** is frozen (plan §3.6, 2026-09-22 sign-off). Paid tiers stay Admin-set until commercial concurrency limits are explicitly frozen — see the 2026-09-25 amendment.

> **Correction (2026-09-25, second review pass).** The room-capacity figures in the table above are **non-binding recommendations**, not frozen decisions and **not** the values that ship. The implemented reference defaults are `PLAN_TIER_DEFAULTS` — starter **25 / 100 / 250**, growth **100 / 300 / 1000**, enterprise **250 / 1000 / 5000** (`defaultRoomCapacity / maxRoomCapacity / maxConcurrentParticipants`) — matching the entity column defaults **25 / 100 / 250** (`bbb-platform-capacity-policy.entity.ts`) and the Tier-4 `PLATFORM_CAPACITY_FALLBACK`. No seed creates paid-tier rows, and `PLAN_TIER_DEFAULTS` is **exported with no runtime consumer** (`grep -rn PLAN_TIER_DEFAULTS src/` → definition only, 2026-09-25), so it is Portal-Admin reference data only. This is a **documented exception** to "update code to match the ADR" (`.clinerules` §10): adopting `50/200/500` as shipped defaults would encode paid-tier numbers this ADR calls *not frozen* and would need a migration to change fresh-row defaults — while plan §3.6 explicitly labels in-code capacity numbers as seed/fallback values.

**Entity Design:**

```typescript
@Entity('bbb_platform_capacity_policy')
export class BbbPlatformCapacityPolicy extends VendureEntity {
  @Column({ default: 25 })
  defaultRoomCapacity: number;       // applied when tenant creates a room

  @Column({ default: 100 })
  maxRoomCapacity: number;           // tenant cannot exceed this

  @Column({ default: 250 })
  maxConcurrentParticipants: number; // across all rooms for this tenant

  @Column({ default: 5 })
  maxConcurrentMeetings: number;     // simultaneous live rooms for this tenant
                                     // (added 2026-09-25 — see amendment)

  @Column({ nullable: true })
  subscriptionPlanId: string | null; // FK to SubscriptionPlan (Phase 2)
}
```

**Consequences:**

- `BbbOrganization.maxParticipantsPerMeeting` becomes a denormalized cache of the policy limit
- `BbbRoom.maxParticipants` is set from policy default on room creation, tenant can increase up to `maxRoomCapacity`
- `BbbScheduledSession.maxAttendees` is a separate commercial field — tenant controls it for selling, but actual BBB room capacity is the runtime ceiling
- Portal Admin dashboard needs a capacity policy management UI

**Alternatives Rejected:**

- Tenant-controlled BBB capacity (resource abuse risk, unpredictable infrastructure costs)
- Fixed hardcoded capacity in code (not adaptable to different plan tiers)
- BBB server as only capacity authority (too late — impacts user experience at join time)

### Amendment — 2026-09-25: plan-derived concurrent-rooms ceiling

**Problem.** `BbbOrganization.concurrentMeetingLimit` was form-supplied with a hardcoded default of `5`, so no tier could express its own simultaneous-live-room ceiling — the free tier's frozen **"1 concurrent live room"** had no mechanism behind it (plan finding **F-3**, `saa9vi-comprehensive-integration-and-commercial-plan.md:52`). `BbbPlatformCapacityPolicy` could not model concurrent meetings and `syncOrganizationCache()` synced only `maxParticipantsPerMeeting`.

**Decision 1 — it belongs in the policy, not the plan.** `maxConcurrentMeetings` is added to `BbbPlatformCapacityPolicy`. `SubscriptionPlan` continues to store **no** capacity limits, consistent with its own contract and with ADR-031's rule that capacity is Portal-Admin-governed. This also gives the value the existing 4-tier cascade for free.

**Decision 2 — "ceiling" and "allowance" stay separate concepts.** A concurrent-rooms ceiling is a *packaging* limit, like `defaultRoomCapacity`; a daily-minutes figure is a *consumption allowance* and lives in `BbbCapacityGrant` (plan §3.3). Concurrency therefore belongs here; daily minutes do not.

**Decision 3 — the org field remains the single enforcement surface.** `BbbOrganization.concurrentMeetingLimit` is **not** replaced by a live policy lookup. It stays a write-through denormalized cache — exactly as `maxParticipantsPerMeeting` already is — synced from the policy:

```text
BbbPlatformCapacityPolicy.maxConcurrentMeetings
        │  resolve Tier 1 (channel override) / Tier 2 (plan-matched) only
        ▼
BbbOrganization.concurrentMeetingLimit   (cache)
        ▼
assertCanCreateMeeting() / reserveProvisioningCapacity()   (unchanged)
```

**Decision 4 — the sync is tier-aware.** The limit is applied **only** when the resolution source is `channel-override` or `plan`. A Tier 3 (platform-default) or Tier 4 (hardcoded fallback) resolution must **never** overwrite a paid tenant's Admin-set value: `getEffectivePolicy()` always returns *something*, so a blind sync would silently reset every paid tenant without a plan-specific policy row. This is enforced by a named `isPlanDerived(policy)` guard rather than an inline source comparison.

**Decision 5 — convergence, not listener ordering.** `BbbTenantProvisioningListener` and `FreePlanProvisioningListener` both subscribe to `TenantRegisteredEvent`, and `BigBlueButtonPlugin` is registered **before** `SubscriptionPlugin` (`vendure-config.ts:234`, `:285`). The org-creation sync can therefore legitimately resolve before the Free Basic subscription row exists, miss Tier 2, and cache the wrong value. Ordering is not treated as a contract: the org-creation sync is complemented by a `SubscriptionPlanChangedEvent` (published on activation, plan change, and renewal) consumed by a BBB-side listener, plus a startup reconciliation pass. Whichever order the two `TenantRegisteredEvent` handlers run in, the org converges to the plan-derived value.

**Consequences:**

- `BbbOrganization.concurrentMeetingLimit` becomes a denormalized cache of the effective policy ceiling, synced on org creation and on any subscription-plan event, with a startup reconciliation pass healing missed events (INV-015).
- Free Basic resolves to **1** via its plan-matched policy row (`channelId NULL`, `subscriptionPlanId` = the Free Basic plan) — the row is a Portal-Admin configuration step through the existing `upsertPlatformCapacityPolicy` mutation, not a seed.
- Paid tenants with no plan-matched policy row keep their Admin-set value indefinitely. Freezing paid-tier concurrency numbers remains an open commercial decision; none are invented here.
- The "allowance exhausted" UX at the *provisioning* boundary (`reserveProvisioningCapacity` returns `false`, leaving the meeting silently `PENDING`) is a **separate** product/UX question (plan §3.3 item 2) and is explicitly out of scope for this amendment.

---

## ADR-032: Channel-Ownership Guard for BBB Resources

**Status:** Active

**Decision:** All BBB service-layer reads and mutations that resolve a tenant-scoped resource (organization, room, meeting, scheduled session, entitlement, member, membership, capacity grant, enrollment, product access, trial registration) must pass through `BbbChannelAccessService` before returning or mutating. The guard asserts the resource's owning organization belongs to the active `ctx.channelId`. SuperAdmin bypasses all checks.

**Rationale:** The BBB services previously resolved resources by ID without verifying channel ownership, so a tenant admin could read or mutate another tenant's BBB resources if they knew the ID. Centralizing the check in a single injectable service (rather than scattering `if (org.channelId !== ctx.channelId)` across every method) keeps the invariant enforceable and testable.

**Consequences:**

- `BbbChannelAccessService` is registered in the BBB plugin providers and injected into `BbbOrganizationService`, `BbbRoomService`, `BbbMeetingService`, `BbbScheduledSessionService`, and `BbbEntitlementService`
- `findAll` methods filter by `ctx.channelId`; `findById`/`update`/`delete`/`create` assert ownership
- Worker/webhook callbacks (e.g. `onMeetingActive`) bypass the guard — they run under internal context, not tenant-admin context
- See INV-001 and the Phase A isolation e2e suite

**Alternatives Rejected:**

- Relying on Vendure's `ListQueryBuilder` channel filtering alone (does not cover scalar-`channelId` entities like `BbbEntitlement`, and does not guard by-ID mutations)
- Scattering inline channel checks per method (duplication, drift risk)

---

## ADR-033: Granular BBB Permissions

**Status:** Active

**Decision:** The single coarse-grained `BBBAdmin` permission is supplemented by seven granular permissions: `BBBPlatformInfrastructure`, `BBBManageOrganizations`, `BBBManageRooms`, `BBBManageSessions`, `BBBManageMeetings`, `BBBManageEntitlements`, `BBBManageMembers`. Every BBB admin resolver method and dashboard route is decorated with both `BBBAdmin` and the matching granular permission, so `BBBAdmin` remains fully backward compatible while finer-grained roles are possible.

**Rationale:** A single `BBBAdmin` permission forces every tenant admin to have full BBB access or none. Granular permissions let the platform grant scoped access (e.g. a tenant admin who manages rooms but not platform servers) and align with the Phase C expansion of `TENANT_ADMIN_ROLE_PERMISSIONS`.

**Consequences:**

- `BBB_GRANULAR_PERMISSIONS` registered in `config.authOptions.customPermissions`
- Resolver `@Allow` decorators include both `BbbAdminPermission.Permission` and the granular permission
- Dashboard `requiresPermission` arrays include both `BBBAdmin` and the granular permission
- `TENANT_ADMIN_ROLE_PERMISSIONS` grants the granular permissions (not `BBBAdmin`) to new tenant admins
- **`BBBPlatformInfrastructure` is intentionally NOT granted to tenant admins** — it is Portal/SuperAdmin-only. Tenant admins receive the six operational granular permissions (`BBBManageOrganizations`, `BBBManageRooms`, `BBBManageSessions`, `BBBManageMeetings`, `BBBManageEntitlements`, `BBBManageMembers`) but NOT `BBBPlatformInfrastructure` (server/capacity management). This boundary is enforced by the tenant role reconciliation tool (`npm run tenant:roles:repair -- --remove-unexpected`), which reports and can remove `BBBPlatformInfrastructure` from any tenant role that has it (BUG-029).
- See INV-001 and Phase B

**Alternatives Rejected:**

- Replacing `BBBAdmin` entirely (breaks existing roles that hold `BBBAdmin`)
- Keeping only `BBBAdmin` (no scoped access possible)

---

## ADR-034: Channel-Scoped Administrator Visibility

**Status:** Active

**Decision:** The TenantPlugin overrides the built-in `administrators` Admin API query so that a tenant administrator only sees administrators whose `Role.channels[]` includes the active channel. SuperAdmin bypasses the filter and sees all administrators.

**Rationale:** Vendure's built-in `administrators` query is not channel-aware — it returns all administrators regardless of the active channel. If a tenant role is ever granted `ReadAdministrator`, the built-in query would expose global/SuperAdmin accounts to tenant admins. Overriding the query closes this latent leak.

**Consequences:**

- `TenantAdminResolver.administrators` filters by `role.channels` join on `ctx.channelId`
- SuperAdmin path returns all administrators
- Enforced by INV-016 and the `administratorVisibility` invariant checker
- Regression tests cover tenant A, tenant B, and SuperAdmin visibility

**Alternatives Rejected:**

- Relying on the built-in query (leaks global admins if `ReadAdministrator` is granted)
- Removing `ReadAdministrator` from tenant roles entirely (over-restrictive; the override is the correct fix)

---

## ADR-035: Channel-Scoped Role Visibility

**Status:** Active

**Decision:** The TenantPlugin overrides the built-in `roles` Admin API query so that a SuperAdmin sees all roles regardless of the active channel, while a tenant administrator only sees roles whose `channels[]` includes the active channel.

**Rationale:** Vendure's built-in `roles` query is implicitly channel-scoped — it only returns roles whose `channels[]` includes the active channel. Tenant-created roles are deliberately scoped to only their tenant channel (see `TenantRegistrationService.registerTenant()`), so they are invisible to a SuperAdmin operating on the Default channel. This breaks role-name resolution in the dashboard (a role shows as a bare numeric id). Overriding the query closes this gap.

**Consequences:**

- `TenantAdminResolver.roles` returns all roles for SuperAdmin, channel-scoped for tenant admins
- `TenantAdminResolver.role(id)` singular query also overridden (BUG-026) — same channel-scoping gap existed on the singular endpoint, causing "not found" on the role detail page
- `TenantAdminResolver.administrator(id)` singular query also overridden (BUG-026) — same gap on the administrator detail page
- Mirrors the `administrators` override (ADR-034 / INV-016)
- Filed as BUG-025 and BUG-026 with e2e coverage

**Standing Checklist:** When overriding a built-in list query for cross-channel SuperAdmin visibility, check for and override the singular `id`-based counterpart in the same change. Vendure ships both a list and a by-id query for most Admin API entities, and both are independently channel-scoped. Missing the singular sibling was the root cause of BUG-026 (the `role(id)` gap left after BUG-025's `roles` fix) and would have been the root cause of a similar `administrator(id)` gap if INV-016 hadn't been caught here too.

**Alternatives Rejected:**

- Relying on the built-in query (tenant roles invisible to SuperAdmin on Default channel)
- Assigning tenant roles to the Default channel (violates channel isolation)

---

## ADR-036: CMS Channel Ownership Model

**Status:** Active

**Context:** Saa9vi uses Vendure Channels as tenant boundaries (INV-001). However, not all content follows identical channel-visibility rules. Generic Vendure channel-assignment helpers (e.g. `assignToCurrentChannel`) are designed for shared multi-channel commerce — they assign an entity to the default channel **and** the current channel. Using them blindly for CMS entities causes tenant-created CMS content to leak onto `__default_channel__`, making it visible to other tenants (BUG-031).

**Decision:** Channel ownership depends on the domain entity; not all entities follow the same channel-sharing model.

```
Saa9vi Platform Channel (__default_channel__)
    ├── Platform CMS (SuperAdmin-created): About, Pricing, Help, announcements, featured content
    └── Marketplace shared catalogue (intentionally channel-spanning, discovery via search index)

Tenant Channel (test-academy-f9hmus)
    ├── Academy CMS (Tenant-created): academy pages, instructor pages, local banners, course landing pages
    ├── Tenant Commerce: products, courses, orders, customers, BBB sessions, entitlements
```

1. **`__default_channel__` represents Saa9vi platform scope.**
2. **Platform CMS resources** — created by SuperAdmin, assigned to the default channel only.
3. **Tenant CMS resources** — created by Tenant Admin, assigned to the tenant channel only. They must **never** automatically attach to `__default_channel__`.
4. **Marketplace catalogue resources** — may intentionally span channels; the search/discovery index controls cross-channel visibility.
5. **Channel assignment must be explicit per domain.** Generic channel-assignment helpers must not be used where ownership semantics differ.

**Consequences:**

- CMS `create` methods (`PageService`, `BannerService`, `ArticleService`) must resolve channel assignment by the creator's role:
  - SuperAdmin → default channel
  - Tenant Admin → tenant channel only
- Implemented via a `CmsChannelAssignmentPolicy` / `assignCmsChannels(ctx, entity)` helper (not blind `assignToCurrentChannel`).
- E2E coverage: tenant CMS isolation (tenant A content not visible to tenant B) and platform CMS visibility.
- Filed as BUG-031.
- Aligns with ADR-027 (session products are tenant-channel-only), INV-001 (Channel = Tenant for tenant-owned resources), and the marketplace exception for intentionally shared catalogue.

**Alternatives Rejected:**

- Using `assignToCurrentChannel` globally for CMS (leaks tenant content to default channel — the BUG-031 root cause).
- Removing default-channel content entirely (would break platform CMS).

> **ⓘ Platform-CMS vs. Academy-CMS split:** The channel ownership model creates a natural seam between Platform CMS (SuperAdmin-scoped, default channel) and Academy CMS (Tenant-scoped, tenant channel). This seam opens the door to swapping in an external CMS (e.g., WordPress, Strapi, Contentful) for **SuperAdmin-scoped content only** — the default channel's content is platform-controlled and doesn't need multi-tenant isolation. The door remains **closed for tenant-scoped content** because Academy CMS entities are tightly coupled to Vendure's channel-scoped permission model, and introducing an external CMS there would break the channel-isolation invariants (INV-001, INV-003) that tenant content depends on.

## ADR-042: Marketplace Listing Is a Subscription Entitlement

**Status:** Accepted (2026-09-21)  
**Full record:** `docs/architecture/adr-042-marketplace-listing-is-subscription-entitlement.md`

**Core decision:** Marketplace listing eligibility is determined by `SubscriptionPlan.marketplaceListingEnabled AND commercialEligibilityWindow(subscription)`. Hostname configuration, Razorpay `providerStatus`, and provider subscription existence are not eligibility signals.

**Key additions:**
- `SubscriptionPlan.marketplaceListingEnabled` (boolean, default false) — new plan-tier capability flag
- `OrganizationSubscription.marketplaceGraceUntil` (nullable timestamp) — set on `past_due` transition, cleared on recovery/cancellation; evaluated by Saa9vi server clock only
- `MarketplaceIndexerService.indexSession()` gains a `channelMarketplaceEligible()` check
- INV-024 added to `invariants.md`

**Migrations required:**
1. `add-marketplace-listing-enabled-to-plan`
2. `add-marketplace-grace-until-to-subscription`

---

## ADR-043: Tenant Storefront Theming Is Tenant Data, Not Code

**Status:** Accepted (2026-09-21)  
**Full record:** `docs/architecture/adr-043-tenant-storefront-theming-is-tenant-data.md`

**Core decision:** Tenant theme configuration is stored as structured, versioned data (`TenantTheme` entity) and rendered by the shared storefront. No tenant-supplied JavaScript is accepted. Tenant theme never affects the admin portal, marketplace, or other tenants.

**Three capability levels:**
- L1: Controlled theme (colours, logo, font) — gated by existing `whitelabelEnabled`
- L2: Layout presets — gated by `whitelabelEnabled` + future flag
- L3: Constrained custom CSS — gated by new `customCssEnabled` plan flag (separate from `whitelabelEnabled`)

**Key additions:**
- `TenantTheme` entity — versioned, channel-scoped, with rollback support; published versions immutable; one active per channel enforced by PostgreSQL partial unique index
- `TenantCommercialEligibilityService` — sole evaluator of the L1 entitlement
- L1 entitlement window: subscription exists + `whitelabelEnabled = true` + status ∈ {`trialing`, `active`, `past_due`}; `resetTenantTheme` ungated
- `SubscriptionPlan.customCssEnabled` (boolean, default false) — **future, L3**; not yet in the schema
- Security boundary: CSS scoping + CSP + prohibited-construct rejection (sanitization alone insufficient)
- Marketplace always uses Saa9vi platform theme regardless of tenant
- INV-025 added to `invariants.md` (channel isolation + immutability + commercial gating)

**Implementation status (2026-09-21):** L1 backend complete (entity, both migrations, Admin/Shop API, entitlement gating, 73 e2e tests). L2/L3 and storefront consumption (`edu-frontend`) pending.

**Migrations required:**
1. `add-tenant-theme` ✅
2. `tenant-theme-one-active-per-channel` ✅
3. `add-custom-css-enabled-to-plan` (future, L3)

---

## ADR-044: Local Plan-Change and Cancellation Capability

**Status:** Accepted (2026-09-22)  
**Full record:** `docs/architecture/adr-044-local-plan-change-and-cancellation.md`

> *Reconciliation note (2026-09-25):* ADR-044 shipped with its full record but no entry in this
> archive. The condensed entry is added here so the archive and the ADR files do not drift.

**Core decision:** Local, transactional, FSM-aware plan change and cancellation, built on the
provider primitives that already existed (`cancelSubscription` / `pauseSubscription` /
`resumeSubscription`) rather than on new provider integration.

**Key decisions:**
- **Supersede-in-place** is the canonical plan-change model: one active subscription per channel
  is an invariant, so changing plan rewrites the existing row's `planId`/price in a single
  transaction (cancel-then-recreate would strand the provider binding and break the partial
  unique index mid-flight).
- Two new SuperAdmin Admin mutations: `changeOrganizationSubscriptionPlan(channelId, planId)`
  and `cancelOrganizationSubscription(channelId, atPeriodEnd)`.
- Immediate cancellation (atPeriodEnd: false) cancels locally *and* calls the provider; the local
  FSM transition never waits on a webhook. `cancelAtPeriodEnd: true` sets the flag **and** calls
  the provider (`cancelAtCycleEnd`) — the provider call is mandatory, because Razorpay owns
  recurring execution. `SubscriptionRenewalService.executeRenewal()` gained an explicit
  `cancelAtPeriodEnd` branch so the sweep can never bill an already-cancelled row.
- Provider-free rows (`plan.providerPlanId IS NULL`) never call provider primitives; for them
  `atPeriodEnd` is not representable, so both variants cancel locally and immediately.
- `changeOrganizationSubscriptionPlan` rejects a `cancelled` current subscription and a
  `trialing` → downgrade when the price increases; a same-plan change short-circuits before any
  provider call.

**Key additions:** no schema change (`cancelAtPeriodEnd` / `cancelledAt` already existed).

**Consequences:** unblocks Free Basic auto-provisioning (a free row is always supersedable);
amends ADR-039's "only provider webhooks drive → active" FSM text with documented local
exceptions; `SubscriptionProviderBinding` (not `providerPlanId`) identifies a *live* provider
subscription, while `providerPlanId IS NULL` remains the definitive *provider-free* test.

---

## ADR-045: Daily Live Allowance Is a Server-Day Grant with One Writer

**Status:** Accepted (2026-09-25)  
**Full record:** `docs/architecture/adr-045-daily-live-allowance.md`

**Core decision:** The free tier's live allowance (§3.6: **60 minutes per server day**) is
materialised as an ordinary `BbbCapacityGrant` by a single writer,
`BbbDailyAllowanceService`. It resolves the plan's three open decisions **D-6/D-7/D-8** and
changes **no schema**.

**Key decisions:**
- **One writer, plural triggers** — the hourly `bbb-daily-allowance` task and the
  `SubscriptionPlanChangedEvent` consumer both call the service and never write grants
  themselves, so the frozen `(organization, validFrom = startOfDay, sourceType)` key is never
  written twice.
- **Discriminator `providerPlanId IS NULL`** — no new plan flag; daily and period allowances are
  **disjoint by plan**, so the scheduled daily writer and the renewal writer can never race.
- **Day window** — `validFrom` = server-clock midnight, `validUntil` = last millisecond of that
  day (strictly disjoint windows, both bounds inclusive).
- **Idempotency** — existence check under a per-key PostgreSQL advisory lock; a partial unique
  index is the recorded (deferred) stronger form.
- **D-7** — hourly, Saa9vi server clock, no backfill; the idempotent write *is* the catch-up.
- **D-8** — provider-free plans are daily-only; period grants stay renewal-owned. Provider-backed
  plans never get a daily grant.
- **D-6** — no pre-enqueue gate: an exhausted allowance lands the meeting in terminal `Failed` at
  provisioning with `MeetingFailedEvent` published.

**Key additions:** `services/daily-allowance.policy.ts` (pure), `services/bbb-daily-allowance.service.ts`,
`jobs/bbb-daily-allowance.task.ts`, `listeners/bbb-subscription.listener.ts` (second trigger),
`__tests__/daily-allowance.policy.spec.ts` (14/14), `e2e/daily-allowance.e2e-spec.ts` (7/7,
`DAILY_ALLOWANCE_E2E=true`). INV-026 added to `invariants.md`.

**Migrations required:** none — deliberate (frozen Slice-5 schema).

---

## ADR-046: Tenant Self-Serve Plan Change and Cancellation (Shop API)

**Status:** Accepted (2026-09-26)  
**Full record:** `docs/architecture/adr-046-tenant-self-serve-plan-change.md`

**Core decision:** Expose tenant-scoped plan change and cancellation as Shop API mutations
(`requestMySubscriptionPlanChange`, `cancelMySubscription`) returning a dedicated
`MySubscriptionChangeResult` containing the tenant's `MySubscription` projection and an
ephemeral `authorizationUrl` (for provider-wired upgrades needing e-mandate/UPI Autopay).

**Key decisions:**
- **Dedicated result type (`MySubscriptionChangeResult`)** — preserves the slice 8 provider-internals
  boundary on `MySubscription` (`providerShortUrl`, `billingCustomerId`, `providerPlanId` remain
  strictly unexposed on read). The redirect URL is ephemeral on the mutation result only.
- **Shop resolver as thin wrapper** — resolves channel strictly from `ctx.channelId` (no caller-supplied
  channelId argument), guards with tenant business-account ownership, and delegates directly to
  `SubscriptionService.changeOrganizationSubscriptionPlan` and `cancelOrganizationSubscription`
  (ADR-044 state machine and transactions reused without duplication).
- **Per-channel rate limiting via atomic cooldown** — 5-minute per-channel cooldown using an expiring key
  in Redis (`SET NX EX 300`, fails closed) prevents duplicate provider subscription minting or abuse
  without holding DB connections open across external provider HTTP calls.
- **Audit logging and actor provenance** — distinguishes tenant actions (`actor: 'tenant-self-serve'`)
  from platform SuperAdmin interventions (`actor: 'platform-superadmin'`).


**Implementation note:** `SubscriptionService` exposes the invocation-scoped provider authorization URL through a typed operation result. The Shop resolver never reads persisted `subscription.providerShortUrl` to populate `authorizationUrl`.
**Migrations required:** none.

---

## ADR-047: Attendee-Hour (Metered) Billing Is a Second Append-Only Billing Fact

**Status:** Accepted (2026-09-30)  
**Full record:** `docs/architecture/adr-047-bbb-attendee-hour-billing.md`

**Core decision:** BBB billing gains a second, mutually exclusive mode. `BbbOrganization.billingMode`
(`'grant' | 'metered'`, DDL default `'grant'`) selects between the shipped pre-purchased-grant model
and a **postpaid, metered** model charged as `rate × billable learner-hours`, where
`billable learners = max(0, participantCount − moderatorCount)` sampled once per minute.
The grant system is dormant — not removed — for `metered` orgs.

**Key decisions:**
- **New fact table, not a widened one** — `BbbMeteredUsage`, one row per completed metered meeting,
  `UNIQUE(meetingId)`, `INSERT … ON CONFLICT DO NOTHING RETURNING` (INV-002). `BbbUsageLedger.grant`
  stays non-nullable: making it nullable would defeat `ON CONFLICT` through Postgres NULL-distinctness.
- **No money column** — exact `learnerMinutes` + snapshotted `ratePaisePerHour` are stored; money is
  rounded **once per month** by one pure helper (`metered-billing.policy.ts#computeMonthChargePaise`)
  shared by summaries and the spend-limit guard, so the rounding rule cannot drift.
- **A zero-charge row is still written** (no learners / under fair-billing threshold) — provable
  billing and a terminating recovery scan, deliberately unlike the grant path's re-scanned gap.
- **Sampling, not webhooks** — a per-minute task samples `getMeetingInfo` into prunable
  `BbbMeetingSample` (`UNIQUE(meetingId, bucketMinute)`), bounded concurrency, per-meeting error
  isolation, sample-gap logging (under-billing is customer-favourable and made *visible*).
- **Provisioning gate skipped for metered orgs** — no grant selection, `grantId = null`
  (`MeetingProvisionedEvent.grantId` widens to `string | null`); capacity reservation and server
  selection unchanged; failure still lands terminal `FAILED` + `MeetingFailedEvent`.
- **Postpaid guards are platform-only** — `billingMode`, `ratePaisePerLearnerHour`,
  `monthlySpendLimitPaise` and `suspended` are settable only through the new
  `BBBPlatformInfrastructure`-gated `setBbbOrganizationBilling`, never through
  `UpdateBbbOrganizationInput` (BUG-047 — a tenant must not be able to clear its own suspension).
- **Tenant billing reads take no organization argument** — org always derived from `ctx.channelId`
  (extends D3/INV-001 to all tenant-tier reads; BUG-046 fixes the one existing violation).
- **`periodMonth char(7)` snapshotted at write time** — no timezone math in queries.
- **`BbbScheduledSession.roomId` nullable** — sessions name their room; existing rows stay NULL.

**Key additions:** `services/metered-billing.policy.ts` (pure), `services/bbb-metering.service.ts`,
`jobs/bbb-metering.task.ts`, entities `BbbMeetingSample` / `BbbMeteredUsage`,
`MeteredUsageRecordedEvent`, `bbbBillingSummary` / `bbbMeteredMeetings` /
`setBbbOrganizationBilling`, `MeteredBillingChecker`. INV-028 + INV-029 added to
`invariants.md`; SEC-008 added to `security.md`.

**Migrations required:** yes, additive only, via `npx vendure migrate` — three
`bbb_organization` columns, `bbb_meeting_sample`, `bbb_metered_usage`,
`bbb_scheduled_session.roomId`. No drops, no re-types, grant tables untouched.

**Resolved 2026-09-30 (plan §7 answered — not assumed by this ADR):** `createBbbCapacityGrant`
and `deleteBbbOrganization` are retargeted to `BBBPlatformInfrastructure`, and the missing channel
assert on `bbbCapacityGrants` (BUG-049) is fixed with `assertOrganizationAccess`; the
`Capacity Grants` and `Trial Registrations` nav gates became platform-only in the same change.
H1 (the four billing controls on `updateBbbOrganization`, including `suspended`) remains Phase 4.

**Plan of record:** `docs/implementation/bbb-attendee-hour-billing-plan.md` (Phases 0–6).


---

## ADR-048: Mutation Ownership Assertion Is Non-Optional for All BBB Mutations

**Status:** Accepted (2026-10-03)

**Context:** ADR-032 established `BbbChannelAccessService` and wired the guard into every read
surface (six admin `@Query` handlers — `bbbOrganizationMembers`, `bbbOrganizationMember`,
`bbbOrgMemberships`, `bbbEnrollmentsByRoom`, `bbbTrialRegistrationsBySession`,
`bbbCapacityGrants`). However, the corresponding mutation surfaces (`addBbbMember`,
`updateBbbMember`, `removeBbbMember`, `createBbbOrgMembership`, `updateBbbOrgMembership`,
`removeBbbOrgMembership`, `createBbbProductAccess`, `deleteBbbProductAccess`,
`createBbbEnrollment`, `deactivateBbbEnrollment`, `createBbbEntitlement`, `deleteBbbEntitlement`,
`createBbbCapacityGrant`, `deleteBbbRoom`, `createBbbMeeting`, `updateBbbRoom`) delegated to
service methods without first asserting channel ownership in the resolver. A tenant admin who
knew a foreign-channel resource ID could therefore mutate that resource. This is an
authorization gap, not a defense-in-depth advisory.

**Decision:** Every BBB `@Mutation` resolver method that accepts a resource ID as a caller-supplied
GraphQL argument, or that creates a resource owned by a caller-supplied organization, **must** call
the appropriate `BbbChannelAccessService.assert*Access` (or `assertOrganizationAccess`) guard
**before** delegating to the service. The guard must come first — before any write is attempted —
so that the authorization failure is a clean `ForbiddenError` rather than a partially-written row.

For `updateBbbRoom`, the channel assert moves **above** the `maxParticipants` clamp and the
`getRepository.update` call, eliminating the read-then-write window where a foreign-channel room
could be loaded and mutated.

For `createBbbMeeting`, the guard runs against the input `organizationId` so a tenant cannot mint
a meeting into a foreign channel's organization.

For `createBbbEntitlement`, the `channelId` is stamped from `ctx.channelId` at write time — a
channel check is already implicit. The guard is documented as redundant-but-present for auditability.

For `deleteBbbEntitlement`, `assertEntitlementAccess` is called before the `delete` call.

For `deleteBbbRoom`, `assertRoomAccess` is called before the `delete` call.

**Shrink-only ratchet (invariant checker):**

Implemented as `assertionCoverage()` in `src/platform/invariants/adr.checker.ts`
(registered via `AdrChecker.check()`; `AdrChecker` is already wired into
`src/platform/invariants/cli.ts`). Two clauses:

```
Clause 1 (no dead guards):
  ∀ assert*Access function declared in bbb-channel-access.service.ts
    ⇒ ∃ ≥1 production call site (comment-stripped `name(` occurrence) in
      src/**, excluding tests, the defining service, and src/platform/**
      (invariant checkers mention the names in regexes — they are not callers).

Clause 2 (no unasserted tenant mutation):
  ∀ @Mutation in bbb-admin.resolver.ts whose @Allow does NOT include
    BbbPlatformInfrastructurePermission.Permission
    and whose body references a caller-supplied resource id
    (@Args id/roomId/sessionId/organizationId/registrationId/templateId/
     failedMeetingId/meetingId, or input.organizationId/roomId/resourceId/
     channelId/sessionId)
    ⇒ body contains `channelAccess.assert…(`, OR the method is a named,
      verified entry in SERVICE_GUARD_ALLOWLIST.
```

**Allowlist (shrink-only; each entry verified on every run):** eight mutations
whose ownership guard is load-bearing in the delegated service and cannot be
asserted in the resolver *before* the delegation without loading the target row
first — `createBbbScheduledSession`, `updateBbbScheduledSession`,
`cancelBbbScheduledSession`, `publishBbbScheduledSession`,
`createBbbSessionTemplate`, `deleteBbbSessionTemplate`,
`createSessionsFromTemplate` (all guarded in `bbb-scheduled-session.service.ts`,
e2e-covered by S5/S7) and `createBbbOrganization` (BUG-050's channel-targeting
guard in `BbbOrganizationService.create`). The checker re-reads the mapped
service method on every run and fails if the guard pattern is gone, fails on
stale allowlist entries no flagged mutation uses, and fails if the list grows
past `ALLOWLIST_MAX = 8` — so the list can only shrink, and a service-guard
deletion turns the run red immediately.

**Exemptions (documented, not silent):** platform-gated mutations
(`@Allow(…, BBBPlatformInfrastructurePermission.Permission)` — servers,
platform capacity policies, `setBbbOrganizationBilling`) are acts of the
platform tier; their tenancy boundary is the permission itself (ADR-033), and
the two channel-scoped platform mutations (`createBbbCapacityGrant`,
`deleteBbbOrganization`) still carry explicit asserts as defence in depth.

**Amendments recorded with the implementation (2026-10-03):**

1. Clause 1 as originally drafted ("call site in `bbb-admin.resolver.ts` or
   `bbb-shop.resolver.ts`") was too narrow: `assertSessionAccess` and friends
   are deliberately called from *services* (e.g. `bbb-scheduled-session.service.ts`),
   and the trial-registration guard is service-level by design. The clause now
   reads "≥1 production call site anywhere outside tests" — the property that
   matters is *a dead guard cannot exist*, not *where the caller lives*.
2. `assertCapacityGrantAccess` was **deleted**: no query or mutation accepts a
   grant id (`bbbCapacityGrants` reads by `organizationId` and asserts
   `assertOrganizationAccess`; minting is platform-gated), so the guard had
   zero call sites and zero surfaces to protect. A guard for a surface that
   does not exist is exactly the false-coverage smell clause 1 exists to catch.
   If a by-id grant surface is ever added, the guard (and its call site) must
   return together — clause 1 fails the moment a new `assert*Access` appears
   uncalled.
3. `assertTrialRegistrationAccess` gained its call sites in this change:
   `updateBbbTrialRegistrationStatus` and `convertTrialToEnrollment` assert in
   the resolver before delegating (the service-level
   `TrialRegistrationService.assertRegistrationAccess` remains as defence in
   depth).
4. Nine bare-id tenant mutations gained resolver-body asserts so clause 2 holds
   without growing the allowlist: `retryBbbMeeting`, `updateBbbMeeting`,
   `deleteBbbMeeting`, `endBbbMeeting`, `resetBbbRoom`, `bbbStartRoom`,
   `updateBbbOrganization`, `updateBbbTrialRegistrationStatus`,
   `convertTrialToEnrollment` (SOURCE registration only — see below). Each is
   a redundant second gate — the service it delegates to already asserts —
   which is the intent: the resolver boundary is where a future refactor
   cannot silently drop the check without this invariant noticing. A tenth
   surface, the `bbbProductAccessByRoom` read, gained `assertRoomAccess` for
   INV-029 read parity (clause 2 covers `@Mutation` only, but the audit that
   built the clause found it unguarded).
5. `convertTrialToEnrollment` deliberately asserts ONLY the source
   registration in the resolver. Asserting the target room up-front would
   convert the service's EntityNotFoundError contract ("another tenant's room
   OR no room at all → not a room of this organization", S5-pinned) into
   ForbiddenError and leak room existence across tenants. The target-room org
   check stays load-bearing in `TrialRegistrationService.convertToEnrollment`
   (verified by the S5 D5-mirror negative test, not by this ratchet).

This ratchet can only shrink (number of asserted mutations can only grow or stay equal on each
commit; the allowlist can only shrink or stay equal). Removing an assert without replacing it with a stronger mechanism fails the invariant.
The checker is run as part of the standard gate sequence before push (`npm run verify:invariants`).

**Consequences:**

- All 16 mutation gaps identified in the Phase 4 task list are closed.
- `updateBbbRoom` is the only mutation where the assert **must** precede an existing read — the
  `room` object loaded for `maxParticipants` clamping was the source of the assert order risk.
- The `adr.checker.ts` ratchet means the coverage cannot regress silently on future mutations.
- No schema change, no migration.
- See INV-029 in `docs/architecture/invariants.md`.

**Alternatives Rejected:**

- Relying on service-layer guards alone (services are not consistently gated — they were designed
  for internal worker/webhook use too, where the context is not a tenant admin).
- Adding a NestJS guard decorator (would require a custom decorator factory and still not cover
  worker paths that bypass the resolver, adding complexity without coverage).
- Trusting `@Allow` permission checks as the ownership gate (permission checks verify role, not
  tenancy; a tenant admin with `BBBManageRooms` can hold the permission while operating on a
  foreign channel's room).

---

## ADR-053: LearningPlugin — Course Domain Design

**Status:** Active  
**Full record:** `docs/adr/adr-053-learning-plugin-course-domain.md`

**Core decisions:**

1. **`LearningCourse` uses scalar `channelId`**, not full `ChannelAware` — consistent with ADR-010/011/017 precedents. All queries include an explicit `channelId` WHERE clause. `CourseEnrollment` carries a redundant `channelId` column for enrollment-level channel isolation (N-03 L2 fix). `CourseTemplate` supports a nullable `channelId` for platform-default templates.

2. **Academy admission gate uses `LearnerAdmissionPort`** — an injected interface (`LEARNER_ADMISSION_PORT`) resolved from a platform-level NestJS module (`LearnerAdmissionModule`), not a direct import of `TenantPlugin`. `CourseEnrollmentService` requires `TenantLearnerMembership.status = ACTIVE` before enrolling (C-25 invariant). This pattern is the reference for all future cross-plugin behavioral dependencies — prefer a platform port over a direct plugin import.

3. **Course tools use a startup registry (`CourseToolRegistry`)**, not a polymorphic entity hierarchy. `CourseTool` rows store a stable `toolKey` string referencing a registered definition; tool settings are a JSON column. LearningPlugin registers `description`, `users`, `agenda`, and `announcements`; BigBlueButtonPlugin contributes `videoconference`. Adding a new tool type requires a contributor and a new key — no migration.

4. **`CourseEnrollment` status is a strict FSM** with explicit allowed transitions. The implementation permits `INVITED → ENROLLED | WITHDRAWN`, `ENROLLED → SUSPENDED | COMPLETED | WITHDRAWN`, and `SUSPENDED → ENROLLED | COMPLETED | WITHDRAWN`. `COMPLETED` and `WITHDRAWN` are terminal; re-enrollment from terminal states is rejected.

**Key additions:** `LearningCourse`, `CourseTemplate`, `CourseTemplateTool`, `CourseTool`, `CourseEnrollment`, `CourseScheduledSession`, `CourseAnnouncement` entities; `LearnerAdmissionPort`; `CourseToolRegistry`; `courseManagePermission`, `courseEnrollPermission`, `courseAnnouncementPermission`.

**Current API boundary:** Admin GraphQL exposes course, enrollment, announcement, tool and BBB-session-link operations. Shop GraphQL exposes `myCoursePages`, `myCoursePage(slug)` and `coursePageAnnouncements(courseId)` only. Template CRUD, Shop enrollment and invitation acceptance are not exposed at this baseline.

**Migrations required:** yes — new tables for all LearningPlugin entities.

---

## ADR-054: Per-Tenant Razorpay Integration (Flow B Implementation)

**Status:** Accepted; backend implementation partial. Flow B order creation is present, but Vendure payment settlement and tenant webhook processing are not wired at the reviewed baseline.  
**Full record:** `docs/adr/adr-054-per-tenant-razorpay-flow-b.md`

**Context:** ADR-051 (Option C) selected tenant-owned Razorpay accounts for tenant-client collections. Saa9vi's platform Razorpay credentials remain reserved for Flow A platform-service charges.

**Core decisions and current implementation:**

1. **Credential entity and encryption:** `TenantPaymentAccount` stores one provider account per channel. Key ID is plaintext/public; Key Secret and optional webhook secret are AES-256-GCM encrypted via `TenantPaymentEncryptionService`. The safe Admin GraphQL view never returns decrypted secrets.
2. **Credential probe:** `verifyTenantPaymentAccount` calls Razorpay `GET /payments?count=1` using the tenant credentials and marks the account active on success. It does not create a ₹1 order. The separate `verifyTenantPaymentWebhook` mutation checks only encrypted-secret presence/decryption; it is not a signed webhook test.
3. **Checkout-order surface:** `createTenantRazorpayCheckoutOrder(orderId)` resolves credentials from `ctx.channelId`, requires an active and enabled account, verifies the order is in the current channel and `ArrangingPayment`, and returns the provider order handle plus public Key ID.
4. **Shared signature policy:** `TenantRazorpayService.verifyAndSettle()` uses the pure helpers in `razorpay-checkout.policy.ts` for signature and provider order/payment binding. However, no tenant-specific Vendure `PaymentMethodHandler` is registered and this method has no current handler call site. Therefore the method's existence does not make Flow B settlement operational.
5. **Webhook boundary:** the current `PaymentWebhookEvent` / `RazorpayPaymentsWebhookController` / BullMQ queue belong to platform one-time Flow A only. No tenant-specific Flow B webhook endpoint, inbox or reconciliation worker is registered.
6. **Permission:** `ManageTenantPaymentAccount` controls tenant account configuration and is granted to newly created tenant-admin roles through `TENANT_ADMIN_ROLE_PERMISSIONS`. Older roles may need the role-repair command.

**Open implementation/security work:** register a tenant-specific payment handler and wire settlement through `addPaymentToOrder`; prove or enforce explicit order-customer ownership for the optional `orderId` path (the service currently checks channel membership but contains no visible `customer.user.id === ctx.activeUserId` comparison); recheck account active/enabled state at settlement; implement proper tenant webhook signature validation, durable inbox/idempotency and reconciliation. Flow B must remain marked partial and not production-ready until these are completed and verified.

**Key operations:** `TENANT_PAYMENT_ENCRYPTION_KEY` is a 64-character hex-encoded 32-byte AES key and is required when `APP_ENV !== 'dev'`. `TENANT_PAYMENT_ENCRYPTION_KEY_PREVIOUS` supports fallback decryption during rotation; the reviewed service does not include an automatic bulk re-encryption command. This key is distinct from `VENDURE_ENCRYPTION_KEY`, which configures Vendure's `DefaultEncryptionStrategy` for Stripe plugin secret encryption.

**Migrations required:** yes — `tenant_payment_account` table. Source/SDL baseline: `3c245952d57b9ddeb27b9cbd6ee01de5bae0ba71`. Runtime and provider verification remain separate evidence requirements.


---

## ADR-057: Keycloak SSO and Vendure-Owned Monthly Subscription Gate for PILOS

**Status:** Superseded by ADR-058 (1 December 2026)  
**Historical full record:** [ADR-057 — Keycloak SSO and Vendure-Owned Monthly Subscription Gate for PILOS](../adr/adr-057-pilos-keycloak-monthly-subscription-gating.md)

ADR-057 remains the historical record for the previously accepted PILOS/Keycloak architecture. ADR-058 supersedes its production identity, meeting-operations, entitlement-delivery and system-of-record boundaries. The fixed monthly tenant subscription basis and retention of historical BBB usage/billing records are retained.

## ADR-058: Vendure-Native Live Classrooms and Fixed Subscription Entitlement

**Status:** Accepted (1 December 2026)  
**Full record:** [ADR-058 — Vendure-Native Live Classrooms and Fixed Subscription Entitlement](../adr/adr-058-vendure-native-live-classrooms.md)  
**Implementation specification:** [Saa9vi Live Classrooms — Vendure & BigBlueButton Implementation Specification](../implementation/saa9vi-live-classrooms-specification.md)

**Core decisions:**

1. Vendure Channel remains the sole tenant identity. Existing tenant owner, Customer and BBB membership boundaries are retained; no second tenant or third membership model is introduced.
2. SubscriptionPlugin owns the fixed monthly tenant subscription, Razorpay lifecycle and effective commercial entitlement. No subscription/provider state is duplicated onto `BbbOrganization`.
3. BigBlueButtonPlugin remains the production system of record for rooms, scheduled sessions, meetings, membership, attendance, recording metadata, provisioning, server selection, webhooks and reconciliation. BigBlueButton remains the conferencing/media server.
4. PILOS and Keycloak are not production dependencies for this architecture. PILOS is a design reference; future SSO needs a separate ADR.
5. `maxPaidRooms` is a plan-linked `BbbPlatformCapacityPolicy` allowance, distinct from infrastructure participant limits and `maxConcurrentMeetings`. Paid-room create/restore checks are transactional.
6. New meetings and scheduled sessions are room-bound. Historical roomless records remain readable. All start paths share a room reservation/eligibility operation and enforce one live meeting per room.
7. The fixed monthly tenant subscription is not calculated from meeting count, duration, participants, attendee-hours or moderator count. Historical usage and billing facts remain immutable; metered/grant code requires a controlled cutover.
8. The Dashboard extends Vendure's existing React Dashboard. Room Types, server pools and advanced PILOS-style tooling follow only after core billing and meeting lifecycles are verified.

**Commercial relationship to ADR-047:** The fixed monthly subscription basis previously established in ADR-057 is retained. ADR-058 does not restore attendee-hour/grant-minute charging and does not authorize destructive deletion of historical billing records.

**Architecture enforcement:** INV-001, INV-002, INV-003 and INV-004 remain binding as updated for ADR-058. INV-032 is retired and must not be used as a current requirement.