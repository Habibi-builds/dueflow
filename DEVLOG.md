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
