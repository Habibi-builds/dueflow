# Invoice notes

## Manual test cases

Run `AI_MOCK=true npm run dev -- -p 3200` from this branch. This worktree used NEXT_DIST_DIR=.next-invoice so the main agent's server output stays separate.

| Sample | URL | Expected |
| --- | --- | --- |
| Pocket Plan | http://localhost:3200/deals/pocket-plan/invoice | INV-0003; whole job with YouTube integration and 2 reels; total NGN 200,000; received NGN 100,000; balance NGN 100,000; due 7 days after issue. |
| Ajo Circle | http://localhost:3200/deals/ajo-circle/invoice | INV-0005; 2 reels and 3 stories; balance NGN 120,000; explicit due date 3 days before today; Overdue pill. |

For each URL: inspect at desktop width, then 390px width for wrapping and horizontal overflow; use Download PDF and inspect an A4 print preview for a white invoice only, no sidebar or buttons. Copy invoice text and compare totals. Refresh to check stable numbers. Test a missing ID and a browser-saved deal too.

## Checks performed

- Both sample URLs and `/deals/missing-deal/invoice` returned HTTP 200 on port 3200. Route compilation passed. This is a client-rendered page, so HTTP checks alone do not verify the loaded invoice or missing-deal UI.
- `node_modules/.bin/tsc.cmd --noEmit --incremental false`: passed.
- `node_modules/.bin/tsx.cmd scripts/test-invoice.ts`: passed. Covers recorded payments, agreed upfront without double counting, null fees, paid and overdue states, explicit and fallback dates, Net 14, copy text and stable numbering.
- Desktop visual, 390px mobile, clipboard, saved-deal UI and print-preview checks remain UNVERIFIED. Browser inventory returned no browsers or apps: browser access host unavailable; native pipe unavailable. No screenshots or preview were produced.
- No live AI calls. Server explicitly started with AI_MOCK=true on port 3200 only.

## Integration notes, no changes outside scope

- This branch predates main's contact-field additions. Invoice supports optional brandEmail/brandWhatsApp at runtime and analysis.contact_name using the existing types unchanged. Old sample deals have no email or phone, so none is invented.
- Back to deal links to `/deals/<id>`. This branch does not contain the deal-detail route; the other agent must supply it.
- README should mention Codex's invoice contribution and the invoice route when the integration owner updates it. README was left unchanged per task scope.
- Only DEVLOG.md was edited in addition to the explicitly permitted print stylesheet, as specifically requested by the task.
- No item rates exist in Deal, so the invoice uses one whole-job line listing all deliverables. Saved invoice numbers derive from a 64-bit ID hash, with a theoretical hash collision risk; sample numbers are fixed. They do not depend on list order or browser storage.
- Issue date is today in Lagos on opening. It is not persisted. Agreed upfront is labelled as agreed, not falsely represented as received. Deduction is the larger of upfront agreed and total recorded receipts because receipts can include that upfront.
