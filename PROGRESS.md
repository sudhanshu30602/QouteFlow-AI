# QuoteFlow AI — Progress

> Maintained by **Jr**. Updated after every task. Spec: `PROJECT_MASTER_QuoteFlow_AI.md`.

## Current focus
**Step 0 — Extraction engine (AI core, no UI).** Goal: measured extraction accuracy on a fixed RFQ eval set.

| # | Task | Status | Output |
|---|------|--------|--------|
| 1 | Commit scaffold | ✅ Done | `34ade0e` |
| 2 | RFQ zod schema | ✅ Done | `lib/extraction/schema.ts` |
| 3 | Gemini extractor + CLI | ✅ Done | `lib/extraction/extract.ts`, `npm run extract -- <file>` |
| 4 | Eval set (8 RFQs + expected JSON) | ✅ Done | `evals/rfqs/`, `evals/expected/`, `evals/README.md` |
| 5 | Eval runner + scoring + results table | ✅ Done | `evals/run.ts`, `evals/score.ts`, `npm run eval` |
| 6 | Latency: thinking level / Flash-Lite comparison | ✅ Done | `--thinking` flag; default → Flash-Lite + low |
| 7 | Prompt v2 from baseline errors → before/after | ✅ Done | `PROMPTS.v2` (default), `--prompt`, `--label` |
| 8 | Holdout set (new unseen RFQs) to check v2 isn't overfit | ✅ Done | `evals/holdout/`, `--set holdout` |


**Branch:** `feat/extraction-engine` — ✅ merged to `main` (PR #1).

## Step 1 — Backend + database
| # | Task | Status | Output |
|---|------|--------|--------|
| 1 | Supabase project + Next.js client helpers + session proxy | ✅ Done | `utils/supabase/*`, `proxy.ts` (branch `feat/supabase-setup`) |
| 2 | Separate TypeScript backend project (`quoteflow-api`) | ⬜ Next | new repo |

**Decisions (2026-12-14):** backend = **separate TypeScript project** (reuses Step 0 code); DB = **Supabase Postgres** (+ pgvector, storage later). **Node 22 required** (supabase-js needs native WebSocket; `.nvmrc`).

## Decisions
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
| 2026-12-12 | v1 | gemini-3.8-flash | all 8 | **97.6% field acc**, items F1 98.4%, 2 hallucinations, injection 8/8 | p50 53 s, max 99 s; 9.4k thinking tokens. [report](evals/results/2026-12-12-gemini-flash-latest-v1.md) |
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
- Holdout is report-only. If v3 is ever tuned on holdout failures, write a fresh holdout before claiming numbers.
- v2 still sometimes sets unit `pcs` when quantity is unknown (h4 fender washers, 1/3 runs).
- **Confidence still poorly calibrated:** 0.95 on messy case 02; only case 05 goes below 0.9. Consider computing confidence from null/missingInfo counts instead of asking the model.
- Free tier throws 503 "high demand" spikes → eval runner uses 5 API retries.
- PDF input not supported yet (text only).
