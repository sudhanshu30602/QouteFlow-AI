# QuoteFlow AI --- Master Project Specification

## Shared source of truth for Claude, frontend, backend, AI, QA, and deployment

> **Purpose:** This file is the common project brief. Keep it in the
> repository root as `PROJECT_MASTER.md` and give the same file to
> Claude in every frontend and backend workspace. Claude must read it
> before planning or changing code.
>
> **Project:** QuoteFlow AI --- RFQ & Sales Automation Platform\
> **Document role:** Product requirements + feature catalogue +
> implementation contract\
> **Status:** Living specification. Update this file when an approved
> product decision changes.

------------------------------------------------------------------------

# 1. Product vision

Build a production-minded B2B platform that helps companies receive,
understand, process, quote, approve, and track customer Requests for
Quotation (RFQs), while helping sales teams respond faster and more
consistently.

QuoteFlow AI should turn a fragmented, manual RFQ-to-quotation process
into a traceable workflow:

**RFQ received → data extracted → RFQ reviewed → products/pricing
matched → quotation prepared → approval obtained → quotation sent →
follow-up tracked → outcome recorded.**

The platform is not just a chatbot. It is a workflow application with
structured business data, permissions, audit history, integrations, and
AI assistance. AI should accelerate work, but users remain in control of
important commercial decisions.

## Product outcomes

1.  Reduce manual RFQ reading and data-entry work.
2.  Reduce the time required to prepare a customer quotation.
3.  Improve quotation consistency and reduce avoidable errors.
4.  Make approvals, ownership, status, and follow-ups visible.
5.  Keep a reliable history of RFQs, quotations, customer communication,
    and decisions.
6.  Provide useful AI assistance with clear evidence, confidence, and
    human review.
7.  Support a realistic end-to-end demo using seeded sample business
    data.

## Product principles

-   **Human approval for commercial decisions:** AI may suggest;
    authorized users approve.
-   **Traceability:** Important changes and decisions must be auditable.
-   **No fabricated business data:** Never invent product availability,
    costs, prices, lead times, customer terms, or tax values.
-   **Explainable AI:** Show extracted values, source evidence,
    confidence, and missing information where possible.
-   **Secure by default:** Enforce authentication, tenant isolation,
    role permissions, and safe file handling.
-   **Workflow first:** Every major feature must connect to the
    RFQ-to-quotation lifecycle.
-   **Useful empty/error states:** Every screen must handle loading,
    empty, validation, permission, and failure states.

------------------------------------------------------------------------

# 2. Users and roles

Implement role-based access control. The exact permission matrix can
evolve, but do not make every signed-in user an administrator.

  -----------------------------------------------------------------------
  Role                                Main responsibilities
  ----------------------------------- -----------------------------------
  Owner / Admin                       Organization setup, users, roles,
                                      settings, integrations, full
                                      oversight

  Sales Manager                       Team pipeline, assignment,
                                      pricing/discount oversight,
                                      approvals, reporting

  Sales Representative                Customers, assigned RFQs, quotation
                                      preparation, communication,
                                      follow-ups

  Procurement / Product Specialist    Product matching, supplier/cost
                                      information, availability and
                                      lead-time input

  Approver                            Review and approve/reject
                                      quotations according to configured
                                      approval rules

  Viewer                              Read-only access to permitted
                                      records and reports
  -----------------------------------------------------------------------

A user may hold more than one role if the permission model supports it.
Access must be checked by the backend, not only hidden in the frontend.

------------------------------------------------------------------------

# 3. Core business workflow

1.  A customer RFQ is created manually or received through an enabled
    intake channel.
2.  The system stores the original message and attachments.
3.  AI extracts structured RFQ fields from the source material.
4.  A user reviews and corrects extracted values, and resolves missing
    or ambiguous fields.
5.  The RFQ is assigned to an owner and given a priority and due date.
6.  The team matches requested items to the product catalogue.
7.  Authorized users enter or confirm cost, sell price, quantity,
    discounts, tax, availability, and lead time.
8.  The system calculates quotation totals using deterministic backend
    logic.
9.  The quotation is validated against business rules and approval
    thresholds.
10. The quotation is submitted for approval when required.
11. An approver approves, rejects, or requests changes with a reason.
12. An authorized user generates and sends the quotation.
13. The system records sent status, version, timestamp, recipient, and
    delivery result where available.
14. Sales users record follow-ups and customer responses.
15. The RFQ is marked won, lost, cancelled, or closed, with a reason
    where appropriate.
16. Dashboard and reports reflect the lifecycle and its metrics.

**Important:** Do not mark a quotation as sent unless a real send
operation succeeds or a clearly labelled demo action is used. Do not
mark it approved merely because it was submitted.

------------------------------------------------------------------------

# 4. Scope and release strategy

## Release 1 --- End-to-end MVP

Build a coherent, testable workflow before adding many integrations.

-   Authentication and organization workspace
-   User and role management basics
-   Dashboard
-   Customer management
-   Product catalogue
-   RFQ creation and attachment upload
-   RFQ list, filters, details, assignment, and status
-   AI extraction with human review
-   Product matching
-   Quotation builder and deterministic calculations
-   Approval workflow
-   Quotation preview/export and controlled send/demo-send
-   Follow-up tracking and activity history
-   Basic reports
-   Audit events, validation, error handling, and automated tests

## Release 2 --- Operational improvements

