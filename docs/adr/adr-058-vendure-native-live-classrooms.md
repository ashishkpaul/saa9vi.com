# ADR-058 — Vendure-Native Live Classrooms and Fixed Subscription Entitlement

**Status:** ACCEPTED  
**Date:** 1 December 2026  
**Deciders:** Saa9vi platform architecture  
**Supersedes:** ADR-057 for the production identity, meeting-operations, entitlement-delivery and system-of-record architecture. ADR-057's fixed monthly subscription basis and historical-record retention decisions are retained and restated here. ADR-047's attendee-hour/grant-minute billing model is not restored.  
**Related:** ADR-031, ADR-039, ADR-041, ADR-047, ADR-051, ADR-057, INV-001, INV-002, INV-003, INV-004, INV-014, INV-015, INV-027

## Context

Saa9vi already contains a Vendure-native BigBlueButton integration with tenant-scoped organizations, rooms, scheduled sessions, meetings, membership records, attendance, recordings, server configuration and selection, asynchronous provisioning, webhooks and reconciliation.

ADR-057 selected a different production boundary: Keycloak for shared authentication, Vendure for the fixed monthly subscription, and PILOS as the operational system of record for rooms, meetings, attendance and recordings. That decision introduces a second application runtime and an entitlement synchronization contract between Vendure and PILOS. The repository's current Vendure BBB implementation would then be retired after the external receiver and migration were accepted.

The product direction is now to retain and harden the existing Vendure-native BBB implementation instead of introducing PILOS as a production dependency. PILOS remains a reference for room administration, room presets, meeting operations, attendance, recordings and operator experience. BigBlueButton remains the conferencing/media server and is integrated through its documented external API.

This decision also makes the existing architecture boundary explicit: Vendure owns the tenant subscription and commercial decision; the existing BigBlueButtonPlugin owns classroom operations and enforces the relevant subscription entitlement. The fixed monthly tenant subscription is not a usage meter.

The plan catalogue, prices, taxes, room allowances, participant caps, meeting-duration limits, grace-period details and some payment-recovery rules remain proposed business parameters. They are not approved by this ADR and must not be seeded or hardcoded until separately confirmed.

## Decisions

### D1 — Vendure Channel remains the sole tenant identity

1. One Vendure Channel represents one tenant (INV-001). No parallel tenant identity and no new `tenantId` column are introduced.
2. `BbbOrganization` remains the BBB operational aggregate associated with the tenant Channel. It is not a second tenant identity.
3. Tenant ownership and access are resolved using the existing Vendure Channel and authorization model. Tenant-owner access remains through the Vendure Administrator path.
4. Trainers/moderators continue to use the existing Customer-based `BbbOrganizationMember` model. The separate `BbbOrganizationMembership` model remains subject to its existing internal-staff semantics and an explicit usage audit. Do not introduce a third membership model or require every trainer to become a Vendure Administrator.
5. Every BBB entity scoped through `BbbOrganization` remains protected by `BbbChannelAccessService` and equivalent service-layer checks. Client-supplied organization or room identifiers are never trusted without ownership validation.

### D2 — SubscriptionPlugin owns commercial subscription state

The existing `SubscriptionPlugin` remains the sole authority for the tenant-to-Saa9vi subscription, including:

- `SubscriptionPlan`, `OrganizationSubscription` and `SubscriptionProviderBinding`;
- Razorpay subscription creation, provider status, payment attempts and webhook processing;
- activation, renewal, cancellation, dunning, plan changes and effective paid periods;
- the tenant's effective commercial service entitlement.

Do not duplicate subscription status, plan ID, provider subscription ID, payment method, renewal date or pending plan-change state on `BbbOrganization`. The BBB plugin may read the subscription/entitlement through a defined platform service contract, but it must not become a second subscription authority.

Marketplace eligibility remains distinct from classroom service eligibility. A classroom service-access grace deadline must be separate from `marketplaceGraceUntil`; the marketplace grace rule must not be reused implicitly for BBB access.

### D3 — BigBlueButtonPlugin remains the classroom operations system of record

The existing Vendure `BigBlueButtonPlugin` remains responsible for:

- `BbbOrganization`, `BbbRoom`, `BbbScheduledSession`, `BbbSessionTemplate` and `BbbMeeting`;
- organization members, internal staff membership, learner access/entitlement and trial registration;
- room and meeting lifecycle, attendance and recording metadata;
- BBB server configuration, health, load observation and server selection;
- provisioning queues, BBB webhooks, reconciliation and operational diagnostics.

