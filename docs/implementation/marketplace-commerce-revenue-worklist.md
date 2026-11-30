# Marketplace Commerce & Revenue — Implementation Worklist

**Status:** Proposed worklist based on ADR-055  
**Baseline:** repository `main` at `fd83295c5d41c858ae8287074a43a2631c2ddb80` (PR15 story decomposition); MCR-1.3 backend slice merged in PR #19 and test-harness fixes merged in PR #20  
**Purpose:** Sequence future engineering work without reimplementing existing foundations. Re-inspect source and the active branch before every implementation slice.

## Mandatory rules

1. Inspect current Git branch, worktree, source and canonical documentation before coding. Confirm each task is still open.
2. Maintain INV-001: Channel = Tenant. Do not add a redundant `tenantId`.
3. Business data mutations use Vendure Shop/Admin GraphQL APIs; no direct SQL `INSERT`/`UPDATE`/`DELETE`.
4. Schema changes only through Vendure CLI migrations (`npx vendure migrate`).
5. Preserve INV-002 immutable billing facts and INV-004 persist-before-process webhook handling.
6. Keep Flow A and Flow B separate.
7. Do not use the Vendure default channel as checkout channel for tenant-owned products.
8. Initial cart/order is restricted to one tenant; do not add cross-tenant line items to one Vendure Order.
9. Do not claim a task complete without tests and a clearly stated runtime evidence boundary.

## Phase 0 — Contract and security design

### MCR-0.1 — Payment ownership and order provenance (P0)
- [x] Implement server-side owner resolution from persisted `BbbScheduledSession` → owning organization → Vendure Channel; reject the default Channel.
- [x] Verify Product and ProductVariant Channel assignments and the Product `bbbSessionId` back-reference.
- [x] Keep signed `marketplaceRef` as provenance only; checkout verifies it against the persisted Channel ID and exact session variant, never as payee authority.
- [x] Implement the initial provider scope as tenant Razorpay only; intersect Vendure's eligible payment-method quote with an enabled PaymentMethod assigned to the owner Channel and using `tenant-razorpay`.
- [x] Enforce one non-default tenant Channel per order; Flow A `platform-service` carts are rejected and Flow B `paymentPurpose=tenant-client` is stamped server-side.
- [ ] Reconcile/accept ADR-051, ADR-054 and ADR-055 across the full product/glossary/platform-story contract.
- [x] Focused checkout service tests (18/18), `npm run codegen`, `npm run build`, and commission E2E (7/7) passed after PR #20.
- [ ] Re-run marketplace projection E2E after registering `PaymentsPlugin`; the latest run reaches tenant registration but fails because `ManageTenantPaymentAccount` is not registered in the test VendureConfig. Complete the full two-tenant Shop API E2E separately.

### MCR-0.2 — Product and commercial taxonomy (P0)
- [ ] Audit Product/ProductVariant custom fields, `BbbScheduledSession.productVariantId`, `LearningCourse`, `CourseEnrollment`, `BbbProductAccess` and fulfilment handlers.
- [ ] Specify product type, billing model and fulfilment model independently.
- [ ] Define product variant mappings to course, session, service and physical fulfilment.
- [ ] Define compatibility rules: physical goods need inventory/shipping readiness; digital session access needs a valid session/resource link.
- [ ] Reuse existing fields/entities where sufficient; add fields only after proof of a gap and a CLI migration plan.
- [ ] Acceptance: every sellable product is classifiable without conflicting payment or fulfilment behavior.

### MCR-0.3 — Customer identity and channel handoff (P0)
- [x] Reject guest checkout in the service even though the entry resolver is reachable on the public Shop API.
- [x] Re-scope the authenticated context using the server-resolved Channel and require an existing Customer assigned to that Channel through `CustomerService.findOneByUserId(ctx, userId, true)`.
- [x] Do not rely on `TenantChannelAssignmentStrategy` as API authorization; do not auto-create a Customer or learner membership.
- [x] Verify the loaded active Order belongs to the authenticated user and exactly one non-default tenant Channel; reject foreign-tenant line items.
- [x] Keep payment purchase separate from academic admission/enrollment/entitlements; this checkout mutation grants no learning access.
- [ ] Same-email multi-Channel, suspension/leave/revoke and channel-switching tests plus storefront login/admission UX E2E remain pending.