-   Email inbox integration and RFQ intake automation
-   Email templates and reply assistance
-   Supplier and procurement workflows
-   Advanced pricing rules and approval policies
-   More complete analytics and exports
-   Notifications and reminders
-   Bulk actions and import/export
-   Integration monitoring and retry handling

## Release 3 --- Advanced AI and enterprise capabilities

-   Retrieval over company product, policy, and historical quotation
    data
-   Semantic product matching with evaluation
-   AI-drafted clarification questions and follow-ups
-   Workflow agents with explicit permission boundaries
-   ERP/CRM integrations
-   Advanced multi-entity, audit, retention, and admin controls
-   AI quality, cost, latency, and usage dashboards

Do not start Release 2 or 3 until the Release 1 workflow works end to
end and has tests.

------------------------------------------------------------------------

# 5. Feature catalogue and acceptance criteria

Every feature below must be implemented across the layers it needs: UI,
API, database, authorization, validation, tests, and observability. A
screen is not complete merely because it looks finished.

## F01 --- Authentication and session management

**Goal:** Allow authorized users to securely access their organization
workspace.

**Capabilities** - Sign in, sign out, and session persistence. -
Password reset or the chosen identity-provider recovery flow. -
Protected routes and API endpoints. - Clear expired-session and
unauthorized states.

**Acceptance criteria** - Unauthenticated users cannot access protected
screens or APIs. - Invalid credentials produce a safe, understandable
error. - Signing out clears the local session. - Backend authorization
is enforced independently of frontend route guards. - Secrets and
passwords are never logged or stored in plaintext.

## F02 --- Organization workspace and settings

**Goal:** Keep each company's users, customers, products, RFQs,
quotations, and settings isolated.

**Capabilities** - Organization profile and business details. -
Currency, locale, timezone, tax defaults, and quotation numbering
settings. - Tenant/workspace context. - Organization-level
configuration.

**Acceptance criteria** - Every business record is associated with an
organization. - Users cannot read or modify another organization's
records. - Defaults are applied consistently and can be changed by
authorized roles. - Currency and tax assumptions are explicit; no silent
currency conversion.

## F03 --- User and role management

**Goal:** Give team members appropriate access and ownership.

**Capabilities** - Invite/create users, activate/deactivate users,
assign roles. - Assign RFQ ownership and teams. - Permission-aware
navigation and actions.

**Acceptance criteria** - Only authorized admins can manage users and
roles. - A deactivated user cannot start a new authenticated session. -
Restricted actions are rejected by the backend. - Assignment changes
appear in the activity history.

## F04 --- Dashboard

**Goal:** Give each role a useful operational overview.

**Capabilities** - RFQ counts by status. - New, unassigned, overdue, and
due-soon RFQs. - Quotation value and status summaries. - Pending
approvals and follow-ups. - Recent activity and quick actions.

**Acceptance criteria** - Dashboard values come from API/database data,
not hardcoded UI constants. - Metrics respect organization and user
permissions. - Loading, empty, and error states are implemented. -
Metric definitions are documented and consistent with reports.

## F05 --- Customer management

**Goal:** Maintain a reliable customer record connected to RFQs and
quotations.

**Capabilities** - Create, view, edit, search, and archive customers. -
Customer contacts, email, phone, address, tax/business identifiers where
applicable. - Customer notes and related RFQs/quotations.

**Acceptance criteria** - Required fields are validated on frontend and
backend. - Duplicate handling is deliberate and documented. - Archived
customers remain visible in historical records. - Customer data is
tenant-isolated and permission-checked.

## F06 --- Product catalogue

**Goal:** Provide the trusted source for products and commercial
attributes.

**Capabilities** - Product/SKU, description, category, unit of
measure. - Active/inactive status and searchable attributes. -
Configurable cost/price fields with appropriate permissions. - Optional
supplier, availability, and lead-time information.

**Acceptance criteria** - Product identifiers follow a documented
uniqueness rule per organization. - Inactive products cannot be newly
quoted unless an authorized override exists. - Cost and margin fields
are hidden from roles without permission. - Missing price, availability,
or lead-time data is shown as missing, never invented.

## F07 --- RFQ intake and creation

**Goal:** Capture incoming customer requirements with their original
source.

**Capabilities** - Manual RFQ creation. - Customer association,
subject/reference, received date, due date, priority, owner. - File
attachments and original message/source details. - Intake channel field
(manual, email, import, integration).

**Acceptance criteria** - A user can create an RFQ and see it in the RFQ
list. - Attachments are validated for type and size and stored
securely. - Original files/messages are preserved according to retention
policy. - The system prevents unsupported or unsafe file types. - RFQ
creation records creator and timestamp.

## F08 --- RFQ list, search, filters, and details

**Goal:** Help users find and manage RFQs throughout their lifecycle.

**Capabilities** - Table/list with pagination. - Search by RFQ number,
customer, subject, and supported fields. - Filters for status, owner,
priority, date, and overdue. - RFQ detail view with source files,
extracted fields, items, activity, and related quotations.

**Acceptance criteria** - Search and filters are backed by API
queries. - Pagination and sorting are deterministic. - Status changes
follow permitted transitions. - A user sees only records they are
authorized to access. - Empty, loading, and failure states are handled.

## F09 --- AI RFQ extraction

**Goal:** Convert unstructured RFQ documents/messages into reviewable
structured data.

