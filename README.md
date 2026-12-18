# dueflow

Business manager for Nigerian creators. Built at Kwara AI Summit 2.0 (Create track).

## What it does

A brand sends a creator a deal on WhatsApp, Instagram or email, in English or Pidgin. The creator pastes that message into Dueflow, and Dueflow:

- pulls out the deal: brand, deliverables, fee, dates
- flags risky or missing terms, quoting the exact line from the message
- drafts a reply to negotiate
- tracks deliverables
- makes the invoice
- tracks payment, and drafts a reminder when the brand pays late

All data in this project is sample data. There is no real personal information.

**Look:** a clean, mobile-first fintech app. On phones there's a bottom tab bar with a green "+" that opens the paste box as a sheet. On desktop there's a white sidebar. Home shows what you're owed (the eye icon hides every amount), a money flow chart (money paid in versus money expected, 1W to All), what needs attention, and your deals as a list. Large screens can switch the list to the board.

**Status:** early build. Paste a brand's message on Deals and tap Analyze deal. Dueflow reads it, highlights the risky lines, and lets you edit the terms. Tap Negotiate to get a reply in your voice, in a professional, friendly, firm or Pidgin tone, ready to copy, open in WhatsApp or send by email. If the message includes the brand's number or email, Dueflow picks it up, so WhatsApp opens that exact chat. You can also type the number in yourself. You can then save the deal as a new offer, along with the last reply you drafted. Tap any deal to open its page: the message with risky lines highlighted, money, contact and saved reply. Accept a new offer and Dueflow plans a short timeline back from the deadline (Write idea, Shoot and edit, Send draft for approval, Post, Send post links). Tick steps as you go; late ones turn red, and the Post step needs the live link. When every step is done, Ready to invoice moves the deal to Invoiced and opens its invoice (print or save as PDF, or copy the text). Overdue deals get a Draft reminder button that writes a payment reminder, firmer the later the payment is. On Payments, paste a bank credit alert: Dueflow matches it to the open invoice it pays and asks before marking it paid. The card then moves to Paid and the tiles update. Invoices lists every invoice with totals for outstanding, overdue and paid. Settings shows the sample creator profile used on invoices, and has the demo controls. To demo late payments, set "Pretend today" on Settings or Payments: the board, tiles, overdue pills, timelines, invoices and reminders all use that date until you reset it. "Reset demo data" on Settings clears everything Dueflow saved in your browser. Drafts written in mock mode are labelled "Practice draft"; drafts from the live AI say "Draft. Review before sending." Saved deals are kept in your browser (localStorage) next to the sample deals. There is no database yet.

## How to run it

You need Node.js 18 or newer.

```bash
npm install
cp .env.example .env.local   # then fill in the values
npm run dev
```

Open http://localhost:3000.

Values for `.env.local`:

| Variable | What it is |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Your Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Your Supabase anon (public) key |
| `AI_MOCK` | `true` returns saved results for the test briefs without calling any AI. Default for development. |
| `AI_PROVIDER` | `openrouter` (default) or `gemini`. |
| `OPENROUTER_API_KEY` | OpenRouter key. Server only. |
| `OPENROUTER_MODEL` | Defaults to `anthropic/claude-haiku-5.5`. |
| `GEMINI_API_KEY` | Google Gemini key, for the fallback provider. Server only. |
| `GEMINI_MODEL` | Defaults to `gemini-3.8-flash`. |

To test the AI features:

```bash
npm run test:analyze         # deal analyzer, mock mode, no API calls
npm run test:analyze:live    # deal analyzer, real AI provider (uses credits)
npm run test:draft           # reply drafter, mock mode, no API calls
npm run test:draft:live      # reply drafter, real AI provider (uses credits)
npm run test:plan            # timeline planner, mock mode, no API calls
npm run test:plan:live       # timeline planner, real AI provider (uses credits)
npm run test:payments        # payment reminders and bank-alert matching, mock mode, no API calls
npm run test:payments:live   # payment reminders and bank-alert matching, real AI provider (uses credits)
npm run test:invoice         # invoice maths, no AI
npm run test:reminders       # reminder stages, pretend today, mark as paid, both payment routes (mock), no network
```

