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

**Status:** early build. So far there is only the app shell: the sidebar, the Deals header and the stat tiles, showing sample numbers.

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

Never commit `.env.local` or any other `.env` file. Only `.env.example` belongs in git.

## AI agents and tools used

- **Claude Code** (Anthropic) wrote the code with us during the hackathon. Every step is logged in [DEVLOG.md](DEVLOG.md).
- **Gemini API** (Google) does the AI work inside the app, such as reading deal messages and drafting replies. It is called only from server routes in `app/api/*`.

## Open-source code used

We used these libraries as they are. We did not copy code from other projects.

| Library | Use | License |
|---|---|---|
| [Next.js](https://github.com/vercel/next.js) 14 | App framework | MIT |
| [React](https://github.com/facebook/react) 18 | UI | MIT |
| [Tailwind CSS](https://github.com/tailwindlabs/tailwindcss) 3 | Styling | MIT |
| [Framer Motion](https://github.com/motiondivision/motion) | Animation | MIT |
| [supabase-js](https://github.com/supabase/supabase-js) | Database client | MIT |
| [Inter](https://github.com/rsms/inter) | Font, via `next/font` | SIL OFL 1.1 |
| TypeScript, PostCSS, Autoprefixer, ESLint | Build tooling | Apache-2.0 / MIT |