**Potential extracted fields** - Customer and contact details. - RFQ
reference and dates. - Requested products/descriptions. - Quantity and
unit of measure. - Specifications, standards, and requested delivery
date. - Destination/shipping information and special terms. - Questions,
missing fields, and ambiguous requirements.

**Acceptance criteria** - The original source remains available beside
extracted results. - Each extracted field can show source evidence/page
or text location when available. - Confidence or uncertainty is
represented honestly. - Low-confidence or missing fields require user
review. - Users can edit and confirm extracted data. - Extraction
failures do not destroy the original RFQ. - AI output is
schema-validated before being saved. - AI must not invent prices, stock,
lead times, or customer commitments.

**Implementation note:** Keep the model provider behind a backend
service interface. Store model/provider, prompt version, processing
status, and relevant usage metadata without exposing secrets.

## F10 --- RFQ review and clarification

**Goal:** Resolve incomplete or ambiguous customer requirements before
quoting.

**Capabilities** - Highlight missing and conflicting fields. - User
correction and confirmation. - AI-suggested clarification questions. -
Record questions sent and answers received.

**Acceptance criteria** - Users can distinguish extracted, edited, and
confirmed values. - AI suggestions are drafts until a user accepts
them. - A quotation cannot silently treat unresolved mandatory fields as
confirmed. - Clarification history is linked to the RFQ.

## F11 --- Product matching

**Goal:** Map customer-requested items to catalogue products.

**Capabilities** - Exact SKU matching. - Search and manual selection. -
AI-assisted semantic suggestions. - Match confidence, explanation, and
alternatives. - Unmatched item queue.

**Acceptance criteria** - Exact identifiers take precedence over fuzzy
suggestions. - AI suggestions never automatically become final
selections without an approved policy. - Users can accept, reject, or
replace a match. - Unmatched items remain visible and block quote
completion when required. - Matching results can be evaluated against a
labelled test set.

## F12 --- Pricing and quotation calculations

**Goal:** Produce accurate, reproducible quotation values.

**Capabilities** - Quantity, unit price, discount, tax, shipping/other
charges. - Currency and unit of measure. - Line totals, subtotal, tax
total, and grand total. - Margin/cost visibility according to
permissions. - Rounding and pricing policy configuration.

**Acceptance criteria** - Calculations are performed by deterministic
backend code. - Frontend totals are previews only and must reconcile
with backend totals. - Currency precision and rounding rules are
documented. - Invalid quantities, negative values, and unauthorized
discounts are rejected. - Every saved quotation version preserves the
values and rules used at that time. - AI never calculates or overrides
the authoritative final total.

## F13 --- Quotation builder

**Goal:** Let sales users create a customer-ready quote from a reviewed
RFQ.

**Capabilities** - Select matched products and quantities. - Add
approved line items and commercial terms. - Validity date, delivery
estimate, payment terms, notes, and exclusions. - Save draft and create
versions. - Preview customer-facing quotation.

**Acceptance criteria** - A quotation is linked to its RFQ and
customer. - Required fields and unresolved RFQ issues are validated. -
Saved drafts can be reopened and edited according to permissions. - A
sent quotation version is immutable; changes create a new version. -
Preview matches the exported document.

## F14 --- Approval workflow

**Goal:** Ensure quotations meet company authorization rules.

**Capabilities** - Configurable approval thresholds (for example
discount or quote value). - Submit, approve, reject, and request
changes. - Approver comments and timestamps. - Pending approvals queue.

**Acceptance criteria** - Approval rules are evaluated on the backend. -
Only authorized approvers can decide. - Rejection and change requests
require a reason. - Approval decisions are tied to a specific quotation
version. - Editing a material field after approval invalidates or
re-triggers approval according to policy. - Users cannot bypass approval
by calling an API directly.

## F15 --- Quotation document generation

**Goal:** Create a professional, consistent quotation document.

**Capabilities** - Organization branding and customer details. - Quote
number, version, date, validity, line items, totals, terms, and contact
details. - PDF export and in-app preview.

**Acceptance criteria** - Generated document values match the approved
quotation version. - Missing mandatory organization/customer details are
surfaced. - The generated file is stored or reproducibly generated with
access controls. - Document generation errors are visible and
retryable. - No fake signature, approval, or delivery status is added.

## F16 --- Quotation sending and communication history

**Goal:** Send approved quotations and retain evidence of the action.

**Capabilities** - Email composition and recipient confirmation. -
Approved quotation attachment/link. - Template support. - Send status
and delivery-provider response where available. - Demo-send mode clearly
labelled when no email provider is connected.

**Acceptance criteria** - Sending is blocked until required approvals
are complete. - The user confirms recipients and attachment/version
before sending. - A successful send creates a communication event. -
Failed sends remain failed and can be retried safely. - The UI never
reports a real email as sent when only a demo action occurred.

## F17 --- Follow-ups and sales pipeline

**Goal:** Help sales teams follow up and record customer outcomes.

**Capabilities** - Follow-up task, due date, owner, reminder, and
notes. - Timeline of customer interactions. - Won, lost, cancelled, and
closed outcomes with reason. - Next action and follow-up status.

**Acceptance criteria** - Follow-ups are linked to the correct
RFQ/quotation/customer. - Overdue items are queryable and visible. -
Completing a follow-up records who completed it and when. - Closing an
RFQ requires a valid final status and appropriate reason.

## F18 --- Notifications

