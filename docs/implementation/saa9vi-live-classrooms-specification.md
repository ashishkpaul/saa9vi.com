# Saa9vi Live Classrooms: Vendure & BigBlueButton Implementation Specification

**Status:** Engineering specification; implementation not yet performed  
**Architecture:** [ADR-058 — Vendure-Native Live Classrooms](../adr/adr-058-vendure-native-live-classrooms.md)  
**Scope:** Extend the existing Vendure `SubscriptionPlugin`, `BigBlueButtonPlugin`, PostgreSQL schema and Vendure React Dashboard. No standalone PILOS runtime, Keycloak dependency, Express control backend or parallel database is introduced.

This specification is the canonical engineering plan for the work. It does not claim that the described behavior is already implemented or production-ready.

---

## User Review & Unapproved Business Decisions

> [!IMPORTANT]
> The commercial parameters below are **proposed defaults pending explicit business approval**. Do not seed these plan prices or hardcode these commercial policies into migrations until confirmed.
>
> 1. **Plan Catalogue, Tax & Concurrent Class Formula:** Confirm exact INR pricing, GST/tax treatment, and whether `maxConcurrentMeetings` strictly follows `maxPaidRooms + 1`:
>    - **Free Basic** (Proposed): `₹0/mo` · `0` paid rooms · `1` learning room · `25` max room capacity · `1` concurrent meeting · recording disabled.
>    - **Starter** (Proposed): `₹1,999/mo` · `2` paid rooms · `1` learning room · `50` max room capacity · `3` concurrent meetings · recording enabled.
>    - **Pro** (Proposed): `₹4,999/mo` · `5` paid rooms · `1` learning room · `100` max room capacity · `6` concurrent meetings · recording enabled.
>    - **Scale** (Proposed): `₹11,999/mo` · `12` paid rooms · `1` learning room · `200` max room capacity · `13` concurrent meetings · recording enabled.
> 2. **Learning Room Time Cap Semantics:** Decide whether Free Basic enforces only `learningRoomMaxMeetingMinutes` (for example, 60 minutes per meeting), only a 60-minute daily live allowance, or both.
> 3. **Halted Subscription Missed Charges:** Decide whether invoices generated while a Razorpay subscription is `halted` are forgiven upon recovery or collected before restoring paid access.
> 4. **Past-Due Service-Access Grace:** Confirm whether an approved seven-day service-access grace window allows starting new classes in existing active paid rooms while blocking new paid-room creation.
> 5. **12-Cycle Billing Completion:** Decide whether to keep a finite `total_count = 12` schedule (requiring fresh customer mandate authorisation after cycle 12) or configure a longer bounded schedule.
> 6. **Recording Retention:** Approve the retention period and post-expiry playback/download policy before enabling automated deletion.
>
> These values are product proposals, not approved constants. A PR must not introduce them into production migrations, seed scripts or invariant checkers until the business decisions are recorded.

> [!NOTE]
> **Workspace Scope vs. Production Repo:** The production target is the existing Saa9vi Vendure repository (`SubscriptionPlugin`, `BigBlueButtonPlugin`, PostgreSQL and Vendure React Dashboard). Any later Dashboard preview is a client-side UI prototype using dev/QA fixtures—not a separate production Express backend or database.

---

## 1. Overview & Core Concept

### What It Does

Unifies live classroom delivery, paid-room allowances and PILOS-inspired administration directly inside Saa9vi's existing Vendure architecture:

1. **Core Hardening & Paid-Room Governance (Steps 0–7):** Close cross-tenant room slug leaks, transition future classroom activity from attendee-hour/grant billing to fixed-fee subscription gating, align Razorpay lifecycle handling with safe plan changes, bind every new meeting and scheduled session to a valid room, implement `LEARNING` vs. `PAID` room classifications with `ACTIVE` / `FROZEN` / `ARCHIVED` availability, and surface server-enforced limits in the Vendure React Dashboard.
2. **Optional PILOS-Style Enhancements (Phase 2 — Later):** Once core billing and meeting lifecycles are verified, add reusable room types (`BbbRoomType`), explicit server pools (`BbbServerPool`) and advanced BBB operator diagnostics inside the Vendure Dashboard.

