# Dueflow

AI business manager for Nigerian creators. A creator pastes a brand's WhatsApp/Instagram/email message (English or Pidgin). Dueflow extracts the deal, flags risky or missing terms with the exact quote, drafts a negotiation reply, tracks deliverables, makes the invoice, tracks payment and drafts reminders when a brand pays late.

Hackathon build (Kwara AI Summit 2.0, Create track). Sample/fictional data only. No real personal details anywhere.

## Stack
- Next.js 14 App Router, TypeScript, Tailwind
- Supabase (Postgres) for data. No auth for the hackathon: single demo user.
- AI calls only from server route handlers in `app/api/*`. Never expose AI keys (OPENROUTER_API_KEY, GEMINI_API_KEY) to the client.
- Framer Motion for animation. No other UI libraries unless I approve.

## Hackathon rules
- Build happens during the hackathon. Sample data only, no personal data.
- No keys or passwords in code, README or git. `.env*` stays in `.gitignore`; only `.env.example` is committed.
- Repo is public on GitHub. Remind me to commit and push after every working step, and before 16:30 today.
- README.md must cover: what Dueflow does, how to run it, AI agents and tools used (Claude Code for building, Gemini API inside the app), and any open-source code used. Keep it updated as we go.
- App AI calls go through `AI_PROVIDER`: `openrouter` (default, Claude Haiku, `OPENROUTER_API_KEY`) or `gemini` (fallback, `GEMINI_API_KEY`). Server only.
- Never call a live AI API (tests, scripts or browser) unless I explicitly say 'live test'. Use AI_MOCK for everything else.

## How to work with me
- One step at a time. Do only what the prompt asks. Don't add features I didn't ask for.
- After each change, list the files you touched and explain each in one line.
- If something is unclear, ask before building.
- Log every meaningful step in `DEVLOG.md`: my prompt (short), what you built, any bug found and how it was fixed. Keep entries short.
- Write a test or script for anything that calls the AI, so I can rerun it.
- My dev server is usually running on port 3000. Never run npm run build or delete .next while it's running. To check the build, ask me first or use a separate output folder (NEXT_DIST_DIR=.next-check). Use your own port (not 3000) for browser tests.

## Design: this matters, follow it exactly

The look is calm, sharp and product-grade. Think a real fintech dashboard, not an AI demo.

### Logo / wordmark
- Lowercase `dueflow`, Inter 700, letter-spacing -0.5px.
- `due` in the text color (white on dark, #0f172a on light), `flow` in #22c55e.
- Text only. No icon, no sparkles.

### Colors (use these, no others)
- Sidebar / dark surfaces: #0f172a, active nav item #1e293b, muted sidebar text #cbd5e1, faint #64748b
- App background: #f4f5f7
- Cards: #ffffff, border #e5e7eb, radius 12px (tiles and panels 14-16px)
- Text: #111827 primary, #6b7280 secondary
- Primary action / money in: #16a34a (hover #15803d); bright accent #22c55e for the logo only
- Status pills (bg / text):
  - Active: #eff6ff / #1d4ed8
  - Invoiced / waiting: #fef3c7 / #92400e
  - Paid: #dcfce7 / #166534
  - Overdue / high risk: #fee2e2 / #b91c1c
  - Needs clarifying / medium risk: #fef3c7 / #92400e

### Type
- Inter everywhere (next/font). Page titles 28px/700, section labels 13px/600 uppercase with letter-spacing .6px in #6b7280, body 14-15px, big numbers 24px/700.
- Money always formatted: ₦120,000 (naira sign, commas, no decimals).

### Layout
- Fixed dark sidebar (200px) with the wordmark and nav: Deals, Invoices, Payments, Settings.
- Main area: page title left, "Today" date chip + green primary button right.
- Stat tiles row (Owed to you / Overdue / Paid this month), then content.
- Deals board: columns New offer, Active, Invoiced, Paid. White cards, brand name bold, one line of deliverables, money line, status pill top right.
- Side panels slide in from the right for detail views (invoice, AI agent activity).
- Mobile: sidebar collapses to a top bar, board becomes a stacked list.

### Motion
Subtle and purposeful. Every animation explains a state change.
- Ease: [0.22, 1, 0.36, 1]. Durations 180-400ms. No bounce, no spring wobble.
- Modals: fade + 8px rise + scale from .97.
- AI results: extracted fields stagger in (60-80ms apart), slide 12px from the left.
- AI-written text (replies, reminders) types out quickly, ~40 chars/sec, with skip on click.
- Cards moving status: animate position between columns with Framer `layout` / `layoutId`.
- Status change: brief green ring pulse on the card (paid), red border (overdue).
- Number changes in stat tiles: count up/down over 400ms.
- Side panels: slide in from the right, 300ms.
- Loading: small spinner + honest text ("Reading the chat…"). No skeleton shimmer walls.
- Respect prefers-reduced-motion.

### Banned (this is the "AI slop" look, never do these)
- Gradients, purple/violet, glassmorphism, glows, neon
- Sparkle/magic-wand icons, emoji as icons, "✨ AI-powered" badges
- Generic landing-page hero sections, testimonials, pricing tables
- Huge rounded "bubbly" cards, drop shadows heavier than 0 1px 2px rgba(0,0,0,.04) (panels may use 0 12px 40px rgba(0,0,0,.15))
- Default unstyled shadcn look, Lorem ipsum, placeholder avatars
- Em dashes in any UI copy
- Copy like "Unlock", "Supercharge", "Seamless", "Revolutionize", "Effortlessly"

### Copy voice
Plain, short, Nigerian-friendly. "Brand owes you ₦120,000. 3 days late." not "Outstanding receivables detected." Risk flags say "Worth clarifying before you accept", never legal language. Small "Not legal advice" note under the risk section.