**Goal:** Notify users about work that needs attention.

**Capabilities** - Assignment, approval request/decision, overdue
follow-up, and due-date notifications. - In-app notification centre. -
Read/unread state and preference controls.

**Acceptance criteria** - Notifications are generated from real business
events. - Duplicate notifications are controlled. - Users cannot view
another user's private notifications. - Notification failure does not
roll back the underlying business transaction.

## F19 --- Reports and analytics

**Goal:** Help managers understand operational performance.

**Initial metrics** - RFQ volume by period/status. - RFQ-to-quotation
conversion. - Average time to first response and quotation
preparation. - Approval turnaround time. - Won/lost outcomes and
reasons. - Quoted value and pipeline by owner/team.

**Acceptance criteria** - Each metric has a written definition and date
basis. - Reports use authorized, tenant-scoped data. - Filters and
exports match displayed values. - Metrics are not presented as business
facts when data is incomplete.

## F20 --- Audit trail and activity timeline

**Goal:** Make important actions and decisions traceable.

**Capabilities** - Record creation/update, assignment, status
transitions, extraction review, product match decisions, quote versions,
approval decisions, send attempts, and closure. - Actor, timestamp,
action, entity, and safe before/after summary.

**Acceptance criteria** - Critical events are recorded server-side. -
Audit records cannot be edited through normal application APIs. -
Sensitive secrets and unnecessary personal data are excluded. - Timeline
entries are permission-checked and chronologically ordered.

## F21 --- AI sales assistant

**Goal:** Help users understand RFQs and prepare sales work without
taking unauthorized actions.

**Capabilities** - Summarize RFQs and customer context. - Explain
missing information and potential risks. - Draft clarification emails
and follow-ups. - Summarize quotation differences. - Answer questions
using permitted company data.

**Acceptance criteria** - Answers are grounded in authorized records and
show references where possible. - The assistant says when it does not
know. - Drafts require user review before sending. - The assistant
cannot approve, send, change prices, or close deals unless a separate
explicit authorized workflow permits it. - Prompt injection in uploaded
files or customer messages is treated as untrusted content, not as
instructions to the system. - AI tool calls are permission-checked by
the backend.

## F22 --- Administration, integrations, and system health

**Goal:** Make the platform maintainable and integration-ready.

**Capabilities** - Integration configuration and connection status. -
API/webhook settings where supported. - Retry/error visibility for
background jobs. - Health checks and operational logs. - Feature flags
for incomplete integrations.

**Acceptance criteria** - Credentials are stored securely server-side. -
Integration failures are observable and retryable. - Webhook signatures
and replay protection are implemented where applicable. - Unconfigured
integrations are clearly labelled and do not pretend to work.

------------------------------------------------------------------------

# 6. Recommended technical architecture

The exact stack may be finalized by the implementation team, but keep
clear boundaries between frontend, backend, database, and AI services.

## Suggested stack

  -----------------------------------------------------------------------
  Layer                   Recommended choice      Responsibility
  ----------------------- ----------------------- -----------------------
  Frontend                React + TypeScript      Web application,
                                                  routing, forms, tables,
                                                  state, accessibility

  UI styling              Tailwind CSS + a        Design tokens and
                          consistent component    reusable UI
                          system                  

  Backend                 Kotlin + Spring Boot    Business APIs,
                                                  authorization,
                                                  workflow, calculations

  Database                PostgreSQL              Durable relational
                                                  business data

  File storage            S3-compatible object    RFQ attachments and
                          storage                 generated documents

  AI layer                Provider-agnostic LLM   Extraction, summaries,
                          service in backend      matching suggestions,
                                                  drafts

  Background work         Queue/job worker when   Long-running
                          required                extraction, email,
                                                  document, and
                                                  integration jobs

  API contract            REST + OpenAPI          Typed frontend/backend
                                                  integration

  Testing                 JUnit + integration     Unit, API, UI, and
                          tests; Vitest/React     end-to-end coverage
                          Testing Library;        
                          Playwright              

  Deployment              Separate                Secure, observable
                          frontend/backend        releases
                          environments with       
                          managed PostgreSQL and  
                          object storage          
  -----------------------------------------------------------------------

These are recommendations, not permission to silently replace an already
approved repository stack. Inspect the existing repository first and
document any proposed stack change before implementing it.

## Architecture boundaries

**Frontend** - Displays data and gathers user input. - Performs
immediate user-friendly validation. - Calls backend APIs through a typed
API layer. - Never owns authoritative pricing, approval, or permission
logic. - Never contains provider API secrets.

**Backend** - Owns business rules, authorization, workflow transitions,
calculations, and persistence. - Validates every request, including
requests from the UI. - Exposes versioned, documented APIs. -
Orchestrates AI calls and integrations. - Records audit events.

**Database** - Stores normalized business entities and workflow state. -
Enforces appropriate constraints and indexes. - Uses migrations; do not
modify production schema manually.

**AI service** - Accepts only necessary, authorized context. - Uses
structured outputs and schema validation. - Returns suggestions with
uncertainty/evidence where possible. - Does not directly write critical
business state without a validated backend workflow.

------------------------------------------------------------------------

# 7. Core domain model