The plugin is extended in place. Do not create a separate Express service, parallel JSON/in-memory store, duplicate BBB gateway, second meeting lifecycle or second checksum implementation.

PILOS is a design reference only. There is no production PILOS runtime, PILOS tenant mapping, PILOS entitlement receiver, or Vendure-to-PILOS entitlement outbox in the target architecture.

### D4 — Keycloak is not a production dependency for Live Classrooms

1. Vendure's existing authentication and identity model is used for launch. Tenant-owner subscription renewal must remain possible when classroom access is restricted.
2. Keycloak is not required for tenant-owner, trainer or moderator authentication in this architecture.
3. Any future external SSO requirement must be justified and decided through a separate ADR; it must not silently reintroduce Keycloak as a runtime dependency.
4. This ADR does not authorise dropping existing Keycloak-related tables, columns, configuration or data without an implementation audit and a separately reviewed migration. In particular, inspect existing identity mappings and legacy member fields before cleanup.
5. Authentication is not authorization: the tenant Channel, owner role, Customer identity, organization membership and server-side permission checks continue to determine what a person may do.

### D5 — The tenant service subscription is a fixed monthly fee

1. Vendure owns the fixed monthly tenant subscription for Saa9vi platform services.
2. Meeting count, meeting duration, participant count, attendee seconds/minutes, moderator count or room usage do not determine the monthly subscription amount.
3. Plan differences may define room allowances, concurrency ceilings, participant caps, recording capabilities or other included features. These are plan entitlements/operational limits, not variable usage charges.
4. The implementation must establish an explicit cutover for existing tenants. After that cutover, new classroom activity must not create attendee-hour charges or consume legacy grant balances as a substitute for the fixed monthly subscription.
5. Existing `BbbUsageLedger`, `BbbMeteredUsage`, `BbbCapacityGrant`, samples and other historical billing/usage records remain available and immutable for the agreed audit/retention purpose. This ADR does not authorise destructive cleanup.
6. The codebase currently contains grant and metered paths. Their retirement or disablement is an implementation task and must be proven by tests; this ADR does not claim those code paths are already removed.

### D6 — Commercial room allowance is separate from infrastructure capacity

1. `maxPaidRooms` belongs to the plan-specific `BbbPlatformCapacityPolicy`, linked to `SubscriptionPlan` through the existing `subscriptionPlanId` relation.
2. Monthly price and provider plan mapping remain in `SubscriptionPlan`. Do not duplicate plan price/name/ID in the capacity policy.
3. `maxPaidRooms` counts only rooms classified `PAID` and with commercial availability `ACTIVE`.
4. `maxConcurrentMeetings` continues to govern simultaneous live meetings. `maxRoomCapacity`, `maxConcurrentParticipants` and `defaultRoomCapacity` remain infrastructure/operational limits. Do not create a duplicate `simultaneousClasses` field.
5. Creating a paid room and restoring a frozen paid room must lock the owning `BbbOrganization`, count eligible active paid rooms and insert/update within the same transaction. UI checks are informational only.
6. Frozen and archived paid rooms do not count against the active paid-room allowance. Restoring a frozen room performs the same atomic limit check as creating a new paid room.
7. Channel overrides, plan-specific policies, platform defaults and fallback policy must preserve their existing precedence. The policy resolver must use the effective plan during an approved classroom service-access grace window and must not mistake an expired grace window for an entitlement.
8. Plan values, prices, tax treatment, room allowances, concurrency formulas and room capacity values remain unapproved until explicitly confirmed.

### D7 — Room commercial state is distinct from room runtime state

1. Preserve the existing `BbbRoom.state` lifecycle (`Idle`, `Provisioning`, `Active`, `Failed`) for runtime provisioning.
2. Add a separate immutable room classification `roomKind`: `LEARNING` or `PAID`.
3. Add a separate commercial availability state `availabilityStatus`: `ACTIVE`, `FROZEN` or `ARCHIVED`.
4. A tenant has exactly one protected learning room. It is excluded from `maxPaidRooms`, cannot be converted to a paid room by the tenant and retains its own server-enforced policy.
5. A paid room above a downgraded plan's allowance is frozen rather than deleted. Enrolments, product links, scheduled-session history, attendance, meeting history and recording references are retained.
6. A room with a pending, provisioning or active meeting cannot be frozen or archived. An active meeting must be allowed to finish under the applicable running-meeting policy.
7. The migration must classify existing rooms without relying on their display name and without losing existing access or commerce relationships.

