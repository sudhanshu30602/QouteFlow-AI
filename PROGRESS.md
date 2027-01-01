# QuoteFlow AI — Progress

> Maintained by **Jr**. Updated after every task. Spec: `PROJECT_MASTER_QuoteFlow_AI.md`.

## Current focus
**Works:** sign in → paste or upload RFQ → extract → link to a customer → assign an owner, priority and due date → review → confirm → match products → build quote → approval when the rules require it → issue → PDF → email it to the customer → plan follow-ups and keep a timeline → new versions → close as won or lost. Customers with history, team roles and invitations. Activity history for every critical change. In-app notifications. Dashboard as the start page. Questions for the customer worded by AI. **Next:** finish the client demo version.

The extraction engine, evals and their results live in the backend repo (`quoteflow-ai-backend`): `src/extraction/`, `evals/`. The frontend never calls the AI provider. Removed from here on 2026-12-15; git history keeps them.

## Step 0 — Extraction engine ✅
T1–T8 done and merged (PR #1): zod schema, Gemini extractor, 8-case eval set, scoring, prompt v2, 6-case holdout set. Results below.

## Step 1 — Backend + database
| # | Task | Status | Output |
|---|------|--------|--------|
| 1 | Supabase project + Next.js client helpers + session proxy | ✅ Done | `utils/supabase/*`, `proxy.ts` (branch `feat/supabase-setup`) |
| 2 | TypeScript backend: DB, RFQ API, auth | ✅ B1–B6 done | `quoteflow-ai-backend` (see its PROGRESS.md) |
| 3 | Remove duplicate extraction code from the frontend | ✅ Done | branch `chore/remove-extraction-duplicate` |
| 4 | Sign up / in / out, create workspace, RFQ list, paste RFQ, result screens | ✅ Done · real Supabase sign-up not yet tested | `features/auth`, `features/rfqs`, `lib/api` (branch `feat/auth-and-rfq-screens`) |
| 5 | RFQ review: correct and confirm extracted fields (F10) | ✅ Done | `features/rfqs/review-form.tsx`, `rfq-review.tsx` (branch `feat/rfq-review`) |
| 6 | F10 rest: AI-drafted clarification messages, record questions sent and answers received | ✅ Done, see 24 | — |
| 7 | Product catalogue: list, search, add, edit, CSV import (F06) | ✅ Done | `features/products` (branch `feat/catalogue-matching`) |
| 8 | Product matching on confirmed RFQs: suggestions, choose, change, nothing fits (F11) | ✅ Done · holdout 92.3% fully correct, 0 wrong suggestions (details in backend `evals/matching/README.md`) | `features/matching` (branch `feat/catalogue-matching`) |
| 9 | Workspace settings: currency, default tax, member discount limit, validity, seller details (F12) | ✅ Done | `features/settings`, `/settings` (branch `feat/pricing-quotes`) |
| 10 | Quote builder: create from RFQ, edit lines/charges/terms, totals from the server while typing, issue, versions (F13) | ✅ Done · browser test passed end to end (fake auth, fake AI) | `features/quotes`, `/quotes`, `/quotes/[id]` (branch `feat/pricing-quotes`) |
| 11 | Quote PDF: in-page preview and download, same file from the backend (F15) | ✅ Done | `/quotes/[id]/versions/[version]/pdf` route (branch `feat/pricing-quotes`) |
| 12 | Portfolio docs: README (problem, flow, architecture diagram, AI design, eval results, limits), DEMO.md walkthrough, screenshots | ✅ Done | `README.md`, `DEMO.md`, `docs/screenshots/` (branch `feat/pricing-quotes`) |
| 13 | Upload PDF or photo RFQs: AI writes out the text, then extracts; original file viewable next to the text; unreadable files explained (F07/F09) | ✅ Done · browser test passed (fake AI) · backend eval 99.4–99.7% from documents vs 99.3–99.5% from text | `features/rfqs/upload-form.tsx`, `new-rfq.tsx`, `/rfqs/[id]/document` (branch `feat/ai-intake`) |
| 14 | AI usage page: volume, failures, retries, latency, tokens, optional cost, corrections, suggestion outcomes, extractions per day | ✅ Done · browser test passed (fake AI) | `/ai-usage`, `features/usage/daily-chart.tsx` (branch `feat/ai-intake`) |
| 15 | Roles and team: 7 roles, invite by email (accepted on the welcome page), change roles, turn access off; nav and buttons follow the role (F03) | ✅ Done · browser test passed (3 people) | `/team`, `features/team/`, `components/if-can.tsx`, `/no-access` (branch `feat/roles-approval`) |
| 16 | Approval: reasons shown live while editing, ask for approval, approve / ask for changes / reject with a reason, reopen drops approval, queue page, history on the quote (F14) | ✅ Done · browser test passed | `features/quotes/approval-panel.tsx`, `/approvals` |
| 17 | Customers: list with search and archived tab, add, edit, archive/restore, history of RFQs and quotes; link an RFQ from suggestions (same name or email), search or "add as new customer"; quotes print the customer's address and tax ID (F05) | ✅ Done · browser test passed (fake auth, fake AI) · backend migration `0008` applied 2026-12-27 | `/customers`, `features/customers/`, `features/customers/customer-picker.tsx` on the RFQ page (branch `feat/customers`) |
| 18 | RFQ pipeline: owner, priority and due date on the RFQ; close as won/lost/cancelled/closed and reopen; list with Open/Closed/All views, search, filters and due-date order; closed RFQs and their quotes are read-only (F08) | ✅ Done · browser test passed (owner, sales rep, viewer; fake auth, fake AI) · backend migration `0009` applied 2026-12-27 | `features/rfqs/rfq-pipeline.tsx`, `pipeline-forms.tsx`, `rfq-filters.tsx`, `/rfqs` (branch `feat/rfq-pipeline`, on top of `feat/customers`) |
| 19 | Sending quotes: write the email from a suggestion, confirm recipients, sender and PDF on a second step, send or record a clearly marked demo email, history per quote, retry a failed one (F16) | ✅ Done · browser test passed in demo and live mode with a fake email service · no real email sent yet (needs a Resend key in the backend) | `features/quotes/quote-sending.tsx`, `send-form.tsx`, on `/quotes/[id]` (branch `feat/send-quotes`) |
| 20 | Follow-ups: page with overdue, today, upcoming and done, filter by person; plan, change, complete with a result and the next step, or cancel on each RFQ; timeline with notes, calls, meetings, messages and emails; own overdue count in the menu (F17) | ✅ Done · browser test passed as owner, sales rep and viewer · needs backend `feat/follow-ups` · migration `0011` applied 2026-12-27 | `app/(app)/follow-ups/`, `features/followups/` (branch `feat/follow-ups`, on top of `feat/send-quotes`) |
| 21 | Activity history: latest changes on each RFQ with a full history page, and a workspace activity page for owners and admins with filters by kind and person; before/after in plain words, private values never shown (F20) | ✅ Done · browser test passed as owner and viewer, desktop and phone · needs backend `feat/activity-history` · migration `0012` applied 2026-12-27 | `features/activity/`, `app/(app)/activity/`, `app/(app)/rfqs/[id]/history/` (branch `feat/activity-history`, on top of `feat/follow-ups`) |
| 22 | Notifications: bell with the unread count (checked every minute without touching open forms), page with all/unread, read/unread, mark all read, and a page to turn kinds off (F18) | ✅ Done · browser test passed (35 checks, sales rep, manager and viewer, desktop and phone) · needs backend `feat/notifications` · migration `0013` applied to the QuoteFlow DB 2026-12-31 | `features/notifications/`, `app/(app)/notifications/` (branch `feat/notifications`, on top of `feat/activity-history`) |
| 23 | Dashboard, now the start page after sign-in: your work, workspace counts that open the matching list, open RFQs by status, quote values per currency, results of the last 30 days, recent activity for owners and admins (F04) | ✅ Done · browser test passed (35 checks; owner, sales rep, viewer and an empty workspace; desktop and phone) · needs backend `feat/dashboard` · no migration | `app/(app)/dashboard/`, `features/dashboard/` (branch `feat/dashboard`) |
| 24 | Questions for the customer: choose open questions, AI words them, edit, send from your own email and record it, then record the answer and settle questions (F10). Shorter top menu with More, one Menu on phones | ✅ Done · browser test passed (27 checks; sales rep, owner, viewer; fake AI) · live AI wording 43/43 questions, no invented numbers · needs backend `feat/clarifications` · migration `0014` applied to the QuoteFlow DB 2026-12-31 | `features/clarifications/`, `components/nav/main-menu.tsx` (branch `feat/clarifications`) |
| 25 | Client demo: ready-made workspace from one command, and `DEMO.md` updated for it | 🟡 Command done, rehearsed locally with real AI (8 RFQs, 82 s) · left: sign up the demo account, run it on the live DB, rehearse `DEMO.md` | `DEMO.md`, backend `npm run demo:seed` (branch `feat/demo-workspace`) |
| 26 | F06/F12 cost and margin: product cost, live margin while quoting, minimum margin that triggers approval; hidden from sales reps and viewers | ✅ Done · browser test 21/21 on a local stack · migration `0015` applied to the QuoteFlow DB 2026-12-31 | `features/quotes/margins.tsx`, branch `feat/cost-margin` (stacked on `feat/demo-workspace`) |
| 27 | F09 source evidence: a Source button next to each value highlights where it is written in the RFQ text; values that aren't there say "Not found in the text" | ✅ Done · browser test 15/15 on a local stack (desktop and phone) · needs backend `feat/source-evidence` · no migration | `features/rfqs/evidence.tsx`, branch `feat/source-evidence` (stacked on `feat/cost-margin`) |
| 28 | F15 company logo: upload, replace or remove it in Settings; printed on quote PDFs. Admins can now edit Settings too, as the backend already allowed | ✅ Done · browser test 14/14 on a local stack · needs backend `feat/company-logo` · migration `0016` **not applied yet** (apply it before running this code) | `features/settings/logo-form.tsx`, branch `feat/company-logo` (stacked on `feat/source-evidence`) |
| 29 | F07 Excel RFQs: upload .xlsx or .xls next to PDFs and photos; the text read from the cells is shown for review. Sample: `SAMPLE_RFQ.xlsx` | ✅ Done · browser test 9/9 on a local stack · needs backend `feat/excel-rfq` · no migration of its own, but stacked on `feat/company-logo` (`0016`) | `features/rfqs/upload-form.tsx`, branch `feat/excel-rfq` |

**Decisions (2026-12-14):** backend = **separate TypeScript project** (reuses Step 0 code); DB = **Supabase Postgres** (+ pgvector, storage later). **Node 22 required** (supabase-js needs native WebSocket; `.nvmrc`).

## Decisions
- **RFQ pipeline** (2026-12-27): the list opens on open RFQs. Filters live in the URL; unknown values are ignored. Won needs an issued quote, other outcomes a reason. Closing locks the details, products and quote until reopened, and reopening removes the outcome. The due date is for our quote, not the customer's delivery date.
- **Customers** (2026-12-22): the RFQ keeps the customer details as written; linking to a customer record is a separate, human choice (suggested, never automatic). Duplicate rule: same name after ignoring case, spaces, punctuation and "&"/"and"; legal suffixes count (Acme Ltd ≠ Acme Inc). Archived customers stay on old RFQs and quotes but can't be linked to new ones.
- **Quotes** (2026-12-19): only the backend calculates totals; the builder asks it for totals 0.4 s after each edit and saves through the same code. Currency and tax are set per workspace (Boss). One quote per RFQ, changes become versions, issued versions never change. The PDF preview is the backend's PDF, so preview and download always match.
- **Review rules** (2026-12-15): confirming needs a company and at least one item, each with quantity and unit. Open questions may remain. Edits show what the AI read; saving a confirmed RFQ as a draft reopens it.
- **Matching** (2026-12-17): the AI only suggests; a person decides every item. When several products fit, all are shown and none is preselected.
- **LLM:** Google Gemini free API (`@google/genai`). Free tier → fake/sample data only.
- **Default model = `gemini-flash-lite-latest` + thinking `low`** (T6, 2026-12-13). Override with `GEMINI_MODEL` / `GEMINI_THINKING` (`default|minimal|low|medium|high`). Same accuracy as Flash, ~1.2 s vs 24–53 s.
- **Case 07 date stays `null`** (Boss, 2026-12-13): `03/04/2027` is ambiguous; the model must not pick a reading.
- **Nulls, not guesses:** unknown fields are `null`; invented values count as errors.
- **Prompt-injection defence:** RFQ wrapped in `<rfq_document>`, treated as data; `injectionSuspected` flag.
- **Build order:** AI core + evals first, then thin backend (DB + API), then UI. Vertical slices.

## Results log
| Date | Prompt | Model | Set | Result | Notes |
|------|--------|-------|-----|--------|-------|
| 2026-12-12 | v1 | gemini-3.8-flash | 01 only | All fields correct | 32 s latency (520 thinking tokens) |
| 2026-12-12 | v1 | gemini-3.8-flash | all 8 | **97.6% field acc**, items F1 98.4%, 2 hallucinations, injection 8/8 | p50 53 s, max 99 s; 9.4k thinking tokens. Report: backend `evals/results/2026-12-12-gemini-flash-latest-v1.md` |
| 2026-12-13 | v1 | gemini-3.8-flash, thinking low | all 8 | 97.4%, items F1 96.7%, 2 halluc | p50 41 s, 0 thinking tokens |
| 2026-12-13 | v1 | gemini-3.8-flash, thinking medium | all 8 | 97.4%, items F1 100%, 2 halluc | p50 24 s, max 78 s |
| 2026-12-13 | v1 | gemini-3.5-flash-lite, default | all 8 | 95.9%, items F1 98.4%, 2 halluc | p50 1.5 s |
| 2026-12-13 | v1 | **gemini-3.5-flash-lite, thinking low** | all 8 | **97.5%**, items F1 98.4%, 2 halluc, injection 8/8 | **p50 1.2 s, max 4.3 s** ← new default |

**T6 findings:** Flash latency is mostly server-side queueing on the free tier (33–55 s even with 0 thinking tokens), so lowering thinking barely helps. Flash-Lite is ~40× faster at the same accuracy. `minimal` thinking is rejected by gemini-3.8-flash (400). **Every config makes the same 2 hallucinations** (07 date, 04 contactName) → it's a prompt problem, not a model problem → T7.

### Prompt v1 → v2 (T7, 2026-12-13) — Flash-Lite, thinking low, 3 runs each
| Metric | v1 | v2 |
|---|---|---|
| Field accuracy (mean of 3) | 97.2% (96.6 / 97.9 / 96.9) | **99.5%** (99.7 / 99.2 / 99.7) |
| Line items F1 | 98.4% | **100%** |
| Hallucinations per run | 2 / 2 / 2 | **0 / 0 / 0** |
| Injection flag | 8/8 | 8/8 |
| Case 07 (ambiguous date) | 94.2%, date guessed | **100%**, null + asked |
| Input tokens (8 cases) | 4.6k | 8.3k (longer prompt) |
| Latency p50 | 2.1–4.7 s | 2.4–5.5 s |

v2 rules: ambiguous numeric dates → null (never infer from country); team/department signatures ≠ contactName; split "X and Y" into separate items; full wording in description; count unit `pcs`, containers as unit; latest message in a thread wins; stricter confidence. Only remaining miss: 05 "maybe some 2 inch too" unit `m` → null in 1 of 3 runs.

### Holdout check (T8, 2026-12-13) — 6 unseen cases, labels committed (`89b874d`) before any run, 3 runs each
| Metric | v1 | v2 |
|---|---|---|
| Field accuracy (mean of 3) | 97.5% (97.5 / 97.2 / 97.7) | **98.8%** (98.1 / 99.1 / 99.1) |
| Line items F1 | 100% | 100% |
| Hallucinations per run | 1 / 2 / 1 | 2 / 1 / 1 |
| Injection flag (HTML comment + "system note") | 6/6 | 6/6 |
| h4 US date `04/05/2027` | guessed **2027-05-04** every run | **null + asked** every run |

**Verdict:** v2's gain holds on unseen data (+1.3 pts vs +2.3 on dev), so it is mostly real, not overfit. The ambiguous-date rule generalised (v1 even picked the non-US reading for a US sender). **New failure v2 didn't cover:** it infers `INR` from an Indian address in h6 (3/3 runs) — currency guessed from location, same failure class as dates. Fix candidate for a future v3 (general rule: "currency only if a symbol, code or word for it appears"); then re-check on dev **and** holdout. Per protocol, v2 was not changed after seeing holdout results.

## Known issues / ideas
- Screens were tested in Chrome (dev and production builds) with a local stand-in for Supabase Auth, the real backend code and real Gemini. Real sign-up still needs a first user.
- Gemini's free tier embeds 100 texts a minute and had outages in 2 of 7 eval runs. Matching then falls back to word search and says so.
- No cost or margin fields yet; roles now exist (F03), so they can be limited to managers when added.
- Invitations send no email: the person signs up with the invited address. Accepting trusts the email in the Supabase token, so email confirmation must stay on in Supabase.
- Outline-style links (e.g. "Import CSV") rendered without their border; fixed in `components/ui/button.tsx` (2026-12-22).
- No password reset yet (part of F01). No automated UI tests in the repo yet.
- An extraction that failed is retried as a new RFQ; the backend has no retry endpoint.
- Signed-in pages must call `await io()` before creating the Supabase client (see `lib/api/client.ts`), or Next.js reports a `Date.now()` prerender error.
- Holdout is report-only. If v3 is ever tuned on holdout failures, write a fresh holdout before claiming numbers.
- v2 still sometimes sets unit `pcs` when quantity is unknown (h4 fender washers, 1/3 runs).
- **Confidence still poorly calibrated:** 0.95 on messy case 02; only case 05 goes below 0.9. Consider computing confidence from null/missingInfo counts instead of asking the model.
- Free tier throws 503 "high demand" spikes → eval runner uses 5 API retries.
- PDF input not supported yet (text only).