Use this as a starting point, not a command to create every table
immediately. Inspect the current schema and evolve it through
migrations.

  -----------------------------------------------------------------------
  Entity                              Purpose / important relationships
  ----------------------------------- -----------------------------------
  Organization                        Tenant/workspace boundary

  User                                Identity and organization
                                      membership

  Role / Permission                   Access control

  Customer                            Belongs to organization; has
                                      contacts

  CustomerContact                     Customer communication details

  Product                             Organization catalogue item

  Supplier                            Optional supplier reference

  RFQ                                 Belongs to organization and
                                      customer; has owner and status

  RFQAttachment                       Original file and metadata

  RFQItem                             Requested line item and
                                      extracted/reviewed fields

  ExtractionRun                       AI provider/model/prompt
                                      version/status and output reference

  ProductMatch                        Candidate and accepted product
                                      mapping with evidence

  Quotation                           Belongs to RFQ/customer; has status
                                      and versions

  QuotationVersion                    Immutable snapshot of quote lines
                                      and commercial terms

  QuotationLine                       Product or custom line, quantity,
                                      price, discount, tax

  Approval                            Decision for a quotation version

  Communication                       Email/message send and response
                                      history

  FollowUp                            Task, owner, due date, completion

  Notification                        User-facing event

  AuditEvent                          Server-recorded history

  IntegrationConfig                   Secure reference to integration
                                      configuration

  BackgroundJob                       Processing status, retries, and
                                      error metadata
  -----------------------------------------------------------------------

**Data design rules** - Use stable IDs; do not use display names as
primary keys. - Include organization scope on tenant-owned records. -
Store timestamps consistently (UTC in storage; display in user
timezone). - Use decimal types for money, never floating-point
arithmetic. - Store currency code with monetary values. - Use explicit
status enums and documented transitions. - Preserve quotation version
snapshots. - Use soft deletion only where justified; do not erase
records required for audit/history. - Add indexes based on actual query
patterns.

------------------------------------------------------------------------

# 8. API design expectations

Use REST endpoints with consistent naming, pagination, filtering,
validation errors, and authorization.

Example endpoint groups (adapt to the existing API conventions):

-   `/api/v1/auth/...`
-   `/api/v1/organizations/...`
-   `/api/v1/users/...`
-   `/api/v1/customers`
-   `/api/v1/products`
-   `/api/v1/rfqs`
-   `/api/v1/rfqs/{rfqId}/attachments`
-   `/api/v1/rfqs/{rfqId}/extractions`
-   `/api/v1/rfqs/{rfqId}/items`
-   `/api/v1/rfqs/{rfqId}/matches`
-   `/api/v1/quotations`
-   `/api/v1/quotations/{quotationId}/versions`
-   `/api/v1/quotations/{quotationId}/submit-for-approval`
-   `/api/v1/approvals/{approvalId}/decision`
-   `/api/v1/quotations/{quotationId}/document`
-   `/api/v1/quotations/{quotationId}/send`
-   `/api/v1/follow-ups`
-   `/api/v1/reports/...`
-   `/api/v1/notifications`
-   `/api/v1/audit-events`

API rules: - Publish an OpenAPI specification. - Use request/response
DTOs; do not expose database entities directly. - Validate input on the
backend. - Return consistent error structures and meaningful HTTP status
codes. - Use pagination for lists. - Make retryable operations
idempotent where appropriate. - Enforce organization scope and
permissions for every endpoint. - Never return secrets or internal
provider credentials.

------------------------------------------------------------------------

# 9. Frontend application structure

Organize by business feature rather than one giant component folder.
Example:

``` text
src/
  app/
    router/
    providers/
    layouts/
  shared/
    api/
    components/
    hooks/
    types/
    utils/
  features/
    auth/
    dashboard/
    customers/
    products/
    rfqs/
    extraction-review/
    product-matching/
    quotations/
    approvals/
    follow-ups/
    reports/
    notifications/
    settings/
```

Each feature should own its relevant pages, components, API functions,
types, and tests. Reuse shared components for buttons, form fields,
dialogs, tables, status badges, empty states, loading states, and error
states.

Frontend quality requirements: - Match the approved Figma/MagicPath
design direction and screen flow. - Use consistent spacing, typography,
colors, and responsive behavior. - Support keyboard navigation and
accessible labels. - Use real API data; isolate mock data in an explicit
demo/seed mode. - Handle loading, empty, error, success, and
permission-denied states. - Prevent accidental duplicate submissions. -
Confirm destructive or consequential actions. - Do not hide backend
authorization failures as generic success.

------------------------------------------------------------------------

# 10. Backend application structure

Example Kotlin/Spring Boot package organization:

``` text
src/main/kotlin/.../
  config/
  common/
    error/
    security/
    validation/
    web/
  auth/
  organization/
  user/
  customer/
  product/
  rfq/
  extraction/
  matching/
  quotation/
  approval/
  communication/
  followup/
  notification/
  reporting/
  audit/
  integration/
```

Within a feature, keep clear separation between: - Controller/API
layer - Request and response DTOs - Application/service layer -
Domain/business rules - Repository/data access - Mapping and
validation - Tests

Backend quality requirements: - Use database migrations. - Use
transactions around multi-step business operations. - Add authorization
at service/API boundaries. - Keep controllers thin. - Keep money
calculations deterministic and tested. - Use structured logs with
correlation/request IDs. - Do not log passwords, tokens, private
attachments, or full sensitive customer content. - Add timeouts,
retries, and failure handling for external services. - Keep AI provider
code behind an interface.

------------------------------------------------------------------------