### D8 — Every new meeting and scheduled session is room-bound

1. Every newly created meeting must carry a valid `roomId` belonging to the same `BbbOrganization`.
2. Every newly created scheduled session must specify a valid room in its organization. Any session-template generation path must resolve and validate the room before inserting the new session.
3. Room linkage must be propagated through room starts, scheduled-session starts, direct Admin meeting creation, failed-meeting retries and automatic re-provisioning.
4. Historical meetings and scheduled sessions with a null `roomId` remain readable. Do not blindly backfill them or add a database `NOT NULL` constraint without a reliable mapping and reviewed migration.
5. All start paths use one shared room reservation/lifecycle operation. It serializes on the room row, verifies tenant ownership, checks for an existing `PENDING`, `PROVISIONING` or `ACTIVE` meeting, checks eligibility and persists the meeting with the room ID in one transaction.
6. A partial unique database index for the live states is an additional safeguard after existing data is audited; it does not replace the shared reservation path.
7. Concurrent start requests for one room must yield one live meeting and one successful BBB `create` request.

### D9 — One server-side classroom eligibility decision governs new paid activity

1. The commercial eligibility decision is owned by the SubscriptionPlugin/platform commercial service and is consumed by the BBB plugin through a defined service boundary.
2. Enforce the decision before a meeting is queued and again inside the provisioning worker. No Admin, Shop, scheduled-session, retry or automatic re-provisioning route may bypass it.
3. Paid-room creation/unfreeze and paid meeting start are checked separately. The learning room follows its explicit learning-room policy and is not a generic bypass for paid rooms.
4. Subscription cancellation at period end preserves paid access through the effective paid-period end.
5. A failed payment may receive a service-access grace period only when the business rule is approved. If enabled, the dedicated `serviceAccessGraceUntil` is evaluated by the Saa9vi server clock and is separate from marketplace grace.
6. Expiry blocks new paid-room creation and new paid meeting starts. Already-running meetings may finish; authorized users may join an already-running meeting; the tenant owner retains the subscription-renewal path. Historical sessions and recordings remain subject to the separate retention/access policy.
7. A paused provider subscription disables paid service access according to the subscription policy. The learning-room treatment during pause, grace and terminal expiry must be explicit in the approved operating matrix; it must not be inferred from the paid-room rule.
8. The implementation must characterize and test every existing start route before declaring the gate complete.

### D10 — Razorpay lifecycle and plan changes remain in SubscriptionPlugin

1. Preserve the existing persisted subscription states and provider binding model; Dashboard access labels are derived projections, not invented database statuses.
2. Keep the old effective plan and allowance during a pending plan change. Store pending target-plan and provider-authorisation data inside the SubscriptionPlugin, not `BbbOrganization`.
3. Respect the existing one-non-cancelled-subscription-per-Channel constraint. Do not create a second ordinary active subscription row for a pending plan change.
4. Handle the actual Razorpay subscription events, including explicit `subscription.paused`, `subscription.resumed` and `subscription.completed` handling. A payment-method/card update alone is not proof of a `subscription.resumed` event.
5. A finite subscription's `subscription.completed` event does not invent another charge. Preserve entitlement through the final paid period, then apply expiry.
6. Card, UPI AutoPay and eMandate plan-change differences must be tested against the provider's current supported behavior. Prevent double billing and do not cancel the effective old subscription before the replacement is authorised and its transition is safely recorded.
7. Whether halted-period invoices are forgiven or collected, the finite `total_count` policy, retry timing and exact grace behavior remain business/provider decisions to be confirmed.

### D11 — Reuse the existing BigBlueButton API adapter and deployed-server contract

1. Use `BbbApiService`, `BbbServerService`, `BbbServerSelectionService` and the existing provisioning worker. Do not port a PHP client or build a parallel gateway.
2. BigBlueButton is called through its documented external API. No BBB source-code modification is part of this architecture.
3. The API secret remains encrypted at rest and server-side only. Never expose it, a moderator/attendee password, or a signed join URL through Dashboard responses or logs.
4. Reuse the existing SHA-256 default / SHA-1 compatibility configuration only after verifying the deployed BBB node's supported checksum algorithm. A mixed-algorithm deployment requires per-server algorithm support as a separately scoped enhancement.
5. Learning-room create requests explicitly disable recording, including `record=false`, `autoStartRecording=false` and `allowStartStopRecording=false`; they also carry the approved `duration` and `maxParticipants` limits. Verify the effective behavior using the deployed BBB 3.0 client/server.

