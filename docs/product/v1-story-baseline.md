# Saa9vi V1 Story Baseline

**Status:** PROPOSED — scope and commercial policy review required before implementation  
**Date:** 1 December 2026  
**Authority:** ADR-059  
**Product boundary:** Saa9vi is a Vendure-based multi-tenant seller platform with BBB meeting operations and usage billing. It is not an LMS.

## 1. Scope labels

- **V1 candidate:** required for the first release, subject to scope approval.
- **Open:** depends on an unresolved business or technical contract.
- **Later:** useful, but not required for the initial release.
- **Excluded:** explicitly outside the current product boundary.

## 2. Candidate epics

| Epic | Actor journey | Capability | Candidate outcome |
|---|---|---|---|
| E01 | Become a seller | CAP-01, CAP-02, CAP-03 | Seller obtains one isolated Vendure tenant workspace |
| E02 | Publish a digital offering | CAP-04, CAP-09, CAP-10 | Tenant publishes a digital Product and makes it discoverable |
| E03 | Capture and follow up a lead | CAP-05 | Student interest is stored and tenant admin receives an email |
| E04 | Conduct BBB meetings | CAP-03, CAP-06 | Authorized moderators run tenant-owned rooms and meetings |
| E05 | Subscribe and pay for BBB service | CAP-07, CAP-08 | Tenant pays a monthly charge based on an approved room-capacity and attendee-usage policy |
| E06 | Operate and reconcile | CAP-11 | Operator can reconcile meeting usage, billing and notification delivery |

## 3. Candidate stories

### E01 — Become a seller

#### S-001 — Create a tenant workspace
**Capability:** CAP-01  
**Actor:** Prospective tenant owner

As a prospective seller, I want a tenant workspace so that my seller identity, Products, enquiries, moderators, rooms and meetings are isolated from other tenants.

Acceptance criteria:
- One Vendure Channel represents the tenant.
- The tenant has the correct Seller relationship and owner access.
- Tenant context is derived from trusted server-side request context.
- Cross-tenant access is denied through Admin and relevant Shop API paths.
- Failure during onboarding is recoverable and does not leave an unowned partial tenant.

#### S-002 — Manage seller profile and authorized staff
**Capability:** CAP-02, CAP-03  
**Actor:** Tenant owner/admin

As a tenant owner, I want to manage seller details and authorize moderators so that the right people can publish listings and operate meetings.

Acceptance criteria:
- Seller/profile and standard administrator management reuse Vendure core where possible.
- Moderator access is an explicit grant and is separate from tenant ownership.
- Staff can only administer resources within their authorized tenant.
- Offboarding/revocation blocks new room and meeting operations while preserving meeting history.
- Do not add academic instructor/faculty management or course enrollment.

### E02 — Publish digital offerings

#### S-003 — Publish a digital Product
**Capability:** CAP-04  
**Actor:** Tenant administrator

As a tenant administrator, I want to publish a digital Product in Vendure so that prospective students can understand the offering and express interest.

Acceptance criteria:
- Product and Channel publication use Vendure's standard catalogue model.
- The offering may be enquiry-led and does not need to be purchasable.
- The storefront displays product details and an "Express interest" action.
- Product publication does not create a course, enrollment, order or meeting entitlement.
- The product remains owned by its tenant Channel.

Open dependency: confirm the exact Vendure configuration and storefront rendering contract for a non-purchasable/enquiry-only Product before implementation.

### E03 — Capture and follow up a lead

#### S-004 — Submit an expression of interest
**Capability:** CAP-05  
**Actor:** Prospective student

As a prospective student, I want to express interest in a published Product so that the owning seller can contact me.

Acceptance criteria:
- The enquiry references a valid published Product.
- The server derives the owning Channel and recipient; submitted tenant IDs and email recipients are ignored as authority.
- The enquiry is persisted before notification.
- Duplicate submissions are handled with an approved idempotency/abuse policy.
- The enquiry records minimum necessary contact details and consent/communication context.
- Submission creates no account, order, payment, enrollment or BBB access.

Open dependency: final fields, consent language, anonymous/authenticated submission, anti-spam controls and retention policy.

#### S-005 — Notify tenant admin asynchronously
**Capability:** CAP-05  
**Actor:** Tenant administrator

As the owner of a published digital Product, I want an email when a prospective student expresses interest so that I can follow up promptly.

Acceptance criteria:
- A domain event is emitted only after the enquiry transaction commits.
- An asynchronous event handler/job sends the notification to the tenant's configured notification address.
- Email failure does not roll back or lose the enquiry.
- Retries are bounded and observable; duplicate event delivery does not duplicate the enquiry.
- Notification recipient is resolved from the Product's owning Channel and tenant configuration.
- Logs do not expose unnecessary student personal data.
- The tenant admin can retrieve the lead from a tenant-scoped view or approved notification link.

#### S-006 — Review and update lead follow-up
**Capability:** CAP-05  
**Actor:** Tenant administrator  
**Priority:** V1 candidate; exact workflow open

As a tenant administrator, I want to view enquiries for my Products and record whether I have followed up so that prospective students are not missed.

Acceptance criteria:
- Tenant sees only enquiries for its own Products.
- Lead status is operational follow-up state only (for example, NEW, CONTACTED, CLOSED) and is not an academic enrollment status.
- Only authorized tenant staff can view/update the lead.
- Changes are audited where required.
- The workflow does not create an LMS record or imply admission.

### E04 — Conduct BBB meetings

#### S-007 — Configure room capacity
**Capability:** CAP-06, CAP-07  
**Actor:** Tenant owner/admin