### Target Audience / Persona

- **Platform Operators (Vendure Super-Admins):** Manage `BbbServer` nodes, inspect live meetings and recordings, configure `BbbPlatformCapacityPolicy` rows per `SubscriptionPlan`, and audit tenant health.
- **Tenant Owners (Authorized Channel / Organization Admins):** Manage their organization's Learning Room and Paid Rooms, select which paid rooms remain `ACTIVE` or become `FROZEN` on downgrade, view renewal dates, and resolve failed Razorpay mandates.
- **Trainers (Vendure Customers in `BbbOrganizationMember`):** Start and moderate classes across active rooms in their organization, subject to server-enforced plan and learning-room rules.

Tenant owners and trainers must continue to use the existing Vendure identity and membership boundaries. Do not create a third membership model or convert trainers into Vendure Administrators by default.

---

## 2. User Experience & Visual Design (Vendure React Dashboard)

### Phase 1 Dashboard Extensions

Build through the Vendure React Dashboard Extension API and existing Admin GraphQL operations.

1. **Operator Overview & BBB Server Management**
   - View registered `BbbServer` nodes (health state, measured meeting load, capacity ceiling and checksum configuration).
   - Never expose encrypted API secrets, meeting passwords or signed join URLs in UI responses or logs.
   - Inspect running meetings and recording metadata.
2. **Tenant Classroom & Subscription View**
   - Display the current `SubscriptionPlan`, active paid rooms used vs. `maxPaidRooms`, `maxConcurrentMeetings`, derived subscription access state, next renewal date and payment-recovery link when applicable.
   - Display the organization's protected Learning Room separately from Paid Rooms (`ACTIVE`, `FROZEN`, `ARCHIVED`).
   - **Downgrade Room Retention Flow:** When a tenant moves to a plan with fewer `maxPaidRooms`, the owner selects which rooms stay active; excess rooms become frozen without deleting enrolments, product links, meetings or recording references.
   - Restoring a frozen room invokes the same atomic allowance check as creating a paid room.
3. **Running Meetings & Recordings**
   - Phase 1 recording access is read-only: list recordings, inspect status and playback metadata, and enforce tenant/platform scope.
   - Recording deletion is deferred to a later retention workflow with explicit policy, authorization and audit.

### Phase 2 Dashboard Extensions (Later — Optional PILOS-Style Tooling)

- Reusable Room Type presets (`BbbRoomType`) mapped only to verified BigBlueButton 3.0 API parameters (`maxParticipants`, `duration`, `record`, `autoStartRecording`, `allowStartStopRecording`, `allowModsToEjectCameras`).
- Explicit server-pool routing (`BbbServerPool`) and operator API diagnostics.
- Webhook and BBB simulators remain in automated test suites and dev fixtures—never production role-impersonation toggles or direct payment-mutation buttons.

### Visual Identity & Theme

- **Aesthetic Direction:** High-clarity enterprise operations interface extending the Vendure React Dashboard's neutral layout language with PILOS's structured settings ergonomics.
- **Color Palette (60-30-10):** Crisp `#F8FAFC` canvas, `#FFFFFF` single-elevation panels with `1px` `#E2E8F0` hairline borders, `#0F172A` primary ink, `#2563EB` cobalt primary actions, and semantic status colors (`#16A34A` active, `#D97706` grace/pending, `#DC2626` halted/frozen/error) always paired with explicit text labels.
- **Typography & Tabular Discipline:** `Plus Jakarta Sans` headings, `DM Sans` body prose and `JetBrains Mono` (`tabular-nums`) for prices, room counts, durations and timestamps. Metadata uses unboxed middot-separated text rather than pill clutter.

---

## 3. Key Product Decisions & Reconciled Rules

### Decision 1: Extend Existing Vendure Plugins — Zero Second Backend