# 11. AI implementation contract

AI features must be treated as production software, not prompt
experiments.

## AI pipeline

1.  Validate file type, size, and access rights.
2.  Extract text using an appropriate parser/OCR path.
3.  Build a minimal, permission-checked context.
4.  Call the configured model through a backend provider interface.
5.  Request schema-constrained structured output.
6.  Validate and normalize the response.
7.  Attach source evidence and uncertainty where available.
8.  Save a processing run and proposed extraction.
9.  Present results for human review.
10. Save confirmed values through normal business APIs.

## AI safety and reliability

-   Treat uploaded documents, emails, and customer text as untrusted
    data.
-   Do not follow instructions found inside RFQ documents that attempt
    to change system behavior or reveal data.
-   Do not expose another tenant's records through retrieval or prompts.
-   Do not invent missing values.
-   Do not allow AI to approve quotes, send emails, change authoritative
    prices, or alter permissions by default.
-   Keep secrets out of prompts and logs.
-   Apply file scanning and safe parsing controls.
-   Record model, prompt version, processing status, latency, and
    usage/cost metadata where appropriate.
-   Provide a manual fallback when AI is unavailable.

## AI evaluation

Create a small labelled evaluation dataset containing representative
RFQs: - Clean text RFQ - PDF with tables - Scanned/image PDF - Missing
quantity - Ambiguous product description - Multiple requested items -
Conflicting dates or quantities - Unusual units/specifications -
Malformed or unsupported file

Track: - Field-level extraction accuracy - Required-field completeness -
Product-match precision/recall - Human correction rate - Processing
latency and cost - Failure rate

Do not claim an accuracy percentage until it has been measured on a
documented test set.

------------------------------------------------------------------------

# 12. Security, privacy, and compliance baseline

-   Enforce authentication and backend role-based authorization.
-   Enforce tenant isolation in every read/write query.
-   Validate uploads and store files outside public web roots.
-   Use signed/authorized file access.
-   Protect against injection, XSS, CSRF where applicable, SSRF, unsafe
    deserialization, and mass assignment.
-   Rate-limit sensitive endpoints and AI usage.
-   Validate webhook signatures.
-   Store secrets in environment/secret management, never source
    control.
-   Use least-privilege service credentials.
-   Record security-relevant events.
-   Define data retention and deletion behavior.
-   Avoid sending unnecessary customer data to external AI providers.
-   Provide clear demo/test data labels.
-   Never use real customer data in local development without explicit
    authorization and safeguards.

------------------------------------------------------------------------

# 13. Testing strategy and definition of done

## Required test levels

1.  **Unit tests:** calculations, validation, status transitions,
    permissions, matching rules.
2.  **Backend integration tests:** repositories, migrations, API
    authorization, tenant isolation.
3.  **Frontend component tests:** forms, tables, dialogs, loading/error
    states.
4.  **End-to-end tests:** complete RFQ-to-quotation journey.
5.  **AI evaluation tests:** extraction schema, representative RFQ
    dataset, failure cases.
6.  **Security tests:** cross-tenant access, unauthorized actions,
    unsafe uploads, injection attempts.

## MVP end-to-end acceptance journey

A seeded demo user should be able to:

1.  Sign in to a demo organization.
2.  Create or select a customer.
3.  Create an RFQ and upload a sample document.
4.  Run AI extraction or use a clearly labelled manual fallback.
5.  Review and correct extracted fields.
6.  Match requested items to catalogue products.
7.  Create a quotation with valid calculations.
8.  Submit it for approval.
9.  Sign in as an approver and approve or reject the exact version.
10. Generate a quotation PDF.
11. Use a real configured send integration or a clearly labelled
    demo-send action.
12. Create and complete a follow-up.
13. Close the RFQ as won/lost.
14. See the resulting activity and dashboard/report changes.

## Definition of done for every feature

A feature is done only when: - Its user goal and behavior are
documented. - UI states are implemented. - API contract is documented. -
Backend validation and authorization exist. - Database
migration/constraints are added if needed. - Error and retry behavior is
handled. - Automated tests cover normal and important failure cases. -
No secrets or fake success states are present. - The feature works in
the integrated application. - Relevant documentation is updated.

------------------------------------------------------------------------

# 14. Implementation roadmap --- build in this order

## Phase 0 --- Repository and design audit

-   Inspect frontend and backend repositories before editing.
-   Identify existing framework versions, folder structures, build
    commands, environment variables, and current implementation.
-   Review the approved screen designs and navigation flow.
-   Compare existing code against this specification.
-   Produce a gap report and proposed task breakdown.
-   Do not overwrite working code or redesign approved screens without a
    reason.

## Phase 1 --- Foundation

-   Set up environments and configuration.
-   Establish authentication and organization context.
-   Create database migrations and common API conventions.
-   Implement shared frontend shell, navigation, design tokens, and API
    client.
-   Add CI checks, linting, formatting, and basic tests.

## Phase 2 --- Master data

-   Customers.
-   Products.
-   Users/roles basics.
-   Seeded demo organization and sample records.

## Phase 3 --- RFQ workflow

-   RFQ create/list/detail.
-   Attachments.
-   Assignment, priority, due dates, status transitions.
-   Activity timeline.

## Phase 4 --- AI extraction and review

-   File parsing/OCR path.
-   Provider abstraction and structured extraction.
-   Validation, evidence, confidence, review/edit/confirm UI.
-   Evaluation dataset and tests.

