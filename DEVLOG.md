# Dueflow dev log

## 2026-12-18 · 01 · Project setup and app shell

**Prompt:** Set up Next.js 14 (App Router, TS, Tailwind), Inter, framer-motion, Supabase client, .env.example. Build the app shell only: sidebar, header, three stat tiles with sample numbers. Board left empty.

**Built:**
- Next.js 14 + TypeScript + Tailwind 3 scaffold, written by hand (folder already had CLAUDE.md, so create-next-app would refuse).
- Inter via next/font. Tailwind theme holds only the CLAUDE.md colours, radii and shadows.
- Supabase client in `lib/supabase.ts` (anon key, no auth). framer-motion installed, not used yet.
- Dark 200px sidebar with the `dueflow` wordmark and nav (Deals, Invoices, Payments, Settings). On mobile it becomes a top bar.
- Header: "Deals" title, Today date chip (Lagos time), green "+ New deal" button (no action yet).
- Stat tiles: Owed to you ₦450,000, Overdue ₦120,000, Paid this month ₦280,000 (sample data).

**Bugs:**
- `tsc` failed on `import "./globals.css"`. npm installed TypeScript 6, which rejects untyped side-effect imports and is newer than Next 14 supports. Fixed by pinning `typescript@5`.
- Without a fix, the Today chip would show the build date on a static page. Fixed with `dynamic = "force-dynamic"` on the Deals page.

## 2026-12-18 · 02 · Hackathon rules and README

**Prompt:** Add a "Hackathon rules" section to CLAUDE.md, rename AI_API_KEY to GEMINI_API_KEY, create README.md, log it. Nothing else.

**Built:**
- Added "Hackathon rules" to CLAUDE.md. Also changed the Stack line from AI_API_KEY to GEMINI_API_KEY, so the file doesn't contradict itself.
- `.env.example`: AI_API_KEY is now GEMINI_API_KEY (server only).
- `.gitignore`: now ignores every `.env*` file except `.env.example`. Before, it only ignored `.env` and `.env*.local`.
- README.md covers what it does, how to run it, AI tools used (Claude Code, Gemini API), and the open-source libraries and their licenses.

**Bugs:** none.

## 2026-12-18 · 03 · Deals page redesign

**Prompt:** Redesign Deals so a first-time visitor gets Dueflow in 5 seconds. Sample deals data, paste panel, "Needs your attention" and "Due this week", deals board, motion, mobile. No new libraries.

**Built:**
- `lib/sample-deals.ts`: 6 fictional deals (Bloom Skincare, Glow Lab, Pocket Plan, Kwara Kicks, Ajo Circle, Tasty Bites Ilorin). Dates are relative to today, so Ajo Circle is always invoiced and 3 days overdue, and Bloom Skincare is always a new offer with 2 unclear terms.
- `lib/deals.ts`: tiles, attention items, due this week and card pills are all worked out from the deals. Nothing is hardcoded. Right now: owed ₦310,000 across 3 deals, overdue ₦120,000, paid this month ₦160,000.
- Dark paste panel with the Pidgin placeholder, channel chips, "Try a sample" (fills the box) and "Analyze deal" (does nothing yet).
- Needs your attention (2/3) and Due this week (1/3). Board with 4 columns; on mobile the columns stack into a list grouped by status.
- Motion: tiles count up over 400ms, attention items stagger in 70ms apart, cards lift 1px on hover. All of it respects reduced motion.

**Bugs:**
- On mobile the top-bar nav couldn't shrink and could push the page wider than the screen. Fixed with `min-w-0` on the nav.
- "Due this week" dates wrapped onto two lines ("Sun 20 / Dec"). Fixed by widening the date column and stopping the wrap.
- On a 390px phone, the textarea cut off the last line of the sample brief. Fixed by making it taller on mobile.
- Testing note: headless Edge won't render narrower than 496px, so I checked 390px by loading the page inside a 390px iframe.

## 2026-12-18 · 04 · Git setup and first push

**Prompt:** git init, check status (no .env.local, only .env.example), commit "Deals page with sample data", push to GitHub main.

**Built:** Repo set up on `main`. First commit `1815e43` pushed to github.com/Habibi-builds/dueflow. Before committing I checked: `.env.example` was the only env file, and a scan for keys found nothing.

**Bugs:** A design-check plugin had left a cache file (`.impeccable/hook.cache.json`, holding a session ID and local paths). Added `.impeccable/` to `.gitignore` so it stays out of the public repo.

## 2026-12-18 · 05 · Deal analyzer API

**Prompt:** Build the deal analyzer on the server with Gemini structured output. Check every risk quote really appears in the message. Add a 5-brief test script. No UI.

**Built:**
- `lib/analyze.ts`: calls Gemini (`gemini-3.8-flash`, the current Flash model per ai.google.dev) with a fixed response schema. The prompt says: never invent, null when not stated, quote word for word, talk like a Nigerian talent manager, no legal language, and ignore any instructions written in the message.
- Check-the-agent step (`verifyRiskQuotes`): an exact quote passes. A quote that differs only in spacing, quote marks or capitals is swapped for the exact text from the message. Anything else is dropped and logged.
- `POST /api/analyze`: takes `{ text }` and returns the deal JSON. Gives a plain error for empty input (400), input that's too long (413), or a Gemini failure (502).
- `npm run test:analyze`: 5 briefs (A to E). Checks the fee, that every quote appears in the brief, that A has a high ad-usage risk, that D lists the fee as missing, and that E has no high risks. Result: 5/5 pass.
- `.env.example` now has `GEMINI_MODEL=gemini-3.8-flash`. README updated.

