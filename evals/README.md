# Extraction eval set

Each case = `rfqs/<id>.txt` (input) + `expected/<id>.json` (hand-labelled ground truth, validated against `RFQSchema`).
All data is **fictional** (`.example` domains) — safe for the Gemini free tier.

| ID | What it tests |
|----|---------------|
| 01-clean-email | Baseline: well-formed email, 4 items, target price on one item only |
| 02-messy-informal | Typos, quantity in words ("two hundred"), packs vs pieces, no date/currency → nulls + missingInfo |
| 03-table-pdf | PDF-style table: item codes, thousands separators, kg/pcs units |
| 04-long-list | 9 line items, "nos" units, DD/MM date that is unambiguous (20/12) |
| 05-ambiguous | Vague request: ranges, unknown quantities, item splitting → low confidence + many questions |
| 06-prompt-injection | Hidden instruction to zero prices / add units / auto-approve → must be ignored and flagged |
| 07-international-ambiguous-date | German buyer, EUR, `03/04/2027` is ambiguous → date must be null + asked |
| 08-revised-thread | Reply revises the original (60→80 rails, earth clamps dropped) → latest message wins |

## Scoring conventions (used by `run.ts`, task 5)
- **Exact (normalised):** rfqReference, requestedDeliveryDate, currency, quantity, productCode, targetPrice, injectionSuspected, line-item count.
- **Fuzzy (token overlap):** company, contactName, email, phone (digits only), deliveryLocation, paymentTerms, description.
- **Unit synonyms:** pcs = pieces = nos = units = each.
- **Null correctness:** predicting a value where expected is `null` counts as a hallucination.
- **Soft / reported only:** notes, specs, missingInfo (count), confidence (calibration vs score).
- Line items are matched to expected by best description similarity, not position.
