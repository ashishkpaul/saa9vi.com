# Glossary

> **Purpose:** Define every domain term used across the Saa9vi platform. New terms should be added here before being used in any other document.

| Term | Meaning |
|---|---|
| **Commerce model addendum** | Marketplace commerce terminology, product/billing/fulfilment dimensions, digital versus physical fulfilment, learner subscription and zero-commission policy are defined in [the commerce glossary addendum](glossary-commerce-addendum.md). |
| **Channel** | Vendure tenant boundary. Every entity that is tenant-scoped is scoped to a Channel. |
| **Tenant** | A business/academy represented by exactly one Vendure Channel. Has a `TenantProfile` and Seller relationship; PILOS receives the Channel ID as its external tenant reference. `BbbOrganization` is a legacy BBB operational aggregate during the migration, not a second tenant identity. |
| **Free Basic** | The permanent provider-free plan every tenant lands on at registration — no card, no trial clock. Commercial limits (daily live minutes, concurrent rooms, participants, staff, students) are product decisions tracked in the Free Basic programme. Its frozen concurrency decision is **1 simultaneous live room** (INV-015 → ADR-031; enforced by `assertCanCreateMeeting()` via a plan-derived `maxConcurrentMeetings = 1`). The in-code **5** is only the entity column / Tier-4 fallback default and is **not** a Free Basic decision; 600 min and 100 students likewise remain seed values, not decisions. |
| **Provider-free subscription** | An `OrganizationSubscription` whose plan has no `providerPlanId`: activated locally, with no provider subscription and no `SubscriptionProviderBinding`. Distinguished from provider-backed rows by the plan's provider mapping — **not** by `providerStatus`, which is also null on legacy pre-ADR-039 rows. |
| **TenantProfile** | Branding and contact information for a tenant. 1:1 with Channel. |
| **TenantLearnerMembership** | Academy-specific admission record for a Vendure Customer within one Channel. Status is tenant-scoped (`PENDING`, `ACTIVE`, `SUSPENDED`, `REVOKED`, `LEFT`) and is separate from the global User identity. |
| **LearningCourse** | Tenant-owned course container. Uses scalar `channelId`; its lifecycle is `DRAFT → PUBLISHED → CLOSED → ARCHIVED`. Existing BBB session links are retained during migration; target live-meeting operations are owned by PILOS under ADR-057. |
| **CourseEnrollment** | Customer-to-course participation row, scoped by course and channel. Enrollment requires ACTIVE TenantLearnerMembership; course enrollment status is independent of academy admission status. |
| **CourseToolRegistry** | Startup registry of trusted course tool definitions. Current keys: `description`, `users`, `agenda`, `announcements`, `videoconference`. Visibility is presentational, not an authorization grant. |
| **TenantPaymentAccount** | Channel-scoped payment gateway credentials. Current provider is Razorpay; Key Secret and webhook secret are encrypted at rest and are never returned in GraphQL safe views. |
| **Flow A — platform collections** | Tenant admin pays Saa9vi for Saa9vi services using the platform Razorpay account. Platform one-time checkout is limited to `paymentPurpose = 'platform-service'`; recurring subscriptions are a separate SubscriptionPlugin flow. |
| **Flow B — tenant client collections** | Learner/customer pays the tenant directly through the tenant's own Razorpay account. Current source has account setup and checkout-order creation, but tenant PaymentMethodHandler settlement and webhook recovery are not yet wired; do not treat Flow B as end-to-end active. |
| **Seller** | Vendure core entity representing a seller in a marketplace context. Created during tenant registration. |
| **PILOS** | Shared multi-tenant meeting operations system of record for rooms, meetings, attendance, recordings and BBB lifecycle. It enforces tenant entitlement plus its own moderator membership/operational roles. |
| **KeycloakIdentity** | TenantPlugin mapping from validated OIDC `issuer + subject` to a Vendure identity and, when assigned, one Channel. Email alone is not an identity key. |
| **PILOS tenant entitlement** | One versioned commercial access snapshot per Vendure Channel, containing effective status, plan, period start and finite `validUntil`; it does not create a separate subscription per moderator. |
| **PilosAccessSyncPlugin** | Vendure-side integration plugin responsible for durable entitlement outbox delivery, retries, reconciliation and sync administration. PILOS remains the receiver and operational access authority. |
| **BbbOrganization** | Legacy BigBlueButtonPlugin operational aggregate, historically mapped 1:1 to a Channel and owning BBB rooms, memberships, grants and scheduled sessions. It is transitional and is not the canonical tenant identity or PILOS tenant reference. |
| **BbbRoom** | Legacy BBB persistent meeting container. Existing product links and records are retained until PR7 migration; new PILOS room operations are owned by PILOS. |
| **BbbScheduledSession** | Legacy BBB planned occurrence in a room with a start time, end time, price and capacity. Existing product/session links remain until their PILOS replacement and marketplace consumers are migrated. |
| **BbbMeeting** | Legacy Vendure-managed runtime BBB instance. Meeting operations are targeted to move to PILOS; historical records are retained during retirement. |
| **BbbOrganizationMembership** | Internal moderator/staff access to an organization. Roles: `org_admin`, `moderator`, `staff`. |
| **BbbEntitlement** | Participant access grant after trial or purchase. Types: `bbb_session` (session-scoped), `bbb_room` (room-scoped). The ADR-targeted access primitive. |
| **BbbEnrollment** | Legacy room-access mechanism. Being replaced by `BbbEntitlement`. |
| **BbbCapacityGrant** | Legacy BBB operational/consumption allowance. Source types: `order`, `subscription`, `internal_overhead`. Historical grant facts are retained; they do not determine the fixed monthly PILOS subscription charge under ADR-057. |
| **BbbUsageLedger** | Immutable historical BBB usage facts recording consumed meeting minutes. Retained for audit/reconciliation, but not an input to the new fixed monthly PILOS subscription price. |
| **BbbWebhookEvent** | Persisted BBB webhook event. Follows persist-before-process pattern. |
| **BbbTrialRegistration** | Records a student's registration for a free trial session. |
| **BbbProductAccess** | Maps a ProductVariant to a BbbRoom for fulfillment. |
| **Capacity Grant** | Legacy BBB prepaid/consumption allowance. It is not the billing unit for the fixed monthly PILOS subscription. |
| **Entitlement** | Access grant. The single gate for all paid content access. |
| **Marketplace** | Cross-channel discovery layer (current implementation). Platform-level Elasticsearch indices for sessions and instructors. Does not transact — discovery results link to tenant storefronts. A shared marketplace storefront (discover, register, purchase/enroll, join classes directly through Saa9vi's marketplace domain for tenants without custom domains) is a Phase 3 target, not yet implemented. |
| **Marketplace Commission** | Permanently 0% under ADR-051 (Option C). The CommissionLedger writes a $0 row per marketplace order to preserve GMV and attribution history — no commission is ever calculated, deducted, or payable. |
| **CommissionLedger** | Append-only ledger for marketplace commission rows. Always writes a row per marketplace order, even at 0% ($0-row pattern). |
| **AdWallet** | Prepaid advertising wallet per tenant. Top-up intentionally not exposed; payment-origin mechanism TBD pending R3 (one-time commerce). |
| **AdSpendLedger** | Append-only ledger for ad spend events (impression, click, conversion). |
| **Stream 1** | Tenant SaaS billing — fixed monthly subscription for Saa9vi platform services, including the tenant's PILOS access entitlement. Optional hosting and other premium services are separate commercial items. BBB usage ledgers are historical/operational records and do not vary this monthly subscription charge. |
| **Stream 2** | Marketplace attribution and GMV history. Commission is permanently 0% — the ledger preserves marketplace order history for analytics, not revenue. Controlled by `MARKETPLACE_COMMISSION_PERCENT` (must be 0; non-zero aborts boot). |
| **Stream 3** | Advertising — sponsored listings and marketplace banners. Opt-in, tenant-initiated via `AdWallet`. |
| **INV-001** | Channel = Tenant. One identity system. |
| **INV-002** | Every billing fact is an immutable ledger row. |
| **INV-003** | Vendure learner/content access is gated through Entitlement; PILOS operational access is separately gated by tenant entitlement plus moderator membership/role (INV-032). |
| **INV-004** | External webhooks and outbound PILOS entitlement events are persisted before processing/delivery. |
| **INV-008** | Business logic lives in Vendure. The storefront is a renderer. |
| **INV-009** | Marketplace indices are read projections. |
| **INV-012** | Capacity intelligence is advisory. Meetings are never blocked for capacity reasons. |
| **DL-030** | CommissionLedger $0-row pattern — always write a row per marketplace order, even at 0%. |
| **BbbPlatformCapacityPolicy** | ✅ Live (ADR-031). Platform-level BBB capacity limits controlled by Portal Admin, resolved per tenant through a 4-tier cascade (channel override → plan tier → platform default → hardcoded fallback). Denormalized onto `BbbOrganization` as write-through caches (`maxParticipantsPerMeeting`, `concurrentMeetingLimit`), applied only from Tier 1/Tier 2 so a fallback never overwrites an Admin-set value. |
| **Platform infrastructure capacity** | ✅ Live (ADR-031). BBB server load, concurrent participants and simultaneous live rooms, capped by `BbbPlatformCapacityPolicy`. These are *packaging ceilings* (how many at once) — *consumption allowances* (how much per day/period) live in `BbbCapacityGrant`, never in the policy. |
| **Academy commercial capacity** | How many customers can buy a product. Controlled by Tenant Admin via `ProductVariant.stockLevel`. |
| **Session enrollment capacity** | How many students can attend a scheduled session. Controlled by Tenant Admin via `BbbScheduledSession.maxAttendees`. |
| **INV-014** | BBB infrastructure capacity is a single mutable integer per organization (current). |
| **INV-015** | ✅ Live — see ADR-031. BBB infrastructure capacity is platform-controlled via `BbbPlatformCapacityPolicy`. |

| **ADR-057** | Vendure-owned fixed monthly tenant subscription gate for PILOS; Keycloak identity-only; PILOS owns meeting operations and enforces tenant entitlement plus membership. |
| **INV-032** | Keycloak is identity, not subscription authority; PILOS enforces tenant entitlement and membership on protected backend operations. |
