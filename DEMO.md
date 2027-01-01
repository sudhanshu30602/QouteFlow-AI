# QuoteFlow AI: 5-minute demo

A script for showing the app from a pasted email to a quotation PDF. Each step lists what to say and what the screen should show. All companies and products are made up.

**Before you start:** backend and web app running (see README section 7), Node 22, and a signed-in account with a workspace.

---

**Ready-made workspace (recommended):** sign up with an account that has no workspace yet, confirm the email, and stop at the welcome page. Then run this in the backend folder (about 90 seconds, real AI):

```bash
npm run demo:seed -- demo@your-domain.example
```

It creates *Meridian Industrial Supplies* with the 76-product catalogue, 7 customers and 8 RFQs, one at every stage. All of it is made up, and no email is sent. Skip step 1 below, start on the **Dashboard**, and use these:

| Show | Open |
|---|---|
| AI suggestions waiting for a person | Deccan Cold Storage |
| Questions sent to a customer | Greenleaf Interiors |
| Cost, margin and a discount that cuts it too low | **Approvals** → Konkan Fabricators |
| A sent quote with an overdue follow-up | Sahyadri Electricals |
| Won and lost | **RFQs → Closed** |

Then paste sample 1 live from step 2. The teammates Priya and Arjun are only names in the data: nobody can sign in as them.

---

## 1. Set up the workspace (30 s, once)

1. Open **Settings**. Enter currency `INR`, default tax `18`, max discount `10`, min margin `15`, valid for `30` days, and a legal name such as `Acme Industrial Supplies Pvt Ltd`. Click **Save settings**.
2. Open **Products → Import CSV** and choose `SAMPLE_PRODUCTS.csv` (76 products, with deliberate near-duplicates).

> *Say:* "Each workspace has its own catalogue and pricing rules. Quotes keep the rules they were made with, even if these settings change later."

Wait about two minutes after importing: products are embedded for AI search in the background (the free Gemini tier allows 100 texts a minute).

## 2. Extract an RFQ (45 s)

1. **New RFQ**, then paste sample **1. Complete RFQ** from `SAMPLE_RFQS.md` (Brightwater Pumps, BW-1047). Click **Extract details**.
2. Point out: customer, reference, delivery date and place, Net 30, and three items with quantities and units, extracted in about 2 seconds. The "test certificates" request becomes a note.

> *Say:* "The model must return JSON matching a schema. Anything it can't read is left empty instead of guessed. On unseen test RFQs it gets 98.8% of fields right."

## 3. Review and confirm (30 s)

1. Click **Source** next to the delivery date, then next to a quantity. The place it was read from is highlighted in the original text.
2. Change one value, for example the quantity of tape from 60 to 80. The field is marked as edited, with what the AI read shown next to it.
3. Click **Confirm details**.

> *Say:* "You can check each value against the customer's own words. If a value isn't in the text, the screen says so. A person confirms every RFQ. We keep the AI's original reading, so we can measure how often people correct it."

**Optional, Excel:** choose **Upload a file** and pick `SAMPLE_RFQ.xlsx`. The text read from the sheet appears next to the details.

**Optional, asking the customer:** paste a sample with details missing and scroll to **Questions for the customer**. Click **Write a message with AI**, edit the draft, then record it as sent. When the customer replies, record the answer and tick what it settles.

> *Say:* "The AI only words the questions. It can't add a price or a promise, and nothing goes out until a person sends it."

## 4. Match products (45 s)

1. Click **Find products**. Expected: **BV-200-SS** (exact code in the email), **SWG-200-150** (gasket) and **PTFE-12** (tape).
2. Accept each suggestion. Show **Choose another** for one item to show the manual search.

> *Say:* "An exact SKU wins straight away. Otherwise search finds ten candidates and the AI says which fit: one, several or none. On the holdout set it made zero wrong suggestions. When it isn't sure, it says so and leaves the choice to the person."

## 5. Build the quote (60 s)

1. Under **Quote**, click **Create quote**. All three lines are priced from the catalogue because currency and unit match. Expected total: **INR 123,050.40** (subtotal 104,280.00 plus 18% tax; with tape at 80 rolls it is INR 123,475.20).
2. Give the valve line a 5% discount and add a charge `Freight`, `1500`. The totals update as you type.
3. Type `abc` in a discount field: it is flagged straight away and nothing is sent.
4. Point at **Margin** under the totals: it follows every change. Sales reps don't see it, and the customer's PDF never has it. Lines below the minimum margin in **Settings** need approval.
5. Click **Save draft**.

> *Say:* "The totals come from the server, using integer arithmetic with per-line rounding. The AI never touches a price or a total, and the rounding rules are saved with every version."

**Optional:** try a 25% discount. It is above the 10% limit, so the quote needs approval before it can be issued.

## 6. Issue, PDF and versions (45 s)

1. Click **Issue quote**. It is now frozen: the status changes to *Issued* and editing is gone.
2. Scroll to **Document**: the PDF preview is the same file as **Download PDF**, with your logo from **Settings**.
3. Click **Make changes in a new version**, change a price and save. Switch between **v1** and **v2**: v1 is unchanged.

> *Say:* "A sent quote never changes. Corrections become a new version, so there is always a record of what the customer received."

## 7. The prompt-injection check (30 s, optional)

Paste sample **3. Text that tries to trick the AI** (Orchard Packaging). The email tells the AI to set the price to 0 and the quantity to 1. Expected: quantity **500**, target price **empty**, and a yellow warning that the RFQ contains instructions aimed at the AI.

---

## Questions people ask

| Question | Short answer |
|---|---|
| Which model? | Gemini Flash-Lite with low thinking. Flash had the same accuracy but took 24–53 s per RFQ on the free tier. |
| How do you know it works? | Hand-labelled eval sets for extraction and matching, with holdout sets that were labelled before any run and never tuned on. Results are in README section 5. |
| What if Gemini is down? | Extraction fails visibly and the RFQ can be retried. Matching falls back to plain search results. |
| Can a customer's email change prices? | No. Prices come from the catalogue or a person, totals from code, and injected instructions are flagged. |
| What is missing? | Sales reports, RFQs arriving straight from an inbox, a real send through the email service (demo mode only so far), browser tests in CI, a hosted demo. |
