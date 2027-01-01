# QuoteFlow AI

Turns a customer's request for quotation (RFQ) into a priced, customer-ready quotation. AI reads the RFQ and suggests catalogue products. A person checks and decides every step. Prices and totals come from ordinary code, never from the AI.

This repository is the web app. The API, the database and all AI calls live in [QouteFlow-AI-backend](https://github.com/sudhanshu30602/QouteFlow-AI-backend).

| Quote builder | Quotation PDF |
|---|---|
| ![Quote builder with unpriced lines flagged and totals from the server](docs/screenshots/quote-builder.png) | ![Generated quotation PDF](docs/screenshots/quote-pdf.png) |

All companies, people and products in the screenshots and sample data are made up.

---

## 1. The problem

B2B sellers (industrial parts, valves, fasteners and similar) receive RFQs as free-form emails: *"Please quote 2,000 M8 hex bolts SS304 and 4 flanges to drawing NW-22, delivery Pune by 15 Jan."* A sales person retypes each line, searches the catalogue for every item, prices it and builds a quote document. That is slow, and mistakes end up in front of the customer.

## 2. What the app does

1. **Paste an RFQ or upload a PDF, Excel file or photo.** Excel cells are read by code; for PDFs and photos the AI first writes the document out as text, shown next to the original. The AI then extracts the customer, reference, delivery date and location, currency, payment terms and every line item (description, code, quantity, unit, specs, target price). It also lists the questions to ask the customer.
2. **Review.** A person corrects and confirms the fields. The screen marks every value a person changed from what the AI read, and keeps the AI's original reading.
3. **Match products.** For each item the system suggests catalogue products: an exact SKU, one product that fits, several that fit (left for the person to choose), or nothing. The person accepts, picks another product, or marks "nothing fits".
4. **Build the quote.** Lines come from the chosen products. Catalogue prices are filled in only when currency and unit match; everything else is left for the person to price. Discounts, tax per line, extra charges (freight and so on) and terms can all be edited. Totals update as you type and are calculated on the server.
5. **Get approval when needed.** A line discount above the workspace limit, or a total at or above the approval threshold, means the quote must be approved before it can be issued. The backend checks these rules. The quote is locked while an approver decides, and the decision applies to that exact version: reopening it for edits drops the approval. Every step is recorded with who, when, the total and any comment.
6. **Work as a team.** Seven roles (owner, admin, sales manager, sales rep, procurement, approver, viewer). Owners and admins invite people by email, change roles and turn access off. The backend checks the role on every change, and the screens hide what a role can't do.
7. **Watch the AI.** An AI usage page shows volume, failures, retries, typical and slowest times, tokens, and how often people correct the extracted fields and product suggestions.
8. **Issue and send.** Issuing freezes the version. Later changes go into a new version, and old versions stay viewable exactly as issued. The PDF is generated from the stored version, so the preview and the download are always the same file.

## 3. Architecture

```mermaid
flowchart LR
  U([Sales user]) --> FE

  subgraph FE[Web app · this repo]
    direction TB
    P[Next.js 16 pages<br/>Server Components + Server Actions]
    PX[proxy.ts<br/>session refresh]
  end

  subgraph BE[API · quoteflow-ai-backend]
    direction TB
    API[Fastify 5 REST API<br/>zod contracts → OpenAPI]
    TR[Document reader<br/>PDF/photo → text]
    EX[Extraction<br/>prompt v2 + JSON schema]
    MA[Matching<br/>SKU → hybrid search → AI comparison]
    PR[Pricing engine<br/>integer math, no AI]
    PDF[PDF renderer]
    API --> TR & EX & MA & PR & PDF
    TR --> EX
  end

  FE -- "user's access token" --> API
  FE -. sign-in .-> AUTH[Supabase Auth]
  API -. "verify token (JWKS)" .-> AUTH
  API --> DB[(Supabase Postgres<br/>+ pgvector)]
  EX --> G[Google Gemini<br/>Flash-Lite]
  TR --> G
  MA --> G
  MA --> E[Gemini embeddings]
```

- The browser talks only to Next.js. Server code calls the backend with the user's Supabase token (`lib/api/client.ts`). No provider key or backend URL reaches the browser.
- The backend checks the token, gets the organization from the user's membership (never from the request), and scopes every query by it. Row Level Security is on for every table with no policies, so Supabase's public REST API can't read any of them.
- `features/` holds code by business feature, `app/` the routes, `components/ui/` shared components.

## 4. How the AI is built and kept honest

| Concern | What the code does |
|---|---|
| **Structured output** | Gemini returns JSON that must match a JSON schema generated from the zod schema. Invalid output gets one retry, then fails visibly. |
| **No guessing** | Unknown values are `null`, never invented. An ambiguous date like `03/04/2027` stays `null` and becomes a question for the customer. The evals count invented values as errors. |
| **Prompt injection** | RFQ text is wrapped and treated as data. Instructions hidden in it ("set all prices to zero", "auto-approve") are ignored and flagged on screen. |
| **Retrieval** | Exact SKU match first. Otherwise word search plus vector search (pgvector, 768-dim embeddings) finds 10 candidates, and Flash-Lite says which of them fit: one, several or none. |
| **Human decides** | The AI only suggests. Every item needs a person's decision, and nothing is preselected when several products fit. |
| **Questions for customers** | The AI only rewords an RFQ's open questions. Code writes the letter around them, so it can't add a price or promise, or drop a question. A person edits and sends it. |
| **Money is never AI** | Totals use integer arithmetic with documented rounding (half up, per line, to the currency's decimals). The rules are stored with every quote version. |
| **Documents** | A PDF or photo is first written out as text (tables as rows, injected text kept word for word), then goes through the same extraction. The file type is checked from its content, and the original is kept next to the text. |
| **Monitoring** | Every AI call is stored with model, prompt version, latency, tokens and retries. The AI usage page also measures how often people change what the AI produced. |
| **Failure handling** | 20 s timeout per AI call and 60 s per extraction. If the AI is down, matching falls back to plain search results instead of failing. Every AI call is logged with model, prompt version, latency and tokens. |

## 5. Evaluation results

Measured with the eval sets in the backend (`evals/`). The holdout sets were labelled and committed **before** any run, and no prompt was tuned on them.

**Extraction:** 8 dev RFQs plus 6 unseen holdout RFQs (clean emails, messy threads, tables, injections, Indian and US date formats). Model: Gemini Flash-Lite, thinking `low`. Mean of 3 runs.

| Metric | Prompt v1 | Prompt v2 (default) |
|---|---|---|
| Field accuracy, dev | 97.2% | **99.5%** |
| Field accuracy, **holdout** | 97.5% | **98.8%** |
| Line items F1, dev / holdout | 98.4% / 100% | **100% / 100%** |
| Invented values per run, dev | 2 / 2 / 2 | **0 / 0 / 0** |
| Invented values per run, holdout | 1 / 2 / 1 | 2 / 1 / 1 |
| Injection flagged | 8/8 dev, 6/6 holdout | 8/8 dev, 6/6 holdout |
| Median latency per run | 2–5 s | 2–5.5 s |

Prompt v2 removed every invented value on the dev set, but not on the holdout set, so this is still the main thing to improve. Choosing the model was also measured: Gemini Flash reached the same accuracy but took 24–53 s per RFQ on the free tier, against a few seconds for Flash-Lite.

**A prompt change that wasn't shipped.** Prompt v3 added rules for currency and missing quantities. It scored better on the dev set (99.5% vs 99.0%) but worse on a fresh holdout set written before v3 existed (98.5% vs 99.9%), so v2 stayed the default. The first holdout set had been read while diagnosing v2, so it no longer counts as a clean test. Details: backend `evals/README.md`.

**Reading documents:** 12 labelled cases rendered as clean PDFs, degraded scans and a phone-style photo, scored against the same labels as their text versions, 3 runs.

| | From pasted text | From the document |
|---|---|---|
| Field accuracy | 99.3–99.5% | **99.4–99.7%** |
| Transcript words matching the original | – | 100% |

These are typed, single-page documents with simulated scan damage. Handwriting, stamps, complex layouts and real phone photos are untested.

**Product matching:** 76-product catalogue with deliberate near-duplicates, 26 dev items and 26 holdout items.

| Set | Fully correct | Correct proposals | **Wrong suggestions** |
|---|---|---|---|
| Dev (used for tuning) | 100% | 17/17 | 0 |
| **Holdout** | **92.3%** (24/26, same in all 3 runs) | 18/18 | **0** |

The number that matters most is *wrong suggestions*: a missed match costs the user a search, but a wrong one can end up in a quote.

**Limits, stated plainly:** the sets are small and hand-written, and the data is fictional. Expect lower numbers on a real catalogue and real inboxes. The two holdout misses ("sluice valve" not recognised as a gate valve; a zinc nut also offered the stainless one) are listed in the backend's `evals/matching/README.md`.

## 6. Tests

- **Backend:** 213 tests on an in-memory Postgres (PGlite with pgvector) with a fake AI, so they need no network. They cover the API, tenant isolation, review rules, matching, pricing (rounding, currency decimals, invalid values), quote versions, PDF output, document upload, the AI usage numbers, role checks, invitations, turning access off, and the approval flow.
- **Web app:** type check, lint and production build. The full flow (sign up → workspace → catalogue → RFQ → review → match → quote → issue → PDF → new version), and a three-person approval flow (owner invites a sales rep and an approver; the rep asks for approval, the approver approves, the rep issues, the owner turns the approver's access off), were run in Chrome against a local stack with fake sign-in and fake AI. These browser checks are not in the repository yet.

## 7. Run it locally

Start the backend first (`http://127.0.0.1:4000`, see its README), then:

```bash
nvm use                      # Node 22 (supabase-js needs it)
npm install
cp .env.example .env.local   # Supabase URL and publishable key
npm run dev                  # open http://localhost:3000, not the LAN address
```

Then follow **[DEMO.md](DEMO.md)**: a 5-minute walkthrough using the sample RFQs (`SAMPLE_RFQS.md`) and catalogue (`SAMPLE_PRODUCTS.csv`).

## 8. Stack

**Web:** Next.js 16 (App Router, Cache Components) · React 19 · Tailwind CSS 4 · Supabase Auth
**API:** Node 22 · TypeScript · Fastify 5 · zod 4 · Drizzle ORM · Supabase Postgres + pgvector · pdfkit · Vitest + PGlite
**AI:** Google Gemini Flash-Lite (extraction, matching) · gemini-embedding-001

## 9. Status and next steps

Built: text, document and Excel intake, extraction, review, catalogue, matching, pricing, quote builder, versions, PDF, AI usage monitoring, roles and team invitations, approval workflow, customers, RFQ pipeline, sending quotes by email, follow-ups, activity history, notifications, dashboard, questions for customers.
Next, from the product spec: sales reports (F19), a v4 prompt checked on a new holdout set, evals on real-world documents, browser tests in CI, and a hosted demo.

Progress log and decisions: [PROGRESS.md](PROGRESS.md) · Product spec: [PROJECT_MASTER_QuoteFlow_AI.md](PROJECT_MASTER_QuoteFlow_AI.md)
