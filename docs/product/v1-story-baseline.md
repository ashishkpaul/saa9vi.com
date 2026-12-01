# Saa9vi V1 Story Baseline

**Status:** PROPOSED — product-scope review required before implementation  
**Date:** 1 December 2026  
**Authority:** ADR-059  
**Purpose:** Provide a small actor/outcome-oriented starting backlog for V1 scope review. These are candidate stories, not authorization to implement every capability.

## 1. Scope labels

- **V1 candidate:** likely foundational journey; still requires explicit scope acceptance.
- **Later:** valid product direction, not assumed to be part of initial release.
- **Open:** dependent business or product decision is unresolved.
- **Deferred:** intentionally excluded until the stated prerequisite is met.

## 2. Candidate epics

| Epic | Actor journey | Capability | Candidate outcome |
|---|---|---|---|
| E01 | Establish an academy | CAP-01, CAP-02, CAP-03 | Owner creates and securely operates one tenant workspace |
| E02 | Configure academy team | CAP-02, CAP-03 | Owner assigns administrators/trainers appropriate scoped permissions |
| E03 | Publish an offering | CAP-04, CAP-14 | Academy publishes an eligible offering through an approved storefront surface |
| E04 | Admit and teach a learner | CAP-05, CAP-06, CAP-11 | Academy explicitly admits a learner and provides the permitted learning/live-class access |
| E05 | Pay for Saa9vi platform service | CAP-07 | Owner subscribes to and renews the platform service |
| E06 | Collect tenant-client payment | CAP-08 | Tenant collects a customer payment using the tenant's own payment relationship |
| E07 | Discover and purchase from an academy | CAP-09, CAP-10 | Customer discovers an academy offering and purchases from the correct tenant |
| E08 | Operate and support the platform | CAP-15 | Operator can diagnose and reconcile platform service and external integrations |

## 3. Candidate stories

### E01 — Establish an academy

#### S-001 — Create a tenant workspace
**Capability:** CAP-01  
**Actor:** Prospective tenant owner  
**Priority:** V1 candidate

As a prospective academy owner, I want to register an academy workspace so that my academy's business data is isolated from other academies.

Acceptance criteria:
- A successful onboarding creates exactly one tenant Channel under the accepted tenant policy.
- The owner is associated with the correct tenant and can access only authorized tenant operations.
- Client-supplied Channel identifiers do not determine tenant ownership.
- Failure leaves no partially provisioned tenant/owner relationship that cannot be reconciled.
- Cross-tenant Admin and Shop API tests prove isolation.

#### S-002 — Configure academy identity
**Capability:** CAP-02  
**Actor:** Tenant owner  
**Priority:** V1 candidate

As a tenant owner, I want to configure the academy's public and operational profile so that learners can identify the academy.

Acceptance criteria:
- The owner can create/update only the academy profile belonging to the active tenant.
- Vendure Channel/Seller/core fields are reused where they satisfy the requirement.
- Custom fields/entities are limited to durable academy concepts not represented by core.
- Public profile reads expose only approved fields.

### E02 — Configure academy team

#### S-003 — Assign scoped team permissions
**Capability:** CAP-02, CAP-03  
**Actor:** Tenant owner  
**Priority:** V1 candidate; identity model OPEN

As a tenant owner, I want to invite and assign academy staff so that each person can perform only the work authorized by the academy.

Acceptance criteria:
- Staff identity and membership are distinct from authentication.
- Permissions are scoped to the owning tenant and relevant domain.
- A staff member cannot access another tenant by changing IDs or API arguments.
- Owner, administrator and trainer/moderator capabilities are explicitly differentiated.
- Invitation, recovery, offboarding and identity-uniqueness behavior are tested.

Open dependency: approve whether trainers are Vendure Administrators, Customers, or a dedicated profile linked to an identity.

### E03 — Publish an offering

#### S-004 — Create and publish an academy offering
**Capability:** CAP-04, CAP-14  
**Actor:** Tenant administrator  
**Priority:** V1 candidate

As an academy administrator, I want to create an offering and publish it through an approved storefront so that prospective learners can discover it.

Acceptance criteria:
- Vendure Product and ProductVariant are used for catalogue and purchasable-offer primitives.
- Academic course state is not duplicated into Product fields.
- Product, channel assignment, price, tax and publication are controlled through Vendure-supported APIs.
- Productless internal teaching activities are not exposed as purchasable catalogue items.
- Publication and purchase eligibility are distinct and tested.

Open dependency: accept the exact course/product relationship and V1 offering types before schema work.

### E04 — Admit and teach a learner

#### S-005 — Record learner interest
**Capability:** CAP-05  
**Actor:** Prospective learner  
**Priority:** V1 candidate; identity/consent OPEN

As a prospective learner, I want to express interest in an academy offering so that the academy can contact me.

Acceptance criteria:
- Interest submission does not create an enrollment or course access grant.
- The submission records the academy/tenant context server-side.
- Abuse protection, consent and identity matching follow an approved policy.
- The academy can review and disposition its own enquiries only.

#### S-006 — Admit a learner to a course
**Capability:** CAP-05  
**Actor:** Authorized academy trainer/administrator  
**Priority:** V1 candidate

As an authorized trainer or administrator, I want to admit a learner to a course so that academic participation is an explicit academy decision.

Acceptance criteria:
- Admission is authorized against the learner, course and tenant.
- Academy membership and course enrollment are distinct.
- Payment, enquiry, course visibility or live-room access does not independently create admission.
- Admission transitions are audited and invalid state transitions are rejected.
- Cross-tenant admission attempts are denied.

#### S-007 — Schedule and conduct a live class
**Capability:** CAP-06  
**Actor:** Authorized trainer/moderator and admitted learner  
**Priority:** V1 candidate; details governed by ADR-058

