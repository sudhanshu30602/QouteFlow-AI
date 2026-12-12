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
| 5 | Eval runner + scoring + results table | ⬜ Next | `evals/run.ts` |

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

## Known issues / ideas
- Case 07 date `03/04/2027`: labelled `null` (ambiguous) per prompt rule 4; a German reader would say 3 April — revisit if the model disagrees.
- High latency from thinking tokens → compare thinking budget and Flash-Lite in evals.
- PDF input not supported yet (text only).