### D12 — Dashboard and operator tooling extend the existing Vendure Dashboard

1. Build operator and tenant views through the Vendure React Dashboard Extension API and existing Admin/Shop GraphQL APIs.
2. Phase 1 focuses on plan status, paid-room allowance, learning/paid room management, downgrade freeze/restore, server health, running meetings and read-only recording information.
3. Recording deletion is a later retention workflow with explicit policy, tenant scope, authorization and audit. It is not a generic Phase 1 operator shortcut.
4. Reusable room types, server pools and advanced PILOS-style settings are later enhancements after the core subscription and meeting lifecycle is stable.
5. BBB/Razorpay simulators are development/test fixtures only. No production role-impersonation toggle or direct payment-state mutation control is allowed.

## Alternatives considered

| Alternative | Decision |
|---|---|
| Keep PILOS as the production meeting-operations system | Rejected for the current product direction; the existing Vendure BBB plugin already owns the required operational domain |
| Keep Keycloak as a mandatory shared identity provider | Rejected for launch; native Vendure identity remains sufficient, and future SSO requires a separate ADR |
| Build an Express gateway and a parallel JSON/in-memory store | Rejected; creates a second backend and source of truth |
| Port the PILOS PHP BBB client or implement a second checksum service | Rejected; reuse the existing TypeScript adapter |
| Put subscription state on every moderator or on BbbOrganization | Rejected; the tenant Channel and SubscriptionPlugin remain authoritative |
| Treat attendee-hours, meeting count or grants as the tenant subscription meter | Rejected; the tenant service subscription is fixed monthly |
| Hard-delete excess rooms on downgrade | Rejected; freeze/archive and retain history and learner relationships |
| Use UI-only room or subscription checks | Rejected; enforcement is server-side and rechecked in the worker |

## Consequences

**Positive**
- One production runtime owns Saa9vi business logic and classroom operations.
- The subscription and payment lifecycle remains in one Vendure domain.
- Existing room, meeting, attendance, recording, server and reconciliation services are extended rather than replaced.
- Tenant isolation is enforced through the existing Channel and organization boundaries.
- PILOS-like operator usability can be added without introducing PILOS as another production system.
- Fixed subscription revenue is separated from historical classroom usage facts.

**Trade-offs and risks**
- The current BBB plugin contains legacy grant and metered-billing paths that require a controlled cutover and regression coverage.
- Existing room, session and meeting creation paths must all be audited before roomId becomes mandatory for new records.
- Subscription plan change, dunning and final-cycle behavior require provider-specific acceptance tests.
- Existing tenant rooms need a safe learning/paid classification audit.
- Recording retention/access rules and commercial plan values remain open decisions.
- Historical references to PILOS/Keycloak must be updated, but old audit artifacts should be retained and clearly marked as superseded.

## Implementation acceptance criteria

1. The tenant Channel remains the only tenant identity and all BBB tenant operations enforce Channel ownership.
2. SubscriptionPlugin is the sole commercial subscription/payment authority; BbbOrganization contains no duplicate subscription state.
3. BigBlueButtonPlugin remains the live classroom system of record and uses the existing BbbApiService.
4. The fixed monthly subscription is the future commercial billing basis; historical grants and usage ledgers are retained and no new attendee-hour invoices are produced after the approved cutover.
5. Paid-room counting, frozen-room restoration and room creation are transactionally safe.
6. New scheduled sessions and meetings are room-bound; old roomless records remain readable.
7. Every new paid meeting path checks entitlement before enqueue and in the worker; running meetings are not terminated by expiry.
8. Razorpay lifecycle events, plan changes, retries and completion are tested without double charging or premature access revocation.
9. Learning-room recording/participant/duration restrictions are enforced by the BBB API request and verified against the deployed BBB server.
10. Dashboard access and data match server-side permissions and reveal no credentials or signed URLs.
11. No production PILOS runtime, Keycloak dependency or Vendure-to-PILOS entitlement sync is required.
12. This ADR is architectural documentation; implementation status is tracked separately in the Live Classrooms specification and release evidence.

## Implementation specification

See [Saa9vi Live Classrooms — Vendure & BigBlueButton Implementation Specification](../implementation/saa9vi-live-classrooms-specification.md). The specification keeps unapproved prices, tax treatment, numeric limits, grace rules and halted-charge policy explicitly pending approval.