## Phase 1 — Complete one-time tenant payments (Flow B)

### MCR-1.1 — Complete tenant one-time payment settlement (Flow B) (P0)

**Engineering-story mapping:** [CAP-08-S01 — tenant settlement](integration-gaps-worklist.md#G-1--complete-tenant-razorpay-flow-b-settlement) and [CAP-08-S02 — order/customer ownership](integration-gaps-worklist.md#G-2--prove-or-enforce-tenant-checkout-order-ownership). The Integration Gaps Worklist owns their detailed criteria and status; do not duplicate them here.

**Canonical source-level implementation tasks:** [Integration G-1 — tenant Razorpay settlement](integration-gaps-worklist.md#G-1--complete-tenant-razorpay-flow-b-settlement) and [G-2 — order-customer ownership](integration-gaps-worklist.md#G-2--prove-or-enforce-tenant-checkout-order-ownership). Keep detailed handler/security acceptance criteria in those tasks; do not maintain a second checklist here.

Commerce-programme outcome:
- Tenant checkout resolves credentials only from the trusted owning Channel.
- Vendure's normal PaymentMethodHandler / payment lifecycle verifies and settles the tenant order.
- Flow A platform-service payments and Flow B customer-to-tenant payments remain separate.
- Tests prove correct customer, order, amount, currency, channel and merchant account binding.

**Acceptance:** a real tenant one-time checkout settles the correct tenant-channel Vendure order through the supported Shop API. Provider-order creation alone is not completion.

### MCR-1.2 — Complete Flow B webhook and recovery lifecycle (P0)

**Engineering-story mapping:** [CAP-08-S03 — durable webhook and recovery](integration-gaps-worklist.md#G-3--implement-tenant-flow-b-webhookrecovery-lifecycle). The Integration Gaps Worklist owns its detailed criteria/status; do not duplicate them here.

**Canonical source-level implementation task:** [Integration G-3 — tenant Flow B webhook/recovery](integration-gaps-worklist.md#G-3--implement-tenant-flow-b-webhookrecovery-lifecycle). The detailed signature, inbox, idempotency and reconciliation criteria live there; do not duplicate them here.

Commerce-programme outcome:
- Tenant payment state converges from verified provider facts, not browser return state.
- Tenant webhook events are durably recorded before processing and are reconciled idempotently.
- Failures, delayed events and retries do not settle another tenant's order.

**Acceptance:** the tenant payment lifecycle recovers correctly from valid, invalid, duplicate, delayed and replayed provider events, with operator-visible reconciliation.

### MCR-1.3 — Marketplace tenant-channel checkout (P0)

**Engineering story:** `CAP-10-S01`

| Field | Value |
|---|---|
| Primary capability | CAP-10 — Marketplace tenant-channel checkout |
| Related capabilities | CAP-04, CAP-08, CAP-09 |
| Actor / beneficiary | Marketplace customer and tenant |
| Priority / status | P0 / IN_PROGRESS |
| Owner | Unassigned |
| Updated | 2026-11-30 |
| Source baseline | Documentation: `main@fd83295c5d41c858ae8287074a43a2631c2ddb80`; current evidence boundary is stated below. |
| Binding decisions | INV-001; INV-002; INV-004; ADR-051/ADR-054 ACCEPTED; ADR-055 PROPOSED |
| Dependencies | BLOCKING: CAP-08-S01, CAP-08-S02, CAP-08-S03; MCR-0.1/MCR-0.3 E2E; tenant-route/trust checks |

**Outcome:** As a marketplace customer, I want to buy a tenant's offering from the shared marketplace while that tenant remains seller and payee, so that the order and payment remain in the owning Channel.

**Scope:** Current backend scope is public BBB sessions with a valid ProductVariant mapping. Complete the storefront/Shop API payment sequence and prove one tenant per initial cart/order. Generic products, guest checkout, cross-tenant parent carts and automatic learner admission are excluded.

**Acceptance criteria**
- **AC-01:** Given a marketplace listing, when checkout starts, then the server resolves seller, Channel and variant from persisted data; browser-supplied claims cannot choose payee or order owner.
- **AC-02:** Given an authenticated buyer with a valid Customer association in the owning Channel, when the cart is prepared, then Vendure operates in that Channel, reprices from catalogue data, returns only eligible tenant payment methods and stamps `paymentPurpose=tenant-client`.
- **AC-03:** Given the prepared tenant cart, when the storefront completes provider-order creation, `addPaymentToOrder` and confirmation, then the correct tenant-owned order settles with 0% Saa9vi commission.
- **AC-04:** Given foreign-Channel identities/items, invalid attribution or cross-tenant cart content, when checkout is attempted, then it is rejected without exposing another tenant's order.
- **AC-05:** Given successful checkout but no separate academic admission/fulfilment decision, then checkout alone creates no course admission or learner entitlement.

**Verification:** The worklist records 18/18 focused service tests, codegen/build and 7/7 commission E2E after PR #20. Marketplace projection E2E with `PaymentsPlugin`, full two-tenant Shop API E2E, storefront journey and provider Test Mode remain NOT VERIFIED.

- [x] Add `createMarketplaceSessionCheckout(sessionId, marketplaceRef?)` backed by a dedicated Checkout service/resolver; this first cut intentionally supports only public BBB sessions with a valid variant mapping.
- [x] Retrieve/validate seller, current listing state, Commercial Entitlement, Channel and Product/Variant mapping from persisted data; ignore any browser-supplied seller/channel/variant claim.
- [x] Use `RequestContext.copy(ownerChannel)`, target-Channel Customer validation and Vendure `ActiveOrderService.getActiveOrder` to establish/retrieve the authenticated buyer's target-Channel cart.
- [x] Reprice with Vendure `OrderService.addItemToOrder`; do not use the Elasticsearch price snapshot as checkout authority.
- [x] Return only eligible tenant Razorpay PaymentMethod codes and the public Channel token needed for subsequent Shop API routing; no secrets are returned.
- [x] Preserve valid attribution and set `paymentPurpose=tenant-client`; this mutation prepares the cart and does not itself create/capture a provider payment.
- [ ] Complete the storefront sequence (shipping/address as applicable, tenant Razorpay provider order, `addPaymentToOrder`, confirmation) and real two-tenant Shop API E2E verification.
- [x] Focused checkout service unit tests (18/18), `npm run codegen`, `npm run build`, and commission E2E (7/7) passed after PR #20.
- [ ] Re-run `npm run test:e2e:marketplace` after adding `PaymentsPlugin` so its `ManageTenantPaymentAccount` custom permission is registered in the test VendureConfig.
- [ ] Full two-tenant Shop API E2E (including same-email identities, cart isolation and channel switching) remains pending.

### MCR-1.4 — Tenant custom-domain storefront parity (P1)
- [ ] Ensure marketplace and custom-domain storefront share the same product/variant, price, stock, tenant order and payment source of truth.
- [ ] Verify tenant gateway resolution from channel context.
- [ ] Verify channel-aware auth/session/cache tags.
- [ ] Ensure custom-domain hosting is not required for marketplace listing or checkout.
- [ ] Acceptance: orders from either surface reconcile against the same tenant commerce domain, without duplicate catalogue records.

## Phase 2 — Learner subscriptions and digital fulfilment

> **Design contract:** [Learner Commerce Domain Contract](../architecture/learner-commerce-domain-contract.md) is the review proposal for MCR-2.1 and MCR-2.2. **Business sequence: interest → admin contact/call → learner agreement on joining time → trainer-controlled zero-cost admission → optional tenant-directed collection later.** Interest submission triggers an email to the owning tenant admin but does not enroll the learner or grant access. Only an authorized trainer/admin disposition invokes the existing invite/enroll workflow. Paid continuation remains optional; collection can use the tenant PG or an external/manual method with distinct provenance. The checklist remains open pending policy agreement; do not add entities, API fields or migrations until the decisions are accepted.

### MCR-2.1 — Learner-to-tenant recurring lifecycle (P0)

**Engineering story:** `CAP-08-S04`

| Field | Value |
|---|---|
| Primary capability | CAP-08 — Tenant-client payment collection |
| Related capabilities | CAP-11 |
| Actor / beneficiary | Tenant administrator and learner/customer |
| Priority / status | P0 / PROPOSED |
| Owner | Unassigned |
| Updated | 2026-11-30 |
| Source baseline | Documentation: `main@fd83295c5d41c858ae8287074a43a2631c2ddb80`; current evidence boundary is stated below. |
| Binding decisions | ADR-051 ACCEPTED for per-tenant payment ownership; ADR-054 ACCEPTED for one-time Flow B; ADR-055 PROPOSED; Learner Commerce Domain Contract PROPOSED |
| Dependencies | BLOCKING before implementation: accept recurring/fixed-term semantics, account ownership, identity scope, paid-period/grace/dunning/cancellation/refund and reconciliation policy; do not reuse OrganizationSubscription |

**Outcome:** As a tenant administrator, I want learner billing represented separately from the tenant's Saa9vi subscription, so that tenant-owned recurring/fixed-term payments and time-bounded learner access are managed correctly.

**Scope:** Design a separate Channel-scoped learner billing context for customer, course/service, offer, amount/currency, provider references, paid periods, attempts and lifecycle status. Excludes tenant `OrganizationSubscription`, initial academic admission and implementation before policy acceptance.

**Acceptance criteria**
- **AC-01:** Given a tenant learner offer, when the billing contract is defined, then it captures Channel, learner/customer, course/service, amount/currency, billing interval or fixed term, provider reference, paid period and status.
- **AC-02:** Given provider events, when billing state changes, then billing facts are append-only and webhook receipts are persisted before processing with duplicate/out-of-order handling.
- **AC-03:** Given renewal, failure, grace, cancellation, refund/chargeback or expiry, when lifecycle state is applied, then paid period and access effects are explicit, bounded and tenant-scoped.
- **AC-04:** Given a tenant platform subscription exists, when learner billing is created, then `OrganizationSubscription` is not reused as the learner subscription.

**Verification / readiness:** Decision and architecture review first. No entity, API field, migration or provider integration is authorized by this proposed story. Design acceptance is NOT RUN.

- [ ] Keep `OrganizationSubscription` for tenant-to-Saa9vi only.
- [ ] Design a separate channel-scoped learner subscription bounded context.
- [ ] Model customer, course/service, plan, amount/currency, billing interval or fixed term, provider refs, paid period and status.
- [ ] Support initial authorization, provider-confirmed activation, renewals, payment attempts, failure, dunning, grace, cancellation and expiry.
- [ ] Keep billing attempt facts append-only and webhook inbox unique/persist-first.
- [ ] Define provider account ownership and tenant admin reconciliation controls.
- [ ] Acceptance: tests cover tenant isolation, duplicate/out-of-order webhooks, renewal, failure, recovery, cancellation and expiry.

### MCR-2.2 — Course enrollment and entitlement convergence (P0)

**Engineering-story decomposition:** MCR-2.2 remains the parent worklist reference and is split into two independently reviewable outcomes. Academic admission and commercial access issuance must not be collapsed into one state machine.

#### CAP-05-S01 — Capture learner interest and apply trainer-controlled admission

**Engineering story:** `CAP-05-S01`

| Field | Value |
|---|---|
| Primary capability | CAP-05 — Learner enquiry, admission and enrollment |
| Related capabilities | CAP-02, CAP-03, CAP-06 |
| Actor / beneficiary | Learner and tenant administrator/instructor |
| Priority / status | P0 / PROPOSED |
| Owner | Unassigned |
| Updated | 2026-11-30 |
| Source baseline | Documentation: `main@fd83295c5d41c858ae8287074a43a2631c2ddb80`; current evidence boundary is stated below. |
| Binding decisions | INV-001; ADR-053; ADR-055 PROPOSED; Learner Commerce Domain Contract PROPOSED |
| Dependencies | BLOCKING before implementation: accept enquiry lifecycle, tenant notification, trainer disposition and admission policy; inspect CourseEnrollment FSM and TenantLearnerMembership |

**Outcome:** As a learner, I want to express interest and agree joining details before an authorised trainer decides admission, so that enquiry is not mistaken for enrollment or access.

**Acceptance criteria**
- **AC-01:** Given learner interest is submitted, when accepted, then a tenant-scoped enquiry/event is durably saved before retryable notification is attempted.
- **AC-02:** Given notification, contact/call, agreed joining time or active academy membership without trainer disposition, then no CourseEnrollment or course/BBB access is created.
- **AC-03:** Given an authorised trainer/admin records an explicit disposition, when it is invite/enroll, follow-up, waitlist or decline, then only the permitted transition invokes the existing invitation/enrollment workflow and preserves academy-membership checks.
- **AC-04:** Given another tenant context, when an enquiry is read or changed, then tenant isolation rejects access.

**Verification / readiness:** Review current FSM; test tenant isolation, notification retry/idempotency and all disposition outcomes. Policy and implementation acceptance are NOT RUN.

#### CAP-11-S01 — Converge eligible admission and commercial facts into bounded course access

**Engineering story:** `CAP-11-S01`

| Field | Value |
|---|---|
| Primary capability | CAP-11 — Digital fulfilment and learner access |
| Related capabilities | CAP-05, CAP-06, CAP-08 |
| Actor / beneficiary | Enrolled learner and tenant administrator |
| Priority / status | P0 / PROPOSED |
| Owner | Unassigned |
| Updated | 2026-11-30 |
| Source baseline | Documentation: `main@fd83295c5d41c858ae8287074a43a2631c2ddb80`; current evidence boundary is stated below. |
| Binding decisions | INV-001; INV-002; ADR-055 PROPOSED; ADR-056 PROPOSED; Learner Commerce Domain Contract PROPOSED |
| Dependencies | BLOCKING: CAP-05-S01 admission contract and accepted grant provenance/expiry rules; ADR-056 Product/Variant/fulfilment decisions where catalogue purchase is in scope |

**Outcome:** As an admitted learner, I want access to reflect approved admission or verified time-bounded continuation, so that academic status remains authoritative and access expires according to policy.

**Scope:** Separate enrollment state, zero-cost admission provenance, verified paid continuation and bounded access grants. Excludes payment-created initial admission, indefinite access, PILOS moderator membership and unresolved Product/Variant or digital-shipping changes.

**Acceptance criteria**
- **AC-01:** Given no authorised trainer admission has established eligible course enrollment, when payment is authorized or settled, then it does not create initial academic admission.
- **AC-02:** Given a learner is already `ENROLLED` with required ACTIVE academy membership, when verified payment or authorised manual/offline collection extends continuation, then only the relevant tenant/course access period is extended.
- **AC-03:** Given renewal, duplicate event, refund/chargeback or paid-period expiry, when convergence runs, then grants are bounded/idempotent and `INVITED`, `SUSPENDED`, `WITHDRAWN` and `COMPLETED` are never promoted or overwritten.
- **AC-04:** Given `PaymentAuthorized` without `PaymentSettled`, foreign-Channel mapping or invalid provenance, then no paid grant is issued and the denial is auditable.
- **AC-05:** Given a learner joins a live session, then learner/course eligibility and the separate live-session authorization are independently enforced.

**Verification / readiness:** Architecture review first; later tests must cover tenant isolation, status preservation, authorization-vs-settlement, replay/idempotency, renewal, expiry and refund/chargeback. Policy and implementation acceptance are NOT RUN.

- [ ] Audit CourseEnrollment FSM and TenantLearnerMembership admission; keep enquiry/contact states outside the academic enrollment FSM. (CAP-05-S01)
- [ ] Audit BbbEntitlement and course-access contracts separately from academic enrollment state. (CAP-11-S01)
- [ ] Design learner course-interest capture and a tenant-scoped `CourseInterestSubmitted` event. (CAP-05-S01)
- [ ] Notify the responsible tenant admin by retryable/idempotent email after the enquiry is durably saved. (CAP-05-S01)
- [ ] Design admin call/contact outcome, agreed joining-session time (timezone-aware) and explicit trainer disposition (enroll, invite, follow-up, waitlist or decline). (CAP-05-S01)
- [ ] Ensure interest submission, email delivery, admin contact and learner agreement do not themselves create CourseEnrollment or grant course/BBB access. (CAP-05-S01)
- [ ] Define the authorized trainer/admin transition from accepted enquiry into the existing invite/enroll workflow, preserving current academy-membership admission checks. (CAP-05-S01)
- [ ] Keep initial zero-cost admission independent from commercial collection; only a trainer-approved disposition creates the academic enrollment. (CAP-05-S01)
- [ ] Define paid-continuation eligibility and grant convergence separately; verified or authorized manual collection may extend a commercial period but is not a prerequisite for initial admission. (CAP-11-S01)
- [ ] Define paid-period boundaries and past_due, grace, cancellation-at-period-end, immediate cancellation, refund/chargeback semantics. (CAP-11-S01)
- [ ] Extend entitlement on confirmed renewal; never issue indefinite access from a single payment. (CAP-11-S01)
- [ ] Parent acceptance: interest notification is tenant-scoped and retryable/idempotent; no enrollment/access is granted before trainer disposition; zero-cost admitted learners receive only tenant-approved initial access; paid continuation requires the corresponding verified or authorized manual collection fact; only relevant tenant resources extend and expiry revokes at policy boundary. The parent acceptance passes only when both CAP-05-S01 and CAP-11-S01 are verified.

### MCR-2.3 — Free trial and sample access (P1)
- [ ] Preserve trial as no-payment/no-mandate by default.
- [ ] Define eligibility, one-trial-per-customer/session/course, duration, capacity, sample-content scope and abuse limits.
- [ ] Fix current failure path: trial registration may succeed even if entitlement creation fails. Use transactional or durable retry/reconciliation semantics.
- [ ] Ensure trial entitlement expires at the trial/session boundary and is distinct from paid subscription access.
- [ ] Require explicit post-trial subscription selection; no automatic charge/mandate.
- [ ] Acceptance: trial creates no payment records and only bounded access; conversion requires explicit checkout and verified tenant payment.

### MCR-2.4 — Digital fulfilment (P1)
- [ ] Define an idempotent digital fulfilment boundary after verified tenant order settlement.
- [ ] Map variants to course enrollment, recorded content, BBB session/room or service booking.
- [ ] Make fulfilment idempotent per order line/resource.
- [ ] Define cancellation, refund, expiry and chargeback behavior without rewriting immutable financial facts.
- [ ] Keep digital fulfilment separate from physical shipment workflows.
- [ ] Acceptance: paid and approved free paths grant only intended digital access and can be retried safely.

## Phase 3 — Physical listing and fulfilment

### MCR-3.1 — Marketplace physical listing readiness (P1)
- [ ] Support listing destination: tenant storefront, marketplace, or both.
- [ ] Do not require a tenant custom domain for marketplace physical-product listing.
- [ ] Gate marketplace listing on opt-in, published product, active payment method, inventory policy, shipping coverage/methods, tax and return/refund information.
- [ ] Keep marketplace visibility separate from Vendure default-channel product assignment.
- [ ] Acceptance: eligible physical products appear; unready products remain hidden/unavailable without mutating tenant source products.

### MCR-3.2 — Physical order lifecycle (P1)
- [ ] Verify tenant stock locations, stock allocation, tax, shipping methods, address validation and order transitions.
- [ ] Implement/verify tenant-owned picking, packing, dispatch, delivery, cancellation, return and refund.
- [ ] Ensure marketplace and tenant storefront checkout use the same tenant order/fulfilment source of truth.
- [ ] Keep physical delivery independent of digital entitlement expiry.
- [ ] Acceptance: marketplace-originated physical orders are fulfilled by the correct tenant and traceable end to end.

### MCR-3.3 — Multi-tenant shopping behavior (P2)
- [ ] Enforce one tenant per cart/order in initial release.
- [ ] Design seller-cart UX for another tenant's product.
- [ ] Defer parent checkout/orchestration until separate orders, payment attempts, refunds, shipment and status rollups are designed.
- [ ] Acceptance: no cross-tenant line items or payment ownership in a Vendure order.

## Phase 4 — Marketplace advertising

### MCR-4.1 — Inventory and placement model (P1)
- [ ] Audit existing campaign/banner scopes and sponsored ranking before adding entities.
- [ ] Define homepage, collection, sub-collection, sponsored listing and product/course detail placements.
- [ ] Set sponsored labels, relevance, moderation, quality, max density and frequency caps.
- [ ] Define campaign period, category/geography targeting and booking rules.
- [ ] Acceptance: every visible placement maps to an approved campaign and auditable inventory slot.

### MCR-4.2 — Impression/click metering (P1)
- [ ] Define impression eligibility (e.g. viewport-visible), dedupe keys, bot filtering and click validation.
- [ ] Deduplicate/validate impression and click events before charging.
- [ ] Reconcile event charges with AdWallet and immutable AdSpendLedger.
- [ ] Start with fixed campaign periods; add CPC/CPM only after event semantics are reliable.
- [ ] Report budget, spend, impressions, clicks, CTR, conversions and balance.
- [ ] Acceptance: no charge solely because an ad was returned in an API response; ledger facts reproduce campaign spend.

### MCR-4.3 — Ads UX and platform controls (P2)
- [ ] Tenant advertiser campaign setup, creative preview, approval and spend controls.
- [ ] Platform moderation, pause/resume, creative review and slot management.
- [ ] Advertiser reporting and invoice/receipt view.
- [ ] Acceptance: campaign lifecycle from creation to final auditable spend.

## Phase 5 — Saa9vi platform monetization

### MCR-5.1 — Optional tenant-domain storefront hosting (P1)
- [ ] Keep custom-domain hosting as an optional paid capability.
- [ ] Define plan limits, domain verification, SSL, hosting/deployment, support, resource quotas and suspension/deprovisioning.
- [ ] Keep hosting entitlement separate from marketplace listing eligibility.
- [ ] Acceptance: tenants can sell through marketplace without buying custom-domain hosting; hosted domains require an eligible Saa9vi plan.

### MCR-5.2 — BBB usage and capacity packaging (P1)
- [ ] Preserve ADR-047 grant-based and metered modes; do not conflate meeting-duration and learner-minute semantics.
- [ ] Define included quota, prepaid packages, monthly plan allowance and metered overage.
- [ ] Define rates, billing period, spend limits, suspension, reconciliation and tenant reporting.
- [ ] Treat recording storage/processing and premium support as separate specified add-ons, not assumed existing charges.
- [ ] Acceptance: every amount traces to immutable usage facts and a published rate/policy.

### MCR-5.3 — Flow A platform billing and invoicing (P2)
- [ ] Itemize SaaS, ad spend, storefront hosting and BBB usage with Saa9vi as payee and correct tax/invoice treatment.
- [ ] Keep one-time and recurring Flow A lifecycles separate where provider semantics differ.
- [ ] Acceptance: tenant billing view distinguishes Saa9vi invoices from tenant-client orders.

## Phase 6 — Release gates and operations

### MCR-6.1 — End-to-end tenant commerce matrix (P0)
- [ ] Two-tenant isolation: products, customers, carts, orders, payment methods, credentials, webhooks, stock and entitlements.
- [ ] Digital: marketplace and tenant storefront checkout, one-time, recurring, fixed-term, renewal failure and expiry.
- [ ] Trial: free, bounded entitlement, no mandate, explicit conversion.
- [ ] Physical: marketplace and tenant storefront checkout, inventory, shipping, cancellation, return and refund.
- [ ] Payment: wrong merchant, amount/currency mismatch, duplicate/replayed/delayed webhook, tenant disabled after order creation.
- [ ] Ads: placement eligibility, sponsored labels, event dedupe, spend limits and immutable ledger.
- [ ] Acceptance: tests run with real PostgreSQL, Redis/BullMQ, Elasticsearch and provider test accounts where required; fallback runtime is not production evidence.

### MCR-6.2 — Production playbooks and observability (P1)
- [ ] Tenant Razorpay onboarding, webhook setup, key rotation/revocation and compromised-key response.
- [ ] Refund/chargeback, learner dunning, entitlement recovery and shipping-return playbooks.
- [ ] Payment/webhook reconciliation dashboard, retry/dead-letter handling and alerting.
- [ ] Acceptance: operator can investigate failures without direct DB mutation or secret disclosure.

## Suggested delivery order

1. MCR-0 contract/security and customer identity.
2. MCR-1 complete Flow B one-time settlement, webhooks and marketplace tenant-channel checkout.
3. MCR-2 learner subscription, digital fulfilment and trial reliability.
4. MCR-3 physical listing readiness and fulfilment.
5. MCR-4 advertising inventory and measurement.
6. MCR-5 storefront hosting and BBB commercial packaging.
7. MCR-6 end-to-end release gates and operating playbooks.

Do not start marketplace checkout UI before MCR-1.1/MCR-1.2 establishes a valid tenant-channel settlement contract. Do not ship recurring learner checkout before MCR-2.1 defines subscription and entitlement-period semantics.


## MCR checkout implementation snapshot — 17 November 2026

The implementation from `feat/marketplace-tenant-channel-checkout` was merged to `main` in PR #19 at `5c225d020214d1d05cb4cb3cfe0aaa73d2fcbed5`. It is a source-level first slice for MCR-0.1, MCR-0.3 and MCR-1.3. It does **not** change ADR-055's `PROPOSED` status and does not claim the whole marketplace checkout journey is complete.

The GraphQL mutation is `createMarketplaceSessionCheckout(sessionId, marketplaceRef)`. The response establishes the owning Channel's active cart, tenant-calculated total and eligible `tenant-razorpay` PaymentMethod codes. The storefront then continues through the normal tenant Shop API lifecycle. This mutation does not place/settle the order, grant a learner membership, create a course enrollment or issue a BBB entitlement.

No new entity/table or database migration is introduced by this slice. After PR #20, the local run recorded 18/18 focused checkout service tests, successful `npm run codegen`, a successful TypeScript build, and 7/7 commission E2E tests. The marketplace projection E2E progressed through plugin startup after `LearningPlugin` was added, but tenant registration then failed because the harness omitted `PaymentsPlugin`, which registers `ManageTenantPaymentAccount` through its configuration hook. The current follow-up adds `PaymentsPlugin` to match production plugin registration; the marketplace E2E must be rerun before verification is complete. The full two-tenant Shop API E2E, storefront sequence and provider-level verification remain open. The G-3 `TenantPaymentWebhookEvent` CLI migration remains an independent Flow B release prerequisite.
