# dueflow

**Live demo: https://dueflow-coral.vercel.app**

An AI business manager for Nigerian creators. Built at Kwara AI Summit 2.0 (Create track).

![Dueflow home: what you're owed, money paid in over 3 months, deals that need attention](docs/home.png)

## What it does

Paste a brand's WhatsApp, Instagram or email message, in English or Pidgin.
Dueflow pulls out the deal, flags the risky lines word for word, and drafts your reply.
Then it plans the work, makes the invoice, takes the payment (Paystack, test mode) and chases late payments.

## The problem

Creators get paid deals in DMs, not contracts. "Balance after campaign" with no date. "Before Friday", but which Friday? No usage terms. Then the brand pays late and the creator chases them alone, while still making content. Dueflow does a manager's job: read the offer carefully, ask the right questions, keep track of the money.

## 2-minute tour

1. On **Deals**, tap **Try a sample**, then **Analyze deal**.
2. The review shows the deal from Zest Juice (fee, upfront, balance, deliverables) and highlights the risky lines in the message, like "balance after campaign".
3. Tap **Negotiate** and pick **Pidgin**. A reply types out, ready to copy or open in WhatsApp.
4. Tap **Save as new offer**. The deal appears on Deals. Open it and tap **Accept deal** when you are happy: WhatsApp opens with your acceptance ready to send, and Deals shows "Deal accepted".
5. Open **Ajo Circle** (3 days late) and tap **Draft reminder**. The reminder gets firmer the later the payment is.
6. Go to **Payments**, tap **Try Ajo Circle alert**, then **Match**. Dueflow finds the invoice the bank alert pays.
7. Tap **Mark as paid**. Ajo Circle moves to Paid and the totals update.
8. Or, instead of step 7, let Paystack confirm it: on Ajo Circle tap **View invoice**, then **Pay with Paystack (test)**. Pay with a Paystack test card and you land back on Dueflow with **Payment confirmed by Paystack**. Ajo Circle moves to Paid.

On a phone, the green **+** in the tab bar opens the paste box. The eye icon on Deals hides every amount.

## How the AI works

Five server routes. The AI key never reaches the browser.

| Route | What the AI does |
|---|---|
| `POST /api/analyze` | Reads the brand's message and returns the deal as JSON: brand, deliverables, fee, upfront, balance, dates, contact, and risks with the exact quote |
| `POST /api/draft` | Writes a reply in 4 tones (professional, friendly, firm, Pidgin), or a short accept |
| `POST /api/plan` | Plans the delivery timeline back from the deadline when you accept |
| `POST /api/reminder` | Writes a payment reminder that fits how late the payment is |
| `POST /api/match-alert` | Matches a pasted bank credit alert to the open invoice it pays |

Every answer is checked in code before you see it:

- **Shape:** the JSON must match a fixed schema, whichever provider answered.
- **Risk quotes:** every flagged line must appear in the brand's message word for word. If it doesn't, the risk is dropped and logged (`lib/ai/verify.ts`).
- **Replies:** em dashes, filler openers ("hope you're doing well", "just checking in") and name placeholders are removed. A reply can only claim to cover risks that were actually flagged; an accept covers none (`lib/draft.ts`, `lib/filler.ts`).
- **Timelines:** dates stay between today and the deadline, in order, with one Post step (`lib/plan.ts`).
- **Reminders:** any amount other than the invoice balance gets the reminder rejected. A missing invoice number or balance is added. Filler openers are removed (`lib/reminder.ts`).
- **Bank alerts:** a match only stands if it's a credit, the amount is the invoice's full balance and is written in the alert, and the alert names the brand or invoice. Nothing is marked paid until you confirm (`lib/match-payment.ts`).

Each call has a 25 second limit, with retries when the provider is busy, and errors come back as a short plain message.

## Paystack (test mode only)

Brands can pay an invoice through Paystack, and Dueflow only marks it paid when Paystack confirms the money. Test mode only: no real money moves.

- **Key:** `PAYSTACK_SECRET_KEY`, server only. It must start with `sk_test_`; a live key is refused and Paystack stays off. With no key, every Paystack button is hidden.
- **Pay link:** `POST /api/paystack/init` asks Paystack for a checkout link for the invoice balance, in kobo (₦120,000 = 12,000,000 kobo). The reference is the invoice number plus a short random suffix (`INV-0005-k3f9a2`), and it's saved on the deal. The invoice page has **Pay with Paystack (test)** and the same link to copy and send to the brand. Plain `fetch`, no Paystack library.
- **Verification:** `GET /api/paystack/verify?reference=` asks Paystack for the transaction. It counts as paid only if the status is `success`, the currency is NGN, and the amount is exactly the balance in kobo that Dueflow set when it made the link (stored in the transaction's metadata). ₦1 short, ₦1 over, another currency or an abandoned payment is not paid, and the page says so plainly.
- **Marking paid:** after checkout Paystack returns to `/pay/return`, which verifies and, if paid, marks the deal paid with the same function as Mark as paid. The page also checks the amount against the deal's current balance. The deal and Payments pages have **Check Paystack** for invoices with a link. Paid deals show "Confirmed by Paystack" with the date and channel.

## Test results

Live runs on OpenRouter, `anthropic/claude-haiku-5.5`, 18 Dec 2026. Rerun them with the scripts under "Run it locally".

| Test | Result | What was checked |
|---|---|---|
| `test:analyze:live` | 6/6 | Every fee right, every risk quote found word for word (0 dropped), phone and email picked up. 2.8s to 6.8s a message |
| `test:draft:live` | 10/10 | Under 90 words, no em dashes, fee correct, accept replies raise nothing |
| `test:payments:live` | 21/21 | 10 reminders carry INV-0005, ₦120,000 and the due date. A bank-shorthand alert matched; debit, partial and unrelated alerts got no match |
| `test:reminders:live` | 10/10 | After the filler-opener rule: no reminder opens with filler |
| `test:paystack:live` | 3/3 | Paystack test API: a real checkout link is made for ₦120,000; an unpaid link is not counted as paid; an unknown reference is an error |

How the live reminders open:

| Stage | Friendly | Pidgin |
|---|---|---|
| Upcoming | Hi Ajo Circle team, a quick heads-up that invoice INV-0005... | Good day Ajo Circle team. Small reminder say invoice INV-0005... |
| Due today | Hello Ajo Circle team, quick reminder that invoice INV-0005... | Good day Ajo Circle team. Dis na friendly reminder say... |
| 3 days late | Hi Ajo Circle team, a quick note on invoice INV-0005... | Good day Ajo Circle team. Dis na small reminder say... |
| 7 days late | Hello Ajo Circle team, this is a reminder that invoice INV-0005... | Good day Ajo Circle team. Dis na reminder about invoice INV-0005... |
| 14 days late | Hi Ajo Circle team, this is a final reminder that invoice INV-0005... | Good day Ajo Circle team. Dis na final reminder for invoice INV-0005... |

Mock runs (no AI calls): analyze 6/6, draft 10/10, plan 5/5, payments 26/26, paystack 26/26 (every verify rule, live keys refused, amounts in kobo), plus the reminder-stage and invoice tests. Browser tests at 390px and desktop: 180 checks across 6 suites (including every AI button failing three ways: spinner, plain message, Try again), plus the full judge path end to end, all passing.

## How it was built

- **Claude Code** was the main agent. It wrote the app with us, one step at a time, during the hackathon.
- **Codex** worked in parallel on its own branches (`feat/invoice`, `feat/payments`): the invoice page, reminder stages, pretend today and bank-alert matching. Claude Code merged them and connected them to the rest ([NOTES-invoice.md](NOTES-invoice.md), [NOTES-payments.md](NOTES-payments.md)).
- Every step, prompt and bug is logged in **[DEVLOG.md](DEVLOG.md)**.

Three real bugs caught along the way:

1. **Every analysis timed out.** With default thinking, Gemini took over 25 seconds a call, so all 5 test briefs failed. Setting thinking to low brought calls down to about 6 seconds.
2. **Old invoices looked brand new.** The merged invoice page used the day you opened it as the issue date. It now uses the day the deal was invoiced, so overdue days are right.
3. **Timelines squashed onto the deadline.** If the AI dated the Post step after the deadline, every later step got pushed onto the deadline. The plan check now sorts steps by date instead.

## AI tools used

- **Claude Code** (Anthropic): built the app.
- **Codex** (OpenAI): built the invoice and payments branches.
- **Claude Haiku 5.5 via OpenRouter**: the AI inside the app (default).
- **Gemini API** (Google, `gemini-3.8-flash`): fallback provider, `AI_PROVIDER=gemini`.

## Open-source libraries

Used as they are. No code copied from other projects.

| Library | Use | License |
|---|---|---|
| [Next.js](https://github.com/vercel/next.js) 14 | App framework | MIT |
| [React](https://github.com/facebook/react) 18 | UI | MIT |
| [Tailwind CSS](https://github.com/tailwindlabs/tailwindcss) 3 | Styling | MIT |
| [Framer Motion](https://github.com/motiondivision/motion) | Animation | MIT |
| [Lucide](https://github.com/lucide-icons/lucide) (`lucide-react`) | Icons | ISC |
| [supabase-js](https://github.com/supabase/supabase-js) | Database client | MIT |
| [@google/genai](https://github.com/googleapis/js-genai) | Gemini API client | Apache-2.0 |
| [tsx](https://github.com/privatenumber/tsx) | Runs the test scripts | MIT |
| [Inter](https://github.com/rsms/inter) | Font, via `next/font` | SIL OFL 1.1 |
| TypeScript, PostCSS, Autoprefixer, ESLint | Build tooling | Apache-2.0 / MIT |

## Run it locally

Node.js 18 or newer.

```bash
npm install
cp .env.example .env.local   # then fill in the values
npm run dev                  # http://localhost:3000
```

| Variable | What it is |
|---|---|
| `AI_MOCK` | `true` uses hand-written answers and makes no AI calls. Use it for development |
| `AI_PROVIDER` | `openrouter` (default) or `gemini` |
| `OPENROUTER_API_KEY`, `OPENROUTER_MODEL` | OpenRouter key, server only. Model defaults to `anthropic/claude-haiku-5.5` |
| `GEMINI_API_KEY`, `GEMINI_MODEL` | Gemini key, server only. Model defaults to `gemini-3.8-flash` |
| `PAYSTACK_SECRET_KEY` | Paystack **test** secret key (`sk_test_...`), server only. Live keys are refused. Empty hides Paystack |
| `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase project (not used yet) |

Tests:

```bash
npm run test:analyze    # analyzer, mock
npm run test:draft      # reply drafter, mock
npm run test:plan       # timeline planner, mock
npm run test:payments   # reminders and bank-alert matching, mock
npm run test:invoice    # invoice maths, no AI
npm run test:reminders  # reminder stages, pretend today, mark as paid, no network
npm run test:paystack   # Paystack verify rules and routes, offline
```

Add `:live` to the first four (for example `npm run test:draft:live`) to call the real AI; this uses credits. `npm run test:reminders:live` runs only the live reminder drafts. `npm run test:paystack:live` uses Paystack's test API (test key only).

Never commit `.env.local`. Only `.env.example` belongs in git.

## Limits

- **Sample data only.** Every brand, number and email is made up (0800 numbers, `.example.com` emails). The demo set is 7 deals: Kola Kitchen (new offer), Lumi Hair (active), Ajo Circle (3 days late) and 4 paid jobs from the last 3 months.
- **Saved in your browser.** Deals you add live in localStorage. "Reset demo data" in Settings clears everything Dueflow saved and returns to the demo set.
- **No login.** One demo creator.
- **Paystack is test mode only.** Live keys are refused. Because deals are saved in the browser, a payment confirms on the device that made the link.
- **Not legal advice.** Risk flags are things worth clarifying before you accept. AI can make mistakes, so check before you send.