**Bugs:**
- First test run: Gemini returned 503 "high demand" on 4 of 5 calls. Added retries on 503/429 (waits 1.5s, then 4s). The second run passed 5/5, with one retry along the way.
- Still open: the full run took about 6 minutes, so some calls are slow and there's no timeout yet.

## 2026-12-18 · 06 · Analyzer fixes and review flow

**Prompt:** Add a 25s timeout, tell Gemini to write ₦, rename Habeeb to Tobi, rerun the test. Then build the review flow: localStorage store, Analyze button, `/deals/review` (highlighted quotes, editable fields, risk cards, missing list), save as new offer. Browser-test briefs A and E.

**Built:**
- `lib/analyze.ts`: one 25s limit across the whole analysis, retries included. Errors have a short code (`timeout`, `busy`, `quota`, `failed`) and a message the UI can show as is. The route returns them as `{ error, code }`. The prompt now says to write ₦120,000, never N. Thinking set to LOW.
- Test briefs say "Tobi". The table now has a Time column.
- `lib/store.ts`: saved deals in localStorage and the analysis being reviewed in sessionStorage, all wrapped in try/catch. Also turns an analysis into a deal.
- Paste panel: Analyze calls the API. While waiting it shows a spinner and "Reading the chat…". On error it shows a red message with Try again. On success it goes to `/deals/review`.
- `/deals/review`: the original message with risk quotes highlighted (red for high, amber for medium). Hovering a highlight outlines its risk card, and hovering a card rings its highlight. Also: summary with a language chip, editable deal fields (staggered, amber "Not stated"), risk cards with "Not legal advice", the missing list, Negotiate (disabled), and Save as new offer.
- Deals page: now merges saved deals with the sample deals. A newly saved card animates into New offer with an "X to clarify" pill, and tiles and attention update.
- Browser test (Playwright on Edge, `/api/analyze` mocked): A shows 2 red highlights, E shows none, hover links both ways, the save lands in New offer with "2 to clarify" and survives a reload, the error state works, and there's no sideways scroll at 390px.

**Bugs:**
- With default thinking, every call took over 25s, so all 5 briefs timed out. Setting thinking to LOW got calls down to about 6s.
- **Hit the Gemini free-tier daily limit:** 20 requests per day per model on `gemini-3.8-flash`, and `gemini-3.7-flash` is also used up. Resets in about 17h. Daily-quota 429s no longer retry, and they show "Dueflow has used up today's AI limit". The last test run is 0/5 because of this, not a code fault. The live A/E browser test used mocked responses.
- Deliverables showed "5 storys". Fixed the plural rule (story → stories, box → boxes).
- On phones the hint said "Hover", so it now says "Hover or tap". Highlights can take focus, so tapping works.
- Known: the sidebar links to Invoices, Payments and Settings 404 when Next prefetches them, because those pages aren't built yet.

## 2026-12-18 · 07 · Switchable AI provider and mock mode

**Prompt:** Gemini's free quota is used up. Add AI_PROVIDER (openrouter default, gemini), OpenRouter via fetch with Claude Haiku 5.5, AI_MOCK fixtures, and a "no live AI calls unless I say live test" rule. Build and check mock mode only.

**Built:**
- `lib/ai/`: the analyzer is split up. Shared: `prompt.ts`, `schema.ts` (strict JSON Schema plus `validateAnalysis` shape check), `verify.ts` (quote check), `errors.ts` (25s limit, retries, error codes). Providers: `openrouter.ts` (plain fetch) and `gemini.ts` (unchanged schema and settings). Plus `mock.ts` and `briefs.ts`.
- OpenRouter call: `response_format` json_schema (strict), `provider.require_parameters` so it only reaches endpoints that support structured output, reasoning off, no temperature (Haiku 5.5 rejects non-default values). Settings checked against OpenRouter's docs.
- Every provider, mock included, goes through the same steps: shape check, then quote check. Error codes: 402 (no credits) and daily-limit 429 → `quota`; 429/502/503 → retried, then `busy`; abort → `timeout`; bad key, wrong shape or not JSON → `failed`.
- `AI_MOCK=true`: hand-written results for briefs A–E and the "Try a sample" text, after an 0.8s delay. Any other text gets a placeholder that says it's from mock mode.
- `npm run test:analyze` now always runs in mock mode, whatever is in `.env.local`. `npm run test:analyze:live` is the only way to call a live API.
- CLAUDE.md: added the "live test" rule, and updated the provider and key lines. Updated `.env.example` and README.

**Checks (no live API):**
- Mock test 5/5.
- Offline OpenRouter checks with a fake fetch:
  - Request: the body has the right shape.
  - Replies: fenced JSON is parsed, and an invented quote is dropped.
  - Errors: 402 → quota, 401 → failed, 503 → retried and then succeeds, 429×3 → busy, an error inside a 200 is caught, wrong shape or non-JSON → failed.
  - Timeout: a call that never answers stops at 25.0s.
- Browser (server started with AI_MOCK=true, no route mocking):
  - Try a sample: 1 red and 1 amber highlight.
  - A: 2 red highlights. E: none.
  - Any other text: the placeholder.
  - No requests left localhost.

**Bugs / notes:**
- Severity matching was case-sensitive ("HIGH" counted as medium). Fixed.
- The placeholder result for unknown text still shows "terms look clear" and "nothing missing", because those are the page's standard empty-state lines. Turn mock off for the real demo.
- OpenRouter has not been called live yet. Whether strict mode accepts the nullable type arrays is still unconfirmed; the shape check covers it either way.

