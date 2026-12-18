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

**Status:** early build. Paste a brand's message on Deals and tap Analyze deal. Dueflow reads it, highlights the risky lines, and lets you edit the terms before saving the deal as a new offer. Saved deals are kept in your browser (localStorage) next to the sample deals. There is no database yet.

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
| `GEMINI_API_KEY` | Google Gemini API key. Used only on the server, never sent to the browser. |
| `GEMINI_MODEL` | Gemini model for the analyzer. Defaults to `gemini-3.8-flash`. |

To test the deal analyzer against 5 sample briefs (this calls the real Gemini API):

```bash
npm run test:analyze
```

The free Gemini tier allows only a small number of requests per day per model, and each test run uses 5. If the analyzer says the daily limit is used up, wait for the reset or turn on billing for your Gemini API project.

Never commit `.env.local` or any other `.env` file. Only `.env.example` belongs in git.

## AI agents and tools used

- **Claude Code** (Anthropic) wrote the code with us during the hackathon. Every step is logged in [DEVLOG.md](DEVLOG.md).
- **Gemini API** (Google), model `gemini-3.8-flash`, does the AI work inside the app. It reads a brand's message and returns the deal as structured JSON, using a fixed schema. It is called only from server routes in `app/api/*`.
- **Checking the agent:** Gemini's output is checked before it's used. Every risk Gemini flags must quote the brand's message word for word. Any risk whose quote isn't really in the message is dropped and logged (`verifyRiskQuotes` in `lib/analyze.ts`).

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