- Implement domain logic inside `SubscriptionPlugin` and `BigBlueButtonPlugin`, backed by PostgreSQL (`TransactionalConnection`), Vendure Job Queue and the existing `BbbApiService`.
- Expose operations through Admin/Shop GraphQL extensions and render UI inside the Vendure React Dashboard.
- Do not create a separate Express gateway, a parallel JSON/in-memory store, or another subscription/meeting source of truth.

### Decision 2: Clean Entity Boundaries (`SubscriptionPlugin` vs. `BigBlueButtonPlugin`)

- Keep subscription, billing, pending plan-change and Razorpay provider state inside `SubscriptionPlugin` (`SubscriptionPlan`, `OrganizationSubscription`, `SubscriptionProviderBinding`, `SubscriptionService`, `RazorpayWebhookProcessor`, `CommercialEntitlementService`). Do not add subscription fields onto `BbbOrganization`.
- Add `maxPaidRooms` to `BbbPlatformCapacityPolicy`, linking to `SubscriptionPlan` through `subscriptionPlanId`. Reuse `maxConcurrentMeetings`; do not introduce a duplicate `simultaneousClasses` field.
- Update `BbbPlatformCapacityPolicyService.getEffectivePolicy()` so an approved `past_due` grace period resolves the effective plan policy; expired grace must not fall through as entitled.
- Separate runtime `BbbRoom.state` (`Idle`, `Provisioning`, `Active`, `Failed`) from commercial classification:
  - `roomKind`: `LEARNING` | `PAID`
  - `availabilityStatus`: `ACTIVE` | `FROZEN` | `ARCHIVED`
- Reuse `BbbMeeting` and its existing lifecycle fields. Keep `roomId` nullable for historical rows while requiring it for all newly created meetings in application logic.
- Retain `BbbOrganizationMember` (`customerId`, `role`, `active`) for trainers and preserve `BbbOrganizationMembership` according to its internal-staff semantics. Explicitly document tenant-owner authorization.
- Do not add a third membership model.

**Subscription entitlement service boundary**

The current `CommercialEntitlementService` contains marketplace and PILOS-specific logic. Generalize it so each entitlement supplies its own grace deadline. Add a classroom service-access entitlement using a dedicated `serviceAccessGraceUntil` field on `OrganizationSubscription`; do not reuse `marketplaceGraceUntil`. Remove the PILOS-specific evaluator and consumers. Missing subscription, missing plan, unknown status or malformed/expired grace must fail closed for paid operations.

### Decision 3: Paid-Room Counting & Downgrade Freeze Rule

Count only rooms where `roomKind = PAID` and `availabilityStatus = ACTIVE` against `maxPaidRooms`.

| Room Classification / Status | Counts Toward `maxPaidRooms`? | Can Start New Class? |
|---|---:|---|
| `LEARNING` + `ACTIVE` | No | Yes, subject to learning-room rules |
| `PAID` + `ACTIVE` | Yes | Yes, subject to subscription/grace rules |
| `PAID` + `FROZEN` | No | No; retain enrolments, product links and history |
| `PAID` + `ARCHIVED` | No | No; archive only when no pending/live meeting exists |

- Restoring a frozen room to active performs the same locked count-and-check as creating a new paid room.
- Freeze/archive must reject a room with a pending, provisioning or active meeting.
- The count, validation and insert/update must occur inside one transaction while holding a pessimistic write lock on the owning `BbbOrganization` row.
- Frozen rooms do not consume active allowance. The historical room remains stored and can be inspected subject to its access policy.

### Decision 4: Razorpay India Lifecycle & RBI ₹15,000 Rule

