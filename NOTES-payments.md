# Payments notes

## Scope and integration

- Branch feat/payments starts from feat/invoice in C:/dueflow-invoice. No merge to main.
- Only new files were created, plus the explicitly requested DEVLOG.md append. Existing types, provider code, dates, store, invoice, README and stylesheet were left unchanged.
- lib/dates.ts should eventually use the persisted pretend-today override for the wider demo. Avoid a circular import: demo-date currently imports todayInLagos from dates. First separate the real Lagos clock into its own module, then have the application's today accessor consult the override. This task deliberately changes no existing date helpers.
- Payments uses getToday() for reminder stages and recorded payment dates. Sample deals are generated using the real Lagos date. Existing invoicedOn anchors invoice construction, so moving pretend today does not move due dates. On another real day, unmodified sample fixtures regenerate their relative dates; persisted paid overrides retain their dates.
- Reminder schedule: upcoming covers two and one days before due, due_today is day zero, late_3 covers days 3-6, late_7 days 7-13, and late_14 day 14 onward. No reminder is scheduled earlier than two days before due or on days 1-2 late. Paid deals never get a draft. Unknown/zero collectible balances also have no scheduled draft.
- Agreed upfront is not evidence of receipt. The stage helper considers the deal paid only when its status or recorded receipts say so, rather than a zero balance caused only by an agreed upfront.
- saveUserDeal and mergeDeals already support sample overrides and saved-deal updates. Mark as paid appends the remaining total fee less recorded receipts and sets paid status. This represents settling the whole job, including any agreed upfront not recorded separately. It re-reads saved state to prevent duplicate receipts. Storage failure leaves the UI unpaid and gives a retry message. Reloads reuse the persisted override.
- Ajo Circle is INV-0005 in the existing invoice helper, not INV-0003 from the example copy. All new UI and alert fixtures use its actual number.
- Older samples on this branch have no saved brand phone. The UI offers WhatsApp's choose-chat link; when a normalized saved number is present, the link uses it. Opening WhatsApp never sends automatically.
- Reminder route imports activeProvider, withTimeoutAndRetry and AnalyzeError without changing them. It requires AI_MOCK=true and returns 503 otherwise. No live-provider calls are implemented in this demo route. Fixtures supply stage-specific wording with professional, friendly, firm and Pidgin tones.
- Alert matching is deterministic with no AI calls. It requires one exact full balance, plus the invoice reference or brand, and rejects ambiguous candidates or multiple currency amounts. Debit alerts, reference numbers without a currency marker, and available-balance amounts do not count. This conservative demo does not match partial payments or unlabelled amounts. Semicolons/newlines and currency prefixes NGN, Naira, N and the naira sign are supported. No match is auto-marked paid.
- README and package.json need updates by the integration owner if these routes and the test command should be advertised. They were not edited.

## Validation

Passed:

- TypeScript: node node_modules/typescript/bin/tsc --noEmit --incremental false.
- Lint: Next lint on all new TS/TSX files, no warnings or errors.
- Tests: node node_modules/tsx/dist/cli.mjs scripts/test-reminders.ts. Checks every stage boundary, unknown/paid balances, calendar validation/reset/SSR/blocked storage, persisted/idempotent mark-paid updates, both sample alerts, decimal and substring mismatches, debit/balance/reference rejection, ambiguous matches, 20 reminder variants, route validation, and the mock-only guard. The suite replaces fetch with a throwing stub and asserts zero network calls.
- Regression: scripts/test-invoice.ts passed.
- HTTP smoke checks on localhost:3200: /payments returns 200 with the bank-alert UI; match-alert matches Ajo Circle for NGN 120,000, rejects NGN 42,000 Sample Studio, and reminder returns mock text with the invoice number and amount.
- Browser UI checks remain unverified: browser access host and native pipe are unavailable. No desktop/mobile, clipboard, WhatsApp or animation observations are claimed.

## Manual demo checks when browser access is restored

1. Open http://localhost:3200/payments with AI_MOCK=true. Use Try Ajo Circle alert, then Match. Expect INV-0005, Ajo Circle and NGN 120,000 with an explicit Mark as paid button. Do not mark paid yet.
2. Use Try unmatched alert and Match. Expect no match, with no payment change.
3. For Ajo Circle, set pretend today relative to its displayed due date: minus two days (Due soon), the due date (Due today), plus 3 (Polite reminder), plus 7 (Firm reminder), plus 14 (Final notice). Due date must stay fixed. Reset restores today's Lagos date.
4. Draft reminders in each tone. Check invoice number, exact balance, due date, escalating wording, typing at roughly 40 characters per second, tap/Show full reminder to skip, Copy feedback and the WhatsApp link. With reduced motion enabled, the whole text appears immediately.
5. Mark Ajo Circle as paid using either its row or a matched alert. Expect Paid, zero balance, no reminder button, a brief green ring and persistence after reload. Repeated marks must not add duplicate receipts. Check in a 390px viewport for wrapping and horizontal overflow.

## Files added

- lib/reminders.ts: pure scheduled-stage calculation and labels.
- lib/demo-date.ts: validated localStorage override with real Lagos fallback.
- lib/payments-types.ts: new reminder and alert payload types.
- lib/payment-actions.ts: store-backed, idempotent full-settlement action.
- lib/match-alert.ts: exact currency evidence and conservative invoice matching.
- lib/ai/reminder-mock.ts: stage/tone reminder fixtures.
- lib/ai/match-alert-mock.ts: two fictional bank alerts.
- app/api/reminder/route.ts: validated mock-only reminder endpoint.
- app/api/match-alert/route.ts: validated deterministic alert endpoint.
- app/payments/page.tsx: alert match confirmation, demo date and invoice list.
- app/payments/PaymentRow.tsx: reminder typing/copy/WhatsApp and paid controls.
- scripts/test-reminders.ts: offline helper, storage and API checks.
- NOTES-payments.md: integration decisions, validation and manual demo checks.