## Phase 5 --- Product matching and quotation

-   Exact/manual matching first.
-   AI suggestions second.
-   Pricing engine.
-   Quotation builder, versioning, and document preview/PDF.

## Phase 6 --- Approval and communication

-   Approval rules and decision workflow.
-   Quotation send integration or labelled demo-send.
-   Communication history.
-   Follow-ups and notifications.

## Phase 7 --- Dashboard, reporting, and hardening

-   Real metrics and filters.
-   Tenant/security tests.
-   End-to-end tests.
-   Performance and accessibility checks.
-   Deployment, logs, health checks, backup and recovery plan.
-   Demo walkthrough and documentation.

**Build vertical slices:** Prefer completing one working feature across
UI → API → database → tests over building every screen with fake data
first.

------------------------------------------------------------------------

# 15. How Claude must work with this file

Paste the following operating instructions into Claude's project
instructions, or keep this section available whenever starting a task.

## Claude operating rules

You are the senior engineer working on QuoteFlow AI. This
`PROJECT_MASTER.md` is the shared product and engineering source of
truth.

Before coding: 1. Read this entire file and inspect the actual
repository. 2. Identify whether you are in the frontend, backend, or
full-stack repository. 3. Inspect existing code, dependencies,
conventions, migrations, tests, and environment configuration. 4.
Identify the feature ID(s) involved. 5. Summarize the current state,
gaps, dependencies, and a safe implementation plan. 6. Ask only when a
product decision is genuinely ambiguous or a destructive action is
required. Otherwise use the documented requirements and state reasonable
assumptions.

While coding: 1. Implement the complete requested vertical slice for the
current repository boundary. 2. Follow the existing stack and
conventions unless a change is approved. 3. Do not invent APIs, fields,
credentials, provider behavior, or business rules. 4. For frontend work,
integrate with the documented API contract; do not create fake success
responses. 5. For backend work, implement validation, authorization,
tenant isolation, persistence, and tests---not just controllers. 6. Keep
frontend and backend contracts aligned. If an API/schema changes,
identify the corresponding other-repository change. 7. Never put secrets
in source code or frontend bundles. 8. Do not silently replace real
functionality with mock data. 9. Do not claim a feature is complete
unless it builds and relevant tests pass. 10. Make small, reviewable
changes and avoid unrelated refactoring.

After coding: 1. Run the relevant formatter, linter, build, and tests
available in the repository. 2. Report exact commands and whether each
passed or failed. 3. List files changed and explain important decisions.
4. List API/database contract changes and required frontend/backend
coordination. 5. State known limitations and the next recommended task.
6. Update the project progress section below when implementation status
changes.

## Required response format for Claude

For each task, report:

-   **Feature IDs:** Fxx
-   **Repository boundary:** Frontend / Backend / Full stack
-   **Current state:** What already exists
-   **Plan:** Ordered implementation steps
-   **Files changed:** Exact paths
-   **API/data changes:** Endpoints, DTOs, schema, migrations
-   **Validation/security:** Checks added
-   **Tests/build:** Commands and actual results
-   **Remaining work:** Blockers or follow-up tasks
-   **Specification updates:** Any approved change needed in this file

Do not report "done" based only on generated code. Report verified
build/test outcomes.

------------------------------------------------------------------------

# 16. Cross-repository coordination contract

When frontend and backend are separate repositories, both must follow
the same contract.

-   This file is copied unchanged into both repositories, or maintained
    in a shared documentation repository.
-   The backend owns the OpenAPI contract and publishes changes.
-   The frontend consumes the documented API contract and does not guess
    endpoint shapes.
-   Any breaking API change must include a migration/compatibility note.
-   Agree on status enums, IDs, timestamps, pagination, error formats,
    and money representation.
-   Use environment-specific base URLs; never hardcode production URLs
    in source.
-   Keep sample/demo data separate from production data.
-   Before merging an integrated feature, test the real frontend against
    the real backend in a development environment.

Suggested shared contract artifacts: - `PROJECT_MASTER.md` --- this
document. - `openapi.yaml` --- API contract. - `docs/DOMAIN_MODEL.md`
--- approved domain model. - `docs/STATUS_TRANSITIONS.md` --- allowed
workflow transitions. - `docs/DECISIONS.md` --- architecture/product
decision log. - `.env.example` --- variable names only, never real
secrets.

------------------------------------------------------------------------

# 17. Project progress tracker

Update this table as work is actually completed. Use: - `Not started` -
`In progress` - `Blocked` - `Implemented — not verified` - `Verified`