- Keep persisted `OrganizationSubscription.status` values separate from derived Dashboard access labels. Existing persisted states include `pending_provider_auth`, `trialing`, `active`, `past_due`, and `cancelled`; `cancelAtPeriodEnd` and provider status are separate fields.
- Preserve the old effective plan and allowance while a new plan authorisation is pending. Keep pending target-plan metadata inside `SubscriptionPlugin`; do not create a second ordinary non-cancelled subscription row for the same Channel.
- Handle card updates only where Razorpay supports them. For UPI AutoPay/eMandate, use the tested replacement/new-subscription flow with an effective date and cancellation sequence that prevents double billing.
- Handle actual Razorpay webhooks explicitly: existing `subscription.charged`, `subscription.pending`, `subscription.halted`, `subscription.activated`, `subscription.cancelled`, `payment.failed`, `payment.charge_failed`, plus explicit handlers for `subscription.paused`, `subscription.resumed` and `subscription.completed`.
- Do not infer `subscription.resumed` from a card-update event.
- When finite `total_count` completes, preserve access until the paid period ends and then apply expiry. Never invent another charge.
- Align dunning with actual Razorpay provider behavior. Do not assume one retry window or payment recovery flow applies identically across Cards, UPI and eMandate.
- Plan prices are proposed to keep recurring debits at or below ₹15,000 per transaction. This is not a guarantee that all renewals require no authentication: initial mandate registration, notifications, issuer and payment-method requirements still apply.

### Decision 5: Meeting-to-Room Integrity & Existing `BbbApiService`

- Require a valid `roomId` for every new meeting and scheduled session. The room must belong to the same organization as the meeting/session.
- Propagate `roomId` across room starts, `BbbScheduledSessionService.startSession()`, session-template generation, admin-created meetings, failed-meeting retries and automatic re-provisioning.
- Existing historical meetings and scheduled sessions with null `roomId` remain readable. Do not backfill without a reliable mapping.
- All start paths use a shared room-reservation operation:
  1. Lock the room record.
  2. Verify organization/tenant ownership.
  3. Check existing `PENDING`, `PROVISIONING` and `ACTIVE` meetings.
  4. Check subscription/room eligibility.
  5. Create the meeting with its `roomId` in the same transaction.
  6. Enqueue only after the transaction commits.
- Add a partial unique index for the live states after auditing existing rows. The index is an additional safeguard; it does not replace the shared reservation path.
- Reuse `BbbApiService` (SHA-256 default and SHA-1 compatibility where required by the deployed node) and `BbbServerSelectionService`. Do not build a duplicate gateway or checksum implementation.

### Decision 6: Learning Room

- Guarantee exactly one protected `LEARNING` room per tenant; classify existing rooms using an audit and preserve product/access links.
- Exclude it from paid-room counting and prevent tenant conversion to `PAID`.
- Enforce its participant and duration policy server-side. Numerical caps and the relationship between per-meeting duration and daily live allowance remain unapproved.
- For learning-room meetings send explicit BBB parameters:
  - `record=false`
  - `autoStartRecording=false`
  - `allowStartStopRecording=false`
  - approved `duration`
  - approved `maxParticipants`
- Verify in the deployed BBB 3.0 client/server that moderators cannot start a recording. Do not rely only on the default recording state or UI.

---

## 4. Technical Architecture & Practical Build Sequence

### System Architecture (Existing Vendure Stack)

```
             Vendure React Dashboard
        (Dashboard Extension API Pages)
                       |
                       v
              Admin / Shop GraphQL API
                       |
         +-------------+-------------+
         |                           |
   SubscriptionPlugin          BigBlueButtonPlugin
   - SubscriptionService       - BbbRoomService
   - RazorpayWebhookProcessor  - BbbMeetingService
   - CommercialEntitlementSvc  - BbbPlatformCapacityPolicySvc
   - SubscriptionPlan/Binding  - BbbScheduledSessionSvc
         |                     - BbbProvisioningWorker
         +-------------+-------------+
                       |
                    PostgreSQL
              (TransactionalConnection)
                       |
                Vendure Job Queue
                       |
                  BbbApiService
             (Signed BBB API requests)
                       |
              External BBB Server(s)
```

### Operating Rules Matrix (Persisted State → Derived Classroom Access)