As a tenant owner, I want to create or configure rooms within my subscribed capacity tier so that the meeting room can support the number of participants I need.

Acceptance criteria:
- The tenant's subscribed plan defines the permitted room/participant capacity.
- Server-side validation prevents creating/configuring a room above the tenant's allowed capacity.
- Infrastructure-wide BBB limits and tenant commercial capacity limits are not conflated.
- Downgrade/upgrade behavior is explicit and does not delete historical meetings or attendee records.
- Exact capacities, concurrency and overage rules remain unimplemented until approved in the pricing ADR.

#### S-008 — Start and operate a meeting
**Capability:** CAP-03, CAP-06  
**Actor:** Authorized moderator and attendees

As an authorized moderator, I want to start a meeting in a tenant-owned room so that participants can join a live session.

Acceptance criteria:
- Meeting and room belong to the same tenant organization.
- Moderator permission and attendee meeting access are distinct.
- Subscription and room-capacity entitlement are checked before enqueue and again in the worker.
- Attendee join/leave facts are recorded with stable identities or privacy-safe participant keys as approved.
- Reconnects, overlapping intervals and repeated webhooks do not inflate attendee usage.
- Existing meetings and history follow approved retention behavior.
- No LMS enrollment or learning-content access check is introduced.

### E05 — Subscribe and pay for BBB service

#### S-009 — Select a room-capacity plan
**Capability:** CAP-07  
**Actor:** Tenant owner

As a tenant owner, I want to select a monthly plan based on the room capacity my academy requires so that I know the maximum participant capacity available to my tenant.

Acceptance criteria:
- Plans define capacity dimensions and any approved included usage/concurrency constraints.
- A tenant cannot use a room capacity beyond its effective plan entitlement.
- Upgrades/downgrades take effect according to an explicit proration/effective-date policy.
- No plan prices or numerical limits are hardcoded before commercial approval.

Open dependency: exact capacity tiers, included attendee allowance, plan effective dates, proration, grace and downgrade treatment.

#### S-010 — Calculate monthly attendee usage
**Capability:** CAP-06, CAP-07  
**Actor:** Saa9vi billing service/operator

As Saa9vi, I want monthly attendee usage calculated from persisted meeting attendance facts so that the tenant's usage charge can be explained and audited.

Acceptance criteria:
- Meter definition distinguishes attendee-time from meeting wall-clock time.
- Billable attendee classes are explicitly defined (moderators, students, guests, bots, test participants).
- Raw attendance intervals are immutable; corrections are append-only adjustments with reason and provenance.
- Duplicate/replayed events and reconnects are idempotent.
- The billing period, tenant, room, meeting, attendee interval, tier, allowance, rate and rounding provenance can be reconstructed.
- Usage totals are deterministic and independently testable against raw intervals.

Open dependency: unit of measure, rounding, included allowance, minimums, caps, overage rate and treatment of incomplete meetings.

#### S-011 — Generate and collect the monthly Saa9vi invoice
**Capability:** CAP-07, CAP-08  
**Actor:** Tenant owner and Saa9vi

As a tenant owner, I want a transparent monthly bill for BBB service so that I can understand and pay the subscription and attendee-usage charges.

Acceptance criteria:
- Invoice separates any base subscription/plan fee, included allowance and attendee-usage overage according to the approved commercial formula.
- Invoice lines trace to the tenant's capacity plan and immutable monthly usage aggregate.
- Provider payment status is confirmed from trusted provider evidence, not browser redirects.
- Webhooks are authenticated, persisted before processing, idempotent and reconciled.
- Failed payment and grace/restriction behavior follow the approved operating policy.
- Tenant retains access to billing and renewal even if new meeting starts are restricted.

Open dependency: whether the invoice is base + included allowance + overage or pure usage under a minimum plan fee; tax/GST treatment; invoice issuer; payment cadence; dunning and suspension rules.

### E06 — Operate and reconcile

#### S-012 — Reconcile usage, billing and notifications
**Capability:** CAP-11  
**Actor:** Saa9vi operator

As a platform operator, I want visibility into usage ingestion, invoice calculations and email delivery so that failures can be diagnosed and corrected without corrupting tenant history.

Acceptance criteria:
- Operators can inspect event/job status and safe correlation IDs.
- Duplicate, stale and failed event processing is observable.
- Usage aggregate can be reconciled against immutable attendance facts.
- Invoice corrections are auditable and do not rewrite historical facts.
- Email failures can be retried without resubmitting the student's interest form.
- No secret, meeting password or unnecessary personal data appears in logs.

## 4. Explicit exclusions

Do not implement these as part of this product baseline:
- LearningCourse or equivalent academic-course aggregate;
- lessons, modules, curriculum, assignments, quizzes or learning-content authoring;
- CourseEnrollment, CourseAccessGrant, learner progression or academic admission;
- student LMS accounts solely to express interest;
- course-to-Product fulfillment or Product-to-BBB entitlement mapping;
- tenant-client paid checkout, tenant Razorpay credentials, or commission settlement without a separate approved requirement;
- advanced marketplace monetization, physical fulfilment, CMS/page builder, reviews or advertising unless added to V1 scope explicitly.

## 5. Story admission rule

A story is ready only when:
- V1 scope is approved;
- all required business decisions are accepted;
- owner, tenant boundary and data authority are clear;
- Vendure core-vs-custom behavior is documented;
- data retention/privacy and migration implications are reviewed;
- normal, denial, retry, replay and failure acceptance tests are specified;
- no unapproved prices, rates, numeric plan limits, rounding or grace defaults are embedded.