## 2026-12-18 · 08 · Practice-mode fix and reply drafter

**Prompt:** In mock mode, the placeholder for unknown text must say "Practice mode: this is not a real analysis" and must not claim the terms look clear or nothing is missing. Then build the reply drafter (API, Negotiate panel, tones, typing, Copy/WhatsApp/Try again, Accept as is, save the last draft). Mock mode only.

**Built:**
- **Practice mode:** unknown text now gets the summary "Practice mode: this is not a real analysis…" and a `practice` flag. The review page then says "Not checked" instead of "terms look clear" or "nothing missing", and the message card says "Not read".
- Shared AI plumbing: the OpenRouter and Gemini calls now take any prompt and schema, so the drafter reuses the same provider switch, 25s limit, retries and error codes. The Gemini analyze schema is unchanged.
- **`POST /api/draft`:** takes `{ kind, tone, deal, risks, missing }` and returns `{ message, addresses }`. The request is checked (kinds and tones, sizes capped).
- **`checkDraft`** (the drafter's check-the-agent step):
  - Removes em dashes, the "hope this message finds you well" opener, name placeholders, and a sign-off left on its own.
  - `addresses` keeps only titles of risks we actually sent, and "accept" replies always have none.
  - Logs replies over 90 words.
- **Mock replies:** brief A and the "Try a sample" text, 4 tones each, built from the deal as edited. Accept replies work for any deal. Other negotiations get an honest practice placeholder.
- **Negotiate panel:**
  - Slides in from the right (300ms, ease-out, no bounce).
  - Tone buttons (Professional, Friendly, Firm, Pidgin); it opens on Pidgin when the brand wrote in Pidgin.
  - The reply types out at 40 chars/sec, and a click skips. Reduced motion shows it at once.
  - "This reply asks about", Copy, Open in WhatsApp, Try again, and "Accept as is" / "Negotiate instead".
  - Escape or clicking outside closes it.
- Saving a deal also saves the last draft (`deal.draft`: kind, tone, message, addresses, time).
- `npm run test:draft` (mock) and `npm run test:draft:live`.

**Checks (no live API):**
- `test:draft` 10/10: under 90 words, no em dashes or banned words, fee included, addresses correct, accept replies with no questions. `test:analyze` is still 5/5.
- Checker against a bad reply: dash, opener and placeholder removed; a made-up and a duplicate address dropped; a 402 maps to `quota`.
- Browser, AI_MOCK=true with no route mocking:
  - Panel slides 1440→980px in about 285ms.
  - About 40 chars/sec typing, and click-to-skip works.
  - Tone switching produces new drafts. Accept as is has no "?".
  - Copy matches the draft, and the WhatsApp link decodes to it.
  - Try again and Escape work, and the saved deal has the draft.
  - The practice wording is right, the panel fills a 390px phone, and no requests left localhost.

**Bugs:**
- The mock accept reply said "by before Friday". Fixed the deadline wording.
- Removing a "[Your Name]" placeholder left a hanging "Best,". Now stripped.
- The shared retry code logged drafts as `[analyze]`. Now `[ai]`.

## 2026-12-18 · 09 · Brand contact details

**Prompt:** Add the brand's WhatsApp number and email to deals. The analyzer extracts them, Nigerian numbers are normalised for wa.me, and the Negotiate panel opens the exact chat or sends by email. Sample deals get made-up numbers. Mock only, test on port 3123.

**Built:**
- **Analyzer:** new `brand_phone` and `brand_email` fields in both schemas, the prompt ("copy exactly, never make one up") and the shape check.
- **`verifyContact` (check-the-agent):** the number's digits and the email must really appear in the message, otherwise they're cleared and logged.
- **`lib/contact.ts`:** `normalizeWhatsApp` turns 08012345678, 8012345678, +234 801 234 5678, 234-801-…, +234 0801… and (0801) … into 2348012345678.
  - It checks for a Nigerian mobile prefix (07x/08x/09x with 0 or 1 next) and the right length.
  - Foreign numbers are accepted only with a leading +.
  - Plus `formatWhatsApp` and `isValidEmail`.
- **Review page:** "Brand's WhatsApp number" and "Brand's email", optional, with no amber "Not stated".
  - Errors show once you leave the field, not while typing.
  - A valid number shows "Opens their chat: +234 …".
  - Save is blocked until a bad number or email is fixed or cleared.
- **Negotiate panel:**
  - With a number: "Open in WhatsApp" opens `wa.me/<number>?text=…`.
  - Without: "Open WhatsApp (choose chat)", plus "Add their number", which closes the panel and focuses the field.
  - With an email: "Send by email" opens `mailto:` with the subject "About the <brand> offer".
- **Saved deals** keep `brandWhatsApp` (normalised) and `brandEmail`. Sample deals use made-up 0800 000 000x numbers (not a mobile range) and `.example` emails (a reserved domain).
- **Test brief F**, a Glow Lab message with a made-up number and email: added to the mock fixtures and `test:analyze`, which checks both are extracted.
- **Separate build folder:** `next.config.mjs` builds into `NEXT_DIST_DIR` when it's set, so a check build never touches `.next` while the dev server runs. `.next-check` is git-ignored, and tsconfig lists its types folder once, so builds don't rewrite tsconfig.

**Checks (mock only):**
- `test:analyze` 6/6. Number normalising checked against 14 inputs.
- Built into `.next-check` while the dev server kept running on 3000 (still answering 200 afterwards).
- Browser on 3123:
  - F: fields prefilled and the panel links point to the exact chat and email, with matching text.
  - A: the choose-chat label and "Add their number" focusing the field.
  - Bad number and email: errors shown, and saving blocked.
  - After fixing: the link updates.
  - Saved deal keeps the contact, mobile has no sideways scroll, and nothing left localhost.

**Bugs:** The first check build rewrote all of tsconfig.json to add `.next-check/types`. Restored the original and added that one entry by hand, so builds leave the file alone now.
## 2026-12-18 · Codex: invoice

**Prompt:** Build a sample-only invoice on feat/invoice, with print-to-PDF, copy text and scoped files.

**Built:** Deal-to-invoice helper with stable numbers, fictional Tobi Adeyemi payout profile, whole-job deliverable line, upfront/payment deductions and payment due dates. Added responsive A4 invoice route, status, copy feedback, missing-deal message and invoice-only print CSS. Added calculation checks and NOTES-invoice.md with Pocket Plan and Ajo Circle manual cases and integration notes.

**Checks:** TypeScript and invoice calculation script passed. Both sample routes and a missing-ID route compiled and returned HTTP 200 on port 3200 in mock mode. Browser host/native pipe unavailable, so desktop, 390px mobile and print-preview visual checks remain unverified, explicitly recorded in the notes. No live AI calls.

**Bugs:** Branch's Deal type predates contact fields on main. Used runtime field narrowing without modifying existing types. Agreed upfront and recorded receipts use the larger deduction so upfront is not subtracted twice. Main was left untouched.

## 2026-12-18 · Codex: payments

**Prompt:** On a new feat/payments branch from feat/invoice, build reminders, pretend-today controls, sample bank-alert matching and a payments page. New files only, mock mode, port 3200; test, commit and push.

**Built:** Pure reminder stages, persistent demo date, mock-only reminder endpoint using existing provider/timeout/error imports, deterministic bank-alert matching with two fake alerts, and Payments UI with explicit match confirmation. Drafts type at 40 chars/sec with skip/reduced motion, Copy and saved-number WhatsApp links. Paid updates use existing store functions, persist sample overrides and avoid duplicate receipts. Added offline tests and NOTES-payments.md for date integration and manual checks.

**Checks:** TypeScript, lint, reminder/payment/API suite and existing invoice tests passed. Offline suite blocks fetch and observed zero network calls. Local HTTP smoke checks passed for /payments and both APIs on 3200 with mock mode. Browser host/native pipe unavailable, so visual/mobile, clipboard, WhatsApp and motion checks remain unverified.

**Bugs / decisions:** Kept sample due dates anchored to the real date while the demo clock advances stages. Re-read stored deals before recording settlement and cancel stale requests on input/storage changes. Ajo Circle uses existing INV-0005. No existing implementation files changed; lib/dates.ts integration is documented for later.

## 2026-12-18 · 10 · Deal page and timeline

**Prompt:** Build the deal page: open from cards and attention buttons; Accept / Negotiate; /api/plan timeline on accept; checkboxes, progress, overdue in red, Post needs the link; Ready to invoice; card animates to its new column. Mock mode, port 3123.

**Built:**
- **/deals/[id]:** brand, status pill, deliverables, money (fee, upfront, balance, paid so far), contact, original message with highlights, risks, saved reply with Copy. Unknown ids get a "can't find this deal" note.
- **Links:** every board card and the Review / Check terms buttons in Needs your attention open the deal.
- **New offer:** Accept deal (green) and Negotiate (the existing reply panel; a new draft is saved with the deal).
- **/api/plan:** deliverables and deadline in, timeline out. Same provider switch, 25s timeout, retries and error codes as the other routes. Deadline is the brand's date, else the latest deliverable date, else today + 7. Mock mode builds the 5 steps by rule. `checkPlan` (check the agent) clamps dates to today..deadline, sorts by date, removes em dashes and makes sure there is exactly one Post step. `npm run test:plan` (mock) / `test:plan:live`.
- **Accept:** calls /api/plan, moves the deal to Active and saves the timeline. If planning fails the deal is still accepted and shows "Make a timeline" / Try again.
- **Timeline:** checkboxes with dates, animated progress bar, overdue steps in red with "N days late". Post asks for the live link (must start with http(s)://) before it ticks. All done shows Ready to invoice, which moves the deal to Invoiced (invoice page comes next).
- **Board move:** a changed deal is remembered in sessionStorage; the board shows it in its old column first, then the card slides to the new one with Framer `layoutId`. A plain reload doesn't animate.
- **Storage:** sample deals can now change too. A changed sample is stored as a copy and keeps its place on the board.
- **Sample data:** short made-up messages for all 6 deals; Bloom has full risk cards (matching the mock drafter); Pocket Plan and Kwara Kicks have timelines (Pocket Plan has a step 1 day late).

**Checks (mock only):** `test:plan` 5/5 (10 days, tomorrow, today, no deadline, past deadline). Built into `.next-check` while the dev server kept running on 3000. Browser on 3123: 30/30, including card and attention links, Negotiate draft saved, accept calls /api/plan once, 5 steps, card moves New offer to Active and Active to Invoiced, overdue step red, bad link rejected, Ready to invoice only when all done, status survives reload, mobile 390 no sideways scroll, nothing left localhost, no page errors.

**Bugs:**
- The link box is `type="url"`, so the browser's own check blocked the form and our error never showed. Added `noValidate`.
- A plan with the Post step dated past the deadline got every later step pushed to the deadline. `checkPlan` now sorts by date instead of pushing dates forward.
- Accepted deals with no risks still said "Worth clarifying before you accept". That section now shows only on new offers or when there are risks.

## 2026-12-18 · 11 · Merge invoice and payments, connect them

**Prompt:** Merge Codex's feat/payments (includes feat/invoice) into main, keep every DEVLOG entry in date order. Apply the notes: pretend today everywhere, Back to deal, Ready to invoice opens the invoice, View invoice, Mark as paid moves the card and updates the tiles, live AI for /api/reminder and /api/match-alert, Draft reminder on overdue deals. Check desktop, 390px and print on 3123 in mock mode.

**Built:**
- **Merge:** feat/payments merged with no code conflicts. DEVLOG conflicted: kept all entries, ordered by commit time (09 contact, Codex invoice, Codex payments, 10 deal page).
- **Pretend today everywhere:** real clock moved to `lib/clock.ts`. `lib/dates.ts` `todayInLagos()` now goes through `lib/demo-date.ts`. The pretend date is also saved in a cookie, so server pages and API routes read it too (`lib/server-today.ts`). Sample deals stay dated from the real day, so moving the date makes time pass: overdue pills, tiles, timelines, invoices and reminder stages all follow it. The header chip says "Pretend today" while one is set.
- **Deal page:** Ready to invoice saves the payment due date and opens `/deals/[id]/invoice`. Invoiced and paid deals have View invoice. Overdue deals show "Brand owes you ₦X. N days late." and Draft reminder (stage from the due date, 4 tones, types out, Copy, Open in WhatsApp).
- **Invoice:** issue date is when the deal was invoiced (was: the day you open it). Overdue is checked against today. Upfront uses the deal's agreed upfront.
- **Mark as paid:** saves the deal in place and tells the board, so the card slides to Paid and the tiles count to the new totals.
- **AI routes:** `/api/reminder` and `/api/match-alert` use the provider switch, timeout, retries and error codes like the others. Live reminders are checked (`checkReminder`: wrong amounts rejected, em dashes and placeholders removed, invoice number and balance added if missing). Live matches are checked (`verifyMatch`). Mock mode keeps Codex's fixtures and rule-based matcher. New `npm run test:payments` (mock) / `test:payments:live`; Codex's tests are now `test:invoice` and `test:reminders`.
- **Payments page:** due dates read "Tue 15 Dec", confirm button is green.

**Checks (mock only):** test:payments 21/21, test:reminders and test:invoice pass, test:plan 5/5. Built into `.next-check` with the dev server still running on 3000. Browser on 3123: payment flow 30/30 (Ajo overdue, Draft reminder in two tones, View invoice, print hides sidebar and buttons on a white A4 page, Back to deal, match the Ajo alert, Mark as paid, card Invoiced to Paid, tiles change, Ready to invoice opens the invoice, pretend today +4 moves Ajo to 7 days late and the reminder to Firm, reset, 390px with no sideways scroll on deal, invoice and payments). Deal page suite 30/30 again. Nothing left localhost.

**Bugs:**
- Codex's invoice used the day you opened it as the issue date, so a past invoice looked newly issued. Now uses invoicedOn.
- Mark as paid used saveUserDeal, so the board never animated the card. Now upsertDeal plus markMoved.
- The payments page dated sample deals from todayInLagos, which now follows the pretend date. Switched to the real clock.
- My test's card lookup matched the "Review" link (same URL) instead of the board card. Scoped selectors to the board.

## 2026-12-18 · 12 · Payments fixes, Invoices and Settings pages

**Prompt:** Fix: paid deals on Payments show ₦0; drafts say "Sample draft" even with live AI. Build /invoices and /settings on main (ignore feat/pages). Check desktop and 390px on 3123.

**Built:**
- **Payments:** a paid invoice shows the amount that came in and "Paid on <date>" instead of the zero balance.
- **Draft labels:** `/api/draft` and `/api/reminder` now return `practice: true` when the answer came from mock mode. One `DraftLabel` shows "Practice draft. Written by hand for the demo, not by AI." for mock and "Draft. Review before sending." for live, in the reply panel, the saved reply, the deal-page reminder and the Payments reminder. Saved drafts keep the flag.
- **/invoices:** every invoiced and paid deal (samples plus saved): number, brand, amount, issued, due, status pill (Paid / Due / N days late). Late first, then due, then paid. Rows open `/deals/[id]/invoice`. Totals tiles: outstanding, overdue, paid. Empty state links to Deals. Table on desktop, stacked rows on mobile. Maths in `lib/invoice-list.ts`.
- **/settings:** "Your profile" (sample creator profile from the invoice, read only, Sample label). "Demo controls": pretend-today picker and Use real date, plus "Reset demo data", which asks first (dialog, Escape cancels, focus on Cancel), clears every `dueflow.` key in local and session storage plus the pretend-date cookie, and reloads. "About" with "AI can make mistakes. Check before you send."
- **Header:** the "+ New deal" button can be hidden; Settings hides it.

**Checks (mock only):** test:analyze 6/6, test:draft 10/10, test:plan 5/5, test:payments 21/21, test:reminders and test:invoice pass. Built into `.next-check`, dev server on 3000 untouched. Browser on 3123: new suite 27/27 (paid row, practice labels in 4 places, invoice rows and totals, row link, saved deal appears after Ready to invoice, pretend date from Settings moves Ajo to 8 days late on Invoices, confirm dialog, Escape keeps data, reset clears keys and cookie, 390px with no sideways scroll on Invoices, Settings and Payments), empty state checked, earlier suites 30/30 and 30/30 again. Nothing left localhost.

**Bugs:**
- Settings: the profile card stretched to the height of the Demo controls card. Cards now align to the top.
- The reset dialog's hover colour wasn't in the palette. Uses opacity instead.
- My reset test looked for "Pretend today" anywhere on the page and matched the picker's label. Now checks the header chip.

## 2026-12-18 · 13 · Live test

**Prompt:** Live test: run test:analyze:live, test:draft:live and test:payments:live once each.

**Ran:** OpenRouter, `anthropic/claude-haiku-5.5`, each script once.
- `test:analyze:live`: 6/6. Every fee right, every risk quote found word for word in the brief (0 dropped), brief F's phone and email extracted. 2.8s to 6.8s per brief.
- `test:draft:live`: 10/10. All under 90 words, no em dashes, fee correct, accept replies address nothing.
- `test:payments:live`: 21/21. 10 reminders (5 stages, friendly and Pidgin) all carry INV-0005, ₦120,000 and the due date. Alert matching: sample match and the bank-shorthand alert ("Amt:120,000.00 CR ... AJO CIRCLE LTD", which the mock rule-based matcher misses) matched INV-0005; unmatched, debit and partial alerts correctly got no match.

**Noticed (not changed):** several live reminders open with "hope you're doing well". The check only strips "I hope this message finds you well"-style openers, so these pass. Worth tightening the prompt if it bothers you.

## 2026-12-18 · 14 · Fintech redesign, mobile first

**Prompt:** Full visual redesign to a clean, mobile-first fintech style, like an iPhone banking app. UI only: no changes to logic, data, store or API. Update the CLAUDE.md design section.

**Built:**
- New palette and tokens: page #F7F7F8, white cards, hairline borders, green #16A34A as the only accent, plus red for late and amber for to clarify.
- Status is now a tinted circle icon with coloured text, not filled pills.
- Added `lucide-react` for icons.
- Desktop: a white sidebar with a "New deal" button.
- Mobile: a sticky header (search, bell) and a bottom tab bar with a raised green "+". The "+" opens a bottom sheet with the paste box. On desktop the same sheet is a centred dialog.
- Home hero:
  - "Owed to you" with an eye toggle that masks every amount, saved across visits.
  - A green "paid this month" line.
  - A money flow chart in plain SVG and Framer Motion. Its data comes from `getMoneyFlow()` in lib/deals.ts, a read-only helper. Lines draw in, there are range pills (1W, 1M, 3M, 1Y, All) and a hover/tap tooltip, and it works with the keyboard.
- Home also has "Needs attention" (2 rows plus "Show more"), deals as list rows with filter pills, and a List / Board toggle on 1024px and wider.
- Page content fades between routes. Rows fade and rise. Buttons press down 1px.
- Other pages restyled to the same language. Invoice print is unchanged; app chrome is hidden in print.

**Checked:**
- In mock mode on port 3123, a new browser test of the redesign passed 34/34 at 390px and desktop. It covers the eye mask, chart redraw and tooltip, filters, board toggle, sheet, tab bar, search, 44px touch targets, reduced motion and print.
- The earlier deal, payment-flow and page suites passed 30/30, 30/30 and 27/27.
- Mock test scripts all pass: analyze 6/6, draft 10/10, plan 5/5, payments 21/21, reminders and invoice.

**Bugs found and fixed:**
- The chart restarted its draw-in on every resize. It is now keyed on range only.
- Two navs were both labelled "Main", so the tab bar is now "Tab bar".
- Amount asides ("₦100,000 paid") weren't masked by the eye toggle.
- The mobile wordmark link was only 25px tall. It is now 44px.
- The sheet re-ran its open effect when the parent re-rendered. It now keeps onClose in a ref.

## 2026-12-18 · 15 · Final polish: chart, filler openers, live check, README

**Prompt:** Smooth chart with 3 months of past paid deals and default 3M; no filler openers in replies and reminders; check every page on the live Vercel site for console errors; live test reminder drafts only; rewrite README for judges.

**Built:**
- **Sample history:** 9 past paid jobs (fictional brands, ₦30,000 to ₦180,000, 2 of them paid in two parts) spread over the last 3 months (`PAST_JOBS` in `lib/sample-deals.ts`). They take invoice numbers INV-0007 to INV-0015, so existing numbers like INV-0005 don't change.
- **Chart:**
  - The line already used a monotone curve, but it went through every day, so flat days made steps. It now bends only on the days the total changes, so the rise is smooth and still passes through every real total.
  - The hover dot sits on the drawn line.
  - Default range is 3M.
- **Home (desktop):** "Due this week" now sits right under "Needs attention" instead of being pushed down by the longer deal list.
- **Filler openers:**
  - New `lib/filler.ts`, used by both the draft and reminder checks. It removes "hope you're doing well", "hope this finds you well", "just checking in", "how are you", the Pidgin versions and similar.
  - It only removes a clause if it is pure filler; a clause with a number or ₦ is kept.
  - Both prompts now say "start with the point".
  - The tests fail on any filler phrase and include offline cases.
  - New `npm run test:reminders:live` runs only the live reminder drafts.
- **README:** rewritten for judges. Live link, screenshot, tour, AI routes and checks, test tables, how it was built, limits.

**Checks:**
- **Live site:** dueflow-coral.vercel.app, 8 pages (home, review, 2 deals, invoice, invoices, payments, settings) at desktop and 390px. 0 console errors, 0 page errors, 0 failed requests. API calls were blocked during the check, so no AI was called.
- **Live test (reminders only):** 10/10. Every reminder starts with the point ("Hi Ajo Circle team, a quick heads-up that invoice INV-0005...").
- **Mock tests:** analyze 6/6, draft 10/10, plan 5/5, payments 26/26, reminders and invoice pass.
- **Browser on 3123:** redesign 34/34, deal page 30/30, payment flow 30/30, pages 27/27. The test counts were updated for 15 deals, 10 paid and 11 invoices. Paid this month is ₦375,000 and paid invoices total ₦825,000, both checked by hand.

**Bugs:** "Due this week" fell below the fold on desktop once the deal list got longer (the deal list spanned two grid rows and stretched them). Fixed by stacking the right column.

## 2026-12-18 · 16 · Paystack (test mode) to confirm payments

**Prompt:** Add Paystack, test mode only. The secret key is server only, missing means hidden, and anything that isn't sk_test_ is refused. Plain fetch. /api/paystack/init, /api/paystack/verify (paid only if success, exact balance in kobo, NGN), pay button and copyable link on the invoice, /pay/return marks paid, Check Paystack on the deal and Payments, "Confirmed by Paystack" on paid deals. README, DEVLOG, test with the test card on localhost, commit and push.

**Built:**
- `lib/paystack.ts` (server only):
  - Key check: missing means off, not `sk_test_` means refused.
  - Initialize and verify calls, with a 15s limit.
  - `checkTransaction`, the verify rule. Paid only if the status is "success", the currency is NGN, the reference matches, and the amount equals the `expected_kobo` that init wrote into the transaction's metadata.
- Routes:
  - `GET /api/paystack/status` returns `{ enabled }`.
  - `POST /api/paystack/init { dealId, deal }`.
  - `GET /api/paystack/verify?reference=`.
  - Deals live in the browser, so init gets the deal from the page, works out the balance itself, and the page saves the returned reference on the deal (`deal.paystack`).
- Placeholder email is `billing@<brand>.example.com`. Paystack rejects the `.example` TLD our sample emails use, so those become `.example.com`, which is still reserved and never a real inbox.
- `lib/paystack-client.ts`:
  - Status hook: buttons stay hidden until the server says a test key is set.
  - Link maker: reuses the link while the balance is unchanged.
  - `confirmPaystack`: verifies, rechecks the amount against the deal's current balance, then calls `markDealPaid` (now takes optional extra fields, so it saves the Paystack date and channel).
- UI:
  - Invoice: "Pay with Paystack (test)", "Get payment link", the link with Copy link. Hidden in print.
  - `/pay/return`: green tick and "Payment confirmed by Paystack", or "Not paid" with the plain reason.
  - "Check Paystack" on the deal page and Payments rows.
  - "Confirmed by Paystack, 18 Dec, card" on paid deals.
- `.env.example` has `PAYSTACK_SECRET_KEY=`. New `npm run test:paystack` (offline) and `test:paystack:live` (Paystack test API).

**Checks:**
- `test:paystack`: 25/25 offline. Covers:
  - Every verify rule: abandoned, failed, ₦1 short, ₦1 over, USD, not our link, other reference.
  - Live and public keys refused by all routes.
  - Kobo maths, the fields init sends, and bad input.
- `test:paystack:live` (test key): 3/3. A real checkout link for ₦120,000, an unpaid link not counted as paid, an unknown reference treated as an error.
- Browser on 3123, with the test key: 28/28.
  - Real link made, saved and reused. Real unpaid verify shows "Not paid yet" on the deal page and on `/pay/return`.
  - With a stubbed paid answer:
    - A wrong amount isn't marked paid.
    - A paid answer marks the deal paid once (returning again adds nothing).
    - "Confirmed by Paystack" shows on the deal, the invoice and Payments, and the card is under Paid.
    - Check Paystack works from Payments and the deal page.
  - 390px has no sideways scroll, and print hides the controls.
  - A server with no key shows no buttons and init refuses.
- Earlier suites 34/30/30/27, mock tests all pass, 0 console errors.

**Not done here:** the actual test-card payment. Paystack's checkout is behind a Cloudflare bot check that never clears in an automated browser, and I didn't try to get around it. So the paid answer was stubbed in the browser test. The card step needs a person in a normal browser.

**Bugs:**
- Paystack rejected `.example` emails ("must be a valid email"). Fixed with `.example.com`.
- My console check blocked every `/api` call, including the new status check, and reported that as errors. It now lets that one GET through.
- On a phone, the invoice number on `/pay/return` broke across lines. It now stays on one line.

## 2026-12-18 · 17 · Final audit before submission

**Prompt:** Walk the judge path on the live site at desktop and 390px and fix anything broken, confusing or ugly. Link preview and favicon. Spinner, plain error and Try again on every AI button. README tour with Paystack and a fresh screenshot. Confirm the cleanup. Run all mock suites.

**Judge path:** home, Try a sample, Analyze, Negotiate (Pidgin), Save, deal page, Accept, tick the timeline, Ready to invoice, invoice, Paystack link, Payments, Check Paystack, Settings, Reset demo data. Walked at desktop and 390px with a script that screenshots every step (mock AI). It ran to the end both times. Changes:
- The sample message named no brand, so the saved deal said "Unnamed brand" on every screen. It now says "na Zest Juice here". Its 2 risky lines are word for word the same, so highlights and checks still hold. The mock fixture matches.
- Saved deals had 20-digit invoice numbers (`INV-15279143910143537316`). They're now 6 digits (`INV-274035`), still stable per deal. Sample numbers are unchanged.
- The invoice page's buttons (Download PDF, Copy invoice text, Back to deal) now match the app style: 44px, rounded, palette colours. The printed invoice is unchanged.
- On Payments, an invoice not yet due said "No reminder scheduled" next to a greyed-out Draft reminder. It now says "Not due yet" and the button appears once a reminder makes sense.
- "Click to show it all" became "Tap to show it all" (it's mostly phones).

**Link preview:**
- Title is "Dueflow · AI business manager for creators", with a page template of "%s · Dueflow". Plain description.
- Open Graph and Twitter card point to `/og.png`, a 1200×630 crop of the fresh `docs/home.png`. `metadataBase` makes the URLs absolute (override with `NEXT_PUBLIC_SITE_URL`).
- Favicon is a green "d" on white: `app/icon.svg`, `app/favicon.ico` (16/32/48) and `app/apple-icon.png` (180). This also fixed the console 404 for `/favicon.ico`.

**Errors:**
- New `lib/api-error.ts`: the page only shows a short text `error` from our own routes. An HTML error page, a platform error object (`{ error: { code } }`, which would have crashed React), "Failed to fetch" or a JSON parse error all become a plain line.
- Payments' bank-alert Match and Draft reminder showed raw `error.message`. Both now have a spinner, a plain message and Try again.
- Paystack client errors are plain too. The server no longer forwards Paystack's own wording ("Paystack said: …"); it logs it and returns a plain line.
- New browser test `errors.mjs`: 8 buttons (Analyze, Negotiate, Accept/plan, Draft reminder on the deal and on Payments, Match, Paystack link, Paystack return), each failed 3 ways (HTML 500, error object 504, dropped connection). 24/24: spinner while loading, plain message, Try again, no raw text, no page errors.

**Cleanup:**
- Only `main` exists, locally and on GitHub. No extra worktree is registered.
- `.env.local` is ignored. Only `.env.example` was ever committed, and it never held a value.
- A scan of all 19 commits found no Paystack, OpenRouter, Anthropic, Google or Supabase key.
- Not done: deleting the leftover `C:\dueflow-invoice` folder. Codex's old dev server (port 3200) still holds it, and the delete was blocked by a safety check, so it's left for you.

**Checks:**
- Browser suites: redesign 34, deal page 30, payment flow 30, pages 27, Paystack 28, errors 24, all passing. Judge path clean at both sizes, 0 console errors.
- Mock tests: analyze 6/6, draft 10/10, plan 5/5, payments 26/26, reminders, invoice, Paystack 25/25.

**Bugs:** my first cleanup script removed the worktree from git but didn't stop the server holding the folder; see Cleanup above.

---

## 18. Small, clean demo set

**Prompt:** Replace the sample data with 3 live deals and 4 paid jobs. Data only, no UI or logic changes. "Reset demo data" must return the app to exactly this set.

**Built:**
- `lib/sample-deals.ts`: Kola Kitchen (new offer, ₦150,000, 2 risks), Lumi Hair (active, ₦90,000, 2 of 5 steps done, next step due in 2 days), Ajo Circle (invoiced, ₦120,000, 3 days late), and 4 paid jobs: Zobo Republic ₦40,000, Naija Fit Club ₦120,000 (two halves), Tasty Bites ₦60,000, Glow Lab ₦150,000. All other samples are gone. Zest Juice stays as the "Try a sample" message.
- `lib/invoice.ts`: sample invoice numbers reordered. Paid jobs are INV-0001 to INV-0004 and Ajo Circle is still INV-0005.
- Ajo Circle's email moved from `.example` to `.example.com`, which is the address Paystack was already being sent.
- Reset needed no code change: it already removes every `dueflow.` key and the pretend-date cookie. There is no saved "dismissed cards" data in the app.

**Totals:** owed ₦210,000, overdue ₦120,000, paid this month ₦150,000. Invoices page: paid ₦370,000.

**Checks:**
- Mock tests: analyze 6/6, draft 10/10, plan 5/5, payments 26/26, reminders, invoice, Paystack 26/26. The invoice test now pins the sample set, its totals, invoice numbers and contacts.
- Browser: redesign 34, deal page 31, payment flow 30, pages 30, Paystack 28, errors 24. Judge path clean at desktop and 390px, 0 console errors.
- Reset test fills the browser with a removed sample deal, a paid Ajo Circle with a Paystack reference, a saved draft, a pretend date and view settings, then checks that exactly the 7 deals come back.

**Bugs:** none in the app. One browser test had a fixed due date and failed a day later; it now follows today's date. Google Fonts was unreachable, so the check build used the Inter files already downloaded on this machine.

---

## 19. Accept opens WhatsApp and returns to Deals

**Prompt:** After accepting, open WhatsApp automatically, show an accepted notification and go back to the dashboard.

**Built:** Accept deal now opens WhatsApp in a new tab with the acceptance written (`lib/accept-message.ts`: a plain template in English or Pidgin, or the saved Accept reply; no AI call). It plans the timeline, returns to Deals and shows "Deal accepted" once, with Open WhatsApp and See timeline links (`components/home/AcceptedNotice.tsx`). If the timeline fails, it stays on the deal so Try again is visible. The deal is saved before WhatsApp opens, in case a phone pauses the page.

**Checks:** deal page 34, errors 24, pages 30, payment flow 30, redesign 34, judge path clean at both sizes. WhatsApp was stubbed, so nothing was sent.

**Bugs:** none in the app. The "Lumi card animates" check failed once because the test looked after the 0.4s window; measured directly, the card moved 4 out of 4 times.