| Derived Access State | Source in `SubscriptionPlugin` | Create / Unfreeze Paid Room | Start Paid Class | Learning Room | Running Class & History |
|---|---|---|---|---|---|
| **Pending First Auth** | `pending_provider_auth` (no prior effective active plan) | No | No | Yes, subject to approved learning policy | Yes |
| **Active / Cancelling** | `active` (with or without `cancelAtPeriodEnd`) | Yes, within `maxPaidRooms` | Yes | Yes, capped | Yes |
| **Plan Change Pending** | Old effective plan remains active + pending target change | Old plan's `maxPaidRooms` | Yes | Yes, capped | Yes |
| **Past-Due Grace** | `past_due` within approved `serviceAccessGraceUntil` | No | Pending business approval | Yes, subject to approved learning policy | Yes |
| **Halted / Expired** | Provider `halted` beyond approved grace or local cancellation after paid period | No | No | Yes, subject to approved learning policy | Yes |
| **Paused** | Provider/local paused state | No | No paid-class start | Learning-room treatment must follow the separately approved rule | Yes, if already running |

The matrix is a target rule set. The approved grace duration, Free Basic learning behavior, paused-learning behavior and halted-charge policy must be decided before they become hardcoded production constants.

### Corrected Ground-Level Build Sequence

| Step | Scope | Acceptance Criteria |
|---|---|---|
| **0. Architecture Baseline** | Publish ADR-058 superseding the PILOS/Keycloak production design; update glossary, invariants, plugin map, runtime references and roadmap; audit deployed schema, migrations and membership usage. | No ambiguity on system of record, tenant-owner auth or obsolete PILOS references. |
| **1. Repair main** | Scope room slug uniqueness to `(organizationId, slug)`; audit/remove obsolete `pilosAccessEnabled` consumers; remove PILOS/Keycloak runtime dependencies without destructive cleanup; retain `synchronize: false` and use `npx vendure migrate`. | Fresh and migrated databases load cleanly; cross-tenant room lookup returns no foreign room; migration diff is reviewed. |
| **2. Flat-Fee Gate** | Stop new metered-mode provisioning; define an explicit existing-tenant cutover; use one shared service entitlement check before enqueue and again inside the provisioning worker. | No post-cutover attendee-hour charge; lapsed organizations cannot start paid classes through room UI, scheduled sessions, retries or Admin mutations. |
| **3. Razorpay Lifecycle** (ship with Step 2) | Preserve old effective plan during pending plan change; align dunning with provider behavior; handle paused/resumed/completed; separate UPI/eMandate replacement flow from eligible card updates. | Tests cover replay, payment failure, halted/recovery, pause/resume, abandoned upgrade, double-billing prevention and finite-schedule completion. |
| **4. Meeting-to-Room Integrity** | Require `roomId` for new scheduled sessions and meetings; propagate it through all start/retry paths; centralize room reservation; add partial unique index for pending/provisioning/active states. | Zero new roomless meetings/sessions; concurrent starts yield one meeting and one successful BBB `create` call. |
| **5. Paid Rooms & Grace Policy** | Add `roomKind` and `availabilityStatus`; add `maxPaidRooms` to `BbbPlatformCapacityPolicy`; update grace policy resolution; lock `BbbOrganization`; count only `PAID + ACTIVE`; implement freeze/restore. | Parallel creates/restores cannot exceed allowance; frozen rooms do not count; live rooms cannot be frozen/archived. |
| **6. Learning Room & Audit** | Audit existing tenants to ensure exactly one `LEARNING` room without losing enrolments/product links; enforce server-side participant, duration and recording rules. | Exactly one protected learning room per tenant; cannot be converted to paid; BBB create parameters enforce caps and recording prohibition. |
| **7. Vendure Dashboard UI** | Extend existing Dashboard with Operator Overview, `BbbServer` management, Tenant Plan & Room Usage, Downgrade Room Picker, Payment Recovery, Running Meetings and read-only Recordings. | Dashboard metrics/permissions match server-enforced policy; no secrets exposed. |
| **Later (Phase 2)** | Optional `BbbRoomType`, `BbbServerPool`, advanced BBB presets and recording-retention/deletion workflow. | Implement only after Steps 0–7 are stable and production-verified. |

