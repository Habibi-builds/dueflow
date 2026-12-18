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
