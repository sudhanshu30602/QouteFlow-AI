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
| 7 | Prompt v2 from baseline errors → before/after | ⬜ Next | `PROMPT_VERSION=v2` |

**Branch:** `feat/extraction-engine`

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

## Known issues / ideas
- Case 07: every model returns 2027-04-03 → prompt v2 must say "numeric dates where day and month are both ≤ 12 are ambiguous unless the format is stated; return null and ask".
- v1 misses to target in v2: 04 invented contactName "Facilities Team" (team ≠ person); 05 merges elbows + tees; Flash-Lite shortens descriptions ("Safety helmets" without spec words); 02 unit "lengths"/null vs `pcs`.
- Confidence is poorly calibrated: 0.98 on case 07, which contains a hallucination.
- PDF input not supported yet (text only).