To check a production build while `npm run dev` is running, build into a separate folder so `.next` is left alone:

```bash
NEXT_DIST_DIR=.next-check npm run build
NEXT_DIST_DIR=.next-check npx next start -p 3123
```

Never commit `.env.local` or any other `.env` file. Only `.env.example` belongs in git.

## AI agents and tools used

- **Claude Code** (Anthropic) wrote the code with us during the hackathon. Every step is logged in [DEVLOG.md](DEVLOG.md).
- **Codex** (OpenAI) built the invoice page and the payments page (reminder stages, pretend today, bank-alert matching) on the `feat/invoice` and `feat/payments` branches. Claude Code merged them into `main` and connected them to the rest of the app. Notes: [NOTES-invoice.md](NOTES-invoice.md), [NOTES-payments.md](NOTES-payments.md).
- **Claude Haiku 5.5 via OpenRouter** (`anthropic/claude-haiku-5.5`) does the AI work inside the app by default. It reads a brand's message and returns the deal as structured JSON, using a fixed schema. It is called only from server routes in `app/api/*`, using plain `fetch`.
- **Gemini API** (Google, `gemini-3.8-flash`) is the fallback provider. Set `AI_PROVIDER=gemini`.
- The same provider also drafts replies to brands (`POST /api/draft`), in 4 tones, plans the delivery timeline when you accept a deal (`POST /api/plan`), writes payment reminders (`POST /api/reminder`) and matches bank alerts to invoices (`POST /api/match-alert`).
- **Mock mode** (`AI_MOCK=true`) returns hand-written results for the 5 test briefs and the "Try a sample" text, plus replies for brief A and the sample, so development doesn't spend API credits. For any other message it gives a placeholder that says plainly it is not a real analysis.
- **Checking the agent:** the AI's output is checked before it's used. Whichever provider answered, the shape is validated first. Every risk the AI flags must quote the brand's message word for word. Any risk whose quote isn't really in the message is dropped and logged (`verifyRiskQuotes` in `lib/ai/verify.ts`). Draft replies are checked too (`checkDraft` in `lib/draft.ts`). Em dashes, "hope this message finds you well" and name placeholders are removed. A reply can only claim to cover risks that were actually flagged, and an "accept" reply covers none. Timelines are clamped to today and the deadline, in date order, with one Post step (`checkPlan`). A reminder that mentions any amount other than the invoice balance is rejected (`checkReminder` in `lib/reminder.ts`). An alert match only stands if it's a credit, the amount equals that invoice's full balance and is written in the alert, and the alert names the brand or invoice (`verifyMatch` in `lib/match-payment.ts`). Nothing is marked paid until you confirm. In mock mode the alert matcher is a strict rule-based one with no AI.

## Open-source code used

We used these libraries as they are. We did not copy code from other projects.

| Library | Use | License |
|---|---|---|
| [Next.js](https://github.com/vercel/next.js) 14 | App framework | MIT |
| [React](https://github.com/facebook/react) 18 | UI | MIT |
| [Tailwind CSS](https://github.com/tailwindlabs/tailwindcss) 3 | Styling | MIT |
| [Framer Motion](https://github.com/motiondivision/motion) | Animation | MIT |
| [Lucide](https://github.com/lucide-icons/lucide) (`lucide-react`) | Outline icons | ISC |
| [supabase-js](https://github.com/supabase/supabase-js) | Database client | MIT |
| [@google/genai](https://github.com/googleapis/js-genai) | Gemini API client | Apache-2.0 |
| [tsx](https://github.com/privatenumber/tsx) | Runs the TypeScript test script | MIT |
| [Inter](https://github.com/rsms/inter) | Font, via `next/font` | SIL OFL 1.1 |
| TypeScript, PostCSS, Autoprefixer, ESLint | Build tooling | Apache-2.0 / MIT |