### Pre-First-Paying-Tenant Operational Gate

- Load-test BBB capacity to verify sold `maxConcurrentMeetings` and participant ceilings fit actual server headroom.
- Rehearse signup, payment failure, provider recovery, UPI/eMandate plan change, cancellation, pause/resume and cycle completion in Razorpay Test Mode.
- Run a live mobile-network class with trainer, learners and recording.
- Verify PostgreSQL backup/restore in a clean environment.
- Confirm GST invoicing, tenant plan assignment and room classification for existing tenants before onboarding pilot customers.
- Approve recording retention/playback policy and Free Basic learning-room semantics before first paying tenant.

---

## 5. Implementation Clarifications & Guardrails

1. **Commercial cutover:** Changing the default for newly created organizations is not enough. Inventory all existing metered organizations and explicitly map them to Free Basic or an approved paid plan. No new usage charges or grant consumption after the approved cutover; retain all historical records.
2. **Subscription source of truth:** Do not add subscription/provider fields to `BbbOrganization`. Preserve the existing one-non-cancelled-subscription-per-Channel constraint. Pending plan change is represented inside SubscriptionPlugin, while the old plan remains effective until the new transition is safely authorised and committed.
3. **Scheduled-session requirement:** Requiring `roomId` only on `BbbMeeting` is insufficient. Require it for new scheduled sessions and validate session-template room defaults/generation. Historical null-room sessions remain readable and need an explicit room assignment before they can start a new meeting.
4. **Shared room-start reservation:** Room start, scheduled-session start, Admin start, retry and automatic re-provisioning must use the same transactional room reservation mechanism. Check `PENDING`, `PROVISIONING` and `ACTIVE` states under the room lock; the partial unique index is a second line of defence.
5. **Paused vs. grace vs. expiry:** Model actual provider/local subscription state separately from Dashboard labels. A paused subscription blocks paid service access. A past-due grace window exists only if approved. Cancellation at period end preserves paid access through the effective period end. A completed finite subscription is not an automatic renewal.
6. **Learning-room recording:** `record=false` alone is insufficient. Also set `autoStartRecording=false` and `allowStartStopRecording=false`; verify the deployed BBB client does not allow moderators to start recording.
7. **Recording policy:** Phase 1 may inspect and play authorized recordings, but deletion is deferred until a retention policy, post-expiry access rules and audit workflow are approved.
8. **Migration safety:** Inspect the actual deployed schema before removing any obsolete `pilosAccessEnabled` column or Keycloak-related field. Do not add a dead column/migration just because the previous architecture used it. Never drop historical BBB usage, attendance, meeting, recording, room or learner relationship records as part of the architecture PR.
9. **Slug isolation:** Replace global room slug uniqueness with organization-scoped `(organizationId, slug)` uniqueness through a reviewed Vendure migration. Application lookup must also include the owning organization; a foreign slug must never return another tenant's room.
10. **Server selection:** Existing measured server load and healthy-server selection are reused. Explicit server pools are a later feature; do not claim they are already implemented.
11. **No fake state in production:** Simulators, provider-event buttons and role perspectives are QA fixtures only. Production subscription state changes only through the authorized SubscriptionPlugin/provider lifecycle.
12. **Documentation vs implementation:** This specification is not proof that any step is implemented, migrated, tested or production-ready. Each implementation PR must report changed files, generated migration review, focused tests, E2E evidence, and any deferred acceptance criteria.

## 6. References

- [ADR-058 — Vendure-Native Live Classrooms](../adr/adr-058-vendure-native-live-classrooms.md)
- [Vendure documentation index](https://docs.vendure.io/llms.txt)
- [Vendure Dashboard extensions](https://docs.vendure.io/current/framework/extending-the-dashboard/extending-overview)
- [Vendure migration workflow](https://docs.vendure.io/current/framework/developer-guide/migrations)
- [BigBlueButton 3.0 API Reference](https://docs.bigbluebutton.org/3.0/development/api/)
- [Razorpay Subscriptions documentation](https://razorpay.com/docs/payments/subscriptions/)

