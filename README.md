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

**Status:** early build. Paste a brand's message on Deals and tap Analyze deal. Dueflow reads it, highlights the risky lines, and lets you edit the terms. Tap Negotiate to get a reply in your voice, in a professional, friendly, firm or Pidgin tone, ready to copy, open in WhatsApp or send by email. If the message includes the brand's number or email, Dueflow picks it up, so WhatsApp opens that exact chat. You can also type the number in yourself. You can then save the deal as a new offer, along with the last reply you drafted. Tap any deal to open its page: the message with risky lines highlighted, money, contact and saved reply. Accept a new offer and Dueflow plans a short timeline back from the deadline (Write idea, Shoot and edit, Send draft for approval, Post, Send post links). Tick steps as you go; late ones turn red, and the Post step needs the live link. When every step is done, Ready to invoice moves the deal to Invoiced, and the card slides to its new column on the board. Saved deals are kept in your browser (localStorage) next to the sample deals. There is no database yet.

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
```

To check a production build while `npm run dev` is running, build into a separate folder so `.next` is left alone:

```bash
NEXT_DIST_DIR=.next-check npm run build
NEXT_DIST_DIR=.next-check npx next start -p 3123
```

Never commit `.env.local` or any other `.env` file. Only `.env.example` belongs in git.

## AI agents and tools used

- **Claude Code** (Anthropic) wrote the code with us during the hackathon. Every step is logged in [DEVLOG.md](DEVLOG.md).
- **Claude Haiku 5.5 via OpenRouter** (`anthropic/claude-haiku-5.5`) does the AI work inside the app by default. It reads a brand's message and returns the deal as structured JSON, using a fixed schema. It is called only from server routes in `app/api/*`, using plain `fetch`.
- **Gemini API** (Google, `gemini-3.8-flash`) is the fallback provider. Set `AI_PROVIDER=gemini`.
- The same provider also drafts replies to brands (`POST /api/draft`), in 4 tones.
- **Mock mode** (`AI_MOCK=true`) returns hand-written results for the 5 test briefs and the "Try a sample" text, plus replies for brief A and the sample, so development doesn't spend API credits. For any other message it gives a placeholder that says plainly it is not a real analysis.
- **Checking the agent:** the AI's output is checked before it's used. Whichever provider answered, the shape is validated first. Every risk the AI flags must quote the brand's message word for word. Any risk whose quote isn't really in the message is dropped and logged (`verifyRiskQuotes` in `lib/ai/verify.ts`). Draft replies are checked too (`checkDraft` in `lib/draft.ts`). Em dashes, "hope this message finds you well" and name placeholders are removed. A reply can only claim to cover risks that were actually flagged, and an "accept" reply covers none.

## Open-source code used

We used these libraries as they are. We did not copy code from other projects.

| Library | Use | License |
|---|---|---|
| [Next.js](https://github.com/vercel/next.js) 14 | App framework | MIT |
| [React](https://github.com/facebook/react) 18 | UI | MIT |
| [Tailwind CSS](https://github.com/tailwindlabs/tailwindcss) 3 | Styling | MIT |
| [Framer Motion](https://github.com/motiondivision/motion) | Animation | MIT |
| [supabase-js](https://github.com/supabase/supabase-js) | Database client | MIT |
| [@google/genai](https://github.com/googleapis/js-genai) | Gemini API client | Apache-2.0 |
| [tsx](https://github.com/privatenumber/tsx) | Runs the TypeScript test script | MIT |
| [Inter](https://github.com/rsms/inter) | Font, via `next/font` | SIL OFL 1.1 |
| TypeScript, PostCSS, Autoprefixer, ESLint | Build tooling | Apache-2.0 / MIT |