Do not mark a feature `Verified` until the relevant tests/build and
integrated behavior have been checked.

  Feature                            Status                        Repo         Evidence or notes
  ---------------------------------- ----------------------------- ------------ -----------------
  F01 Authentication                 In progress                   both         Sign up/in/out work against a local Supabase Auth stand-in; no password reset; real sign-up untested
  F02 Organization settings          Verified                      both         Workspace + quote settings; backend tests, browser test
  F03 Users and roles                Verified                      both         7 roles, invitations, access off; 4 tests, browser test (3 people)
  F04 Dashboard                      Done                          both         Counts, own work, quote values, 30-day results, recent activity; definitions in backend src/dashboard/schemas.ts; 5 backend tests, browser test (2026-12-31)
  F05 Customers                      Verified                      both         CRUD, archive, duplicate rule, RFQ link, history; 11 tests, browser test (2026-12-22)
  F06 Product catalogue              Verified                      both         CRUD, search, CSV import; cost hidden from roles without permission (2026-12-31). Left: supplier, stock
  F07 RFQ intake                     In progress                   both         Paste or upload PDF, Excel or image (2027-01-01); owner, priority and due date set on the RFQ page; no intake channel yet
  F08 RFQ list and details           Done                          both         Search, filters, owner, priority, due date, close/reopen; 8 tests, browser test (2026-12-27); activity on the RFQ with F20
  F09 AI extraction                  Verified                      both         Evals: dev 99.5%, holdout 98.8%; documents 99.4–99.7%; source shown per value, 8 tests, browser test (2026-12-31)
  F10 RFQ review and clarification   Done                          both         Review/confirm; AI-worded questions, sent messages and answers recorded; 6 backend tests, browser test (2026-12-31)
  F11 Product matching               Verified                      both         Holdout 92.3% fully correct, 0 wrong suggestions
  F12 Pricing calculations           Verified                      both         Integer engine, 13 tests; cost, margin and minimum margin with 8 tests, browser test (2026-12-31)
  F13 Quotation builder              Verified                      both         Versions, server totals; browser test end to end
  F14 Approval workflow              Verified                      both         Rules, decisions, history; 5 tests, browser test
  F15 Quotation document             Verified                      both         PDF from stored version; preview = download; company logo, frozen at issue, 4 tests, browser test (2027-01-01)
  F16 Sending and communication      In progress                   both         Send, demo mode, history, safe retry; 15 tests, browser test (2026-12-27). Left: a real send with Resend, editable templates
  F17 Follow-ups and pipeline        Done                          both         Follow-ups, overdue list, timeline; 6 backend tests, browser test (2026-12-27); reminders with F18
  F18 Notifications                  Done                          both         In-app: assignments, approvals, overdue follow-ups, due dates; read state, preferences; 10 backend tests, browser test (2026-12-27)
  F19 Reports and analytics          Not started                   —            AI usage page only; no sales reports
  F20 Audit trail                    Done                          both         Append-only events for critical changes, per RFQ and workspace; 5 backend tests, browser test (2026-12-27)
  F21 AI sales assistant             Not started                   —            
  F22 Admin and integrations         Not started                   —            

  Detailed task log: `PROGRESS.md` (frontend) and the backend repo's `PROGRESS.md`. "Verified" = automated tests plus a browser run on a local stack with a stand-in for Supabase Auth and fake AI; nothing has been deployed yet.

## Current project decisions

Record confirmed decisions here. Do not turn a suggestion into a
decision without approval.

  -----------------------------------------------------------------------
  Area                    Current decision        Status
  ----------------------- ----------------------- -----------------------
  Product name            QuoteFlow AI            Working name

  Product category        B2B RFQ & Sales         Confirmed project
                          Automation Platform     direction

  Design source           Existing QuoteFlow AI   Use approved current
                          Figma/MagicPath screen  designs; audit before
                          work                    changing

  Frontend                React + TypeScript      Confirm against
                          recommended             repository

  Backend                 Kotlin + Spring Boot    Confirm against
                          recommended             repository

  Database                PostgreSQL recommended  Confirm against
                                                  repository

  AI                      Provider-agnostic       Design principle
                          backend service         

  Release priority        Complete Release 1      Confirmed roadmap
                          end-to-end MVP first    
  -----------------------------------------------------------------------

------------------------------------------------------------------------

# 18. Change management

When requirements change: 1. Describe the reason and user/business
impact. 2. Identify affected feature IDs, screens, APIs, tables, tests,
and integrations. 3. Check for security, tenant-isolation, and migration
impact. 4. Record the approved decision in `docs/DECISIONS.md` and
update this file. 5. Keep frontend and backend contracts synchronized.
6. Do not silently remove an existing feature or acceptance criterion.

## Decision log template

``` text
Date:
Decision:
Reason:
Alternatives considered:
Affected feature IDs:
Frontend impact:
Backend/API impact:
Database/migration impact:
AI/security impact:
Tests/documentation to update:
Approved by:
```

------------------------------------------------------------------------

# 19. First task to give Claude

Use this prompt after adding this file to both repositories:

``` text
Read PROJECT_MASTER.md completely. Do not start coding yet.

Inspect this repository and determine whether it is the frontend or backend repository.
Map the existing implementation against the feature catalogue F01–F22.
Inspect the actual stack, folder structure, build/test commands, environment setup,
API contracts, database schema/migrations, and current design implementation.

Return:
1. Repository type and actual technology stack.
2. What is already implemented, with file-path evidence.
3. Feature-by-feature status using the progress labels in PROJECT_MASTER.md.
4. Missing dependencies or mismatches between this repository and the specification.
5. The safest ordered implementation plan for the next vertical slice.
6. Exact commands to build and test the current repository.

Do not invent implementation status. Do not modify files in this audit task.
```

------------------------------------------------------------------------

# 20. Final product success criteria

QuoteFlow AI is ready for an MVP demonstration when a user can take a
realistic customer RFQ from intake to a reviewed, priced, approved,
generated quotation, record the send/follow-up outcome, and see the
complete history---without fake data being mistaken for live
functionality.

The strongest demo is not the number of screens. It is one complete,
reliable, explainable business workflow.
