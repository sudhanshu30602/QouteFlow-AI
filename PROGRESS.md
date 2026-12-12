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
| 6 | Latency: thinking level / Flash-Lite comparison | ⬜ Next | eval runs per config |
| 7 | Prompt v2 from baseline errors → before/after | ⬜ | `PROMPT_VERSION=v2` |

**Branch:** `feat/extraction-engine`

## Decisions
- **LLM:** Google Gemini free API (`@google/genai`). Default model `gemini-flash-latest` (override `GEMINI_MODEL`). Free tier → fake/sample data only.
- **Nulls, not guesses:** unknown fields are `null`; invented values count as errors.
- **Prompt-injection defence:** RFQ wrapped in `<rfq_document>`, treated as data; `injectionSuspected` flag.
- **Build order:** AI core + evals first, then thin backend (DB + API), then UI. Vertical slices.

## Results log
| Date | Prompt | Model | Set | Result | Notes |
|------|--------|-------|-----|--------|-------|
| 2026-12-12 | v1 | gemini-3.8-flash | 01 only | All fields correct | 32 s latency (520 thinking tokens) |
| 2026-12-12 | v1 | gemini-3.8-flash | all 8 | **97.6% field acc**, items F1 98.4%, 2 hallucinations, injection 8/8 | p50 53 s, max 99 s; 9.4k thinking tokens. [report](evals/results/2026-12-12-gemini-flash-latest-v1.md) |

## Known issues / ideas
- Case 07 date `03/04/2027`: labelled `null` (ambiguous). **Model disagreed** → returned 2027-04-03 (German reading). Decide: keep null (prompt v2 must say "slash dates with day & month ≤ 12 are ambiguous") or relabel.
- Baseline misses: 02 unit "lengths" vs `pcs`; 04 invented contactName "Facilities Team"; 05 merged elbows + tees into one item.
- Confidence is poorly calibrated: 0.98 on case 07, which contains a hallucination.
- **Latency is the main problem:** p50 53 s → compare thinking level low / Flash-Lite (T6).
- PDF input not supported yet (text only).