As an authorized trainer, I want to schedule and conduct a class so that learners can attend through the academy's live classroom service.

Acceptance criteria:
- Vendure-native BigBlueButtonPlugin remains the classroom operations authority under ADR-058.
- Room/session/meeting ownership is tenant-scoped.
- Trainer/moderator authorization is distinct from learner join authorization.
- New meetings enforce the approved subscription and room entitlements before queueing and in the worker.
- Existing running meetings and historical records follow the accepted cutover/retention policy.
- No PILOS or Keycloak production dependency is introduced.
- Provider failure, duplicate start, webhook replay and meeting reconciliation are tested.

Open dependency: fixed subscription plan, classroom limits, grace and pause behavior must be approved before their dependent policy is hardcoded.

### E05 — Pay for Saa9vi platform service

#### S-008 — Subscribe to Saa9vi
**Capability:** CAP-07  
**Actor:** Tenant owner  
**Priority:** V1 candidate

As a tenant owner, I want to subscribe to the Saa9vi platform service so that my academy can use the included platform capabilities.

Acceptance criteria:
- Tenant-to-Saa9vi billing is distinct from tenant-client collections.
- Subscription state is authoritative in one platform billing domain.
- Payment-provider events are authenticated, persisted before processing, idempotent and reconciled.
- Owner access to renewal and billing remains available when paid classroom access is restricted.
- Invoice, tax, plan price and retry/grace behavior follow separately approved commercial policy.

Open dependency: price, GST invoice issuer, payment schedule, number of billing cycles, dunning and service grace policy.

### E06 — Collect tenant-client payment

#### S-009 — Configure tenant payment collection
**Capability:** CAP-08  
**Actor:** Tenant owner/administrator  
**Priority:** V1 candidate; provider detail requires verification

As a tenant owner, I want to configure my academy's payment account so that customer payments are paid to my academy.

Acceptance criteria:
- Tenant credentials are encrypted and never exposed in GraphQL responses or logs.
- The active tenant Channel determines the payment account; browser input cannot select another tenant's account.
- Platform service billing credentials cannot be substituted for tenant collection credentials.
- Credential rotation, disablement and access audit are covered by tests.

#### S-010 — Verify and reconcile a customer payment
**Capability:** CAP-08  
**Actor:** Tenant customer and tenant administrator  
**Priority:** V1 candidate; end-to-end provider acceptance OPEN

As a customer, I want to pay an academy and receive a truthful payment result so that the academy can fulfil the agreed offering.

Acceptance criteria:
- Provider order creation or browser redirect alone is not treated as settlement.
- Verified provider evidence or explicitly labeled offline evidence determines the payment result.
- Webhook ingress is durable, authenticated, idempotent and recoverable.
- Tenant remains seller and payee; Saa9vi commission remains 0% under the current product baseline.
- Payment cannot create initial academic admission by itself.

### E07 — Discover and purchase from an academy

#### S-011 — Discover eligible academy offerings
**Capability:** CAP-09  
**Actor:** Marketplace customer  
**Priority:** Later unless V1 scope explicitly includes marketplace

As a customer, I want to discover eligible offerings across academies so that I can find a suitable academy.

Acceptance criteria:
- Search is a read projection and respects tenant publication and eligibility.
- Search results do not determine authoritative price, stock, ownership or payment recipient.
- Tenant source data remains authoritative.
- Cross-tenant projection updates are observable and recoverable.

#### S-012 — Purchase from one academy
**Capability:** CAP-10  
**Actor:** Marketplace customer  
**Priority:** Later; ADR-055 remains proposed

As a marketplace customer, I want to purchase offerings from one academy in an order so that seller, order and payment ownership remain unambiguous.

Acceptance criteria:
- The server resolves the owning tenant Channel.
- Initial cart/order contains offerings from one tenant only.
- Seller, payee, order ownership, payment account and product eligibility are revalidated at checkout.
- Attribution records discovery origin but cannot select tenant or payee.
- Mixed-tenant cart behavior is explicitly rejected or separately designed.

Open dependency: accept ADR-055 and its product/payment/fulfilment boundaries before implementation.

### E08 — Operate and support the platform

#### S-013 — Reconcile external service events
**Capability:** CAP-15  
**Actor:** Saa9vi operator  
**Priority:** V1 platform requirement

As a platform operator, I want to inspect and reconcile payment and classroom integration events so that transient failures do not silently corrupt tenant service state.

Acceptance criteria:
- External events are persisted before asynchronous handling.
- Duplicate and out-of-order events are safe.
- Retry operations are bounded, authorized and auditable.
- Local delivery success is not represented as remote state persistence without receiver confirmation.
- Operator views expose correlation IDs and safe diagnostic state without secrets.

## 4. Explicitly not assumed to be V1

Unless the V1 scope review says otherwise, do not start implementation for:
- custom CMS/page builder;
- reviews and ratings;
- advertising and paid visibility;
- advanced marketplace checkout;
- physical inventory, shipping and returns;
- complex course bundles and multi-target fulfilment;
- extensive analytics, load simulation and advanced operator dashboards;
- custom SSO or a Keycloak dependency;
- PILOS runtime or entitlement synchronization.

These are not rejected product ideas. They are excluded from the initial implementation baseline until their value, dependencies and cost are approved.

## 5. Story admission rule

A story is ready for implementation only when:
- its V1/Later/Deferred scope is approved;
- all business rules required by the story are decided;
- its domain owner and tenant boundary are named;
- the Vendure core-vs-custom API decision is recorded;
- its data/migration impact is reviewed;
- acceptance and denial/failure tests are defined;
- no unapproved numeric, financial or entitlement default is embedded.

