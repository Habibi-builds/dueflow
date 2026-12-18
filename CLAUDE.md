# Dueflow

AI business manager for Nigerian creators. A creator pastes a brand's WhatsApp/Instagram/email message (English or Pidgin). Dueflow extracts the deal, flags risky or missing terms with the exact quote, drafts a negotiation reply, tracks deliverables, makes the invoice, tracks payment and drafts reminders when a brand pays late.

Hackathon build (Kwara AI Summit 2.0, Create track). Sample/fictional data only. No real personal details anywhere.

## Stack
- Next.js 14 App Router, TypeScript, Tailwind
- Supabase (Postgres) for data. No auth for the hackathon: single demo user.
- AI calls only from server route handlers in `app/api/*`. Never expose AI keys (OPENROUTER_API_KEY, GEMINI_API_KEY) to the client.
- Framer Motion for animation, lucide-react for icons. No other UI libraries unless I approve.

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

Clean fintech app, mobile first, like a modern iPhone banking app. Calm, white, lots of whitespace. Big confident numbers, everything else small and quiet. A real product, not an AI demo.

### Logo / wordmark
- Lowercase `dueflow`, Inter 700, letter-spacing -0.5px.
- `due` in #111111, `flow` in #16A34A.
- Text only. No icon, no sparkles.

### Colors (use these, no others; Tailwind tokens in brackets)
- Page #F7F7F8 [app], surfaces #FFFFFF [card], hairlines #F1F1F1 [hairline] / #E5E7EB [card-border], quiet fill #F3F4F6 [quiet]
- Text #111111 [ink], secondary #6B7280 [ink-secondary], muted #9CA3AF [ink-muted]
- One accent: green #16A34A [primary] (hover #15803D, soft tint #F0FDF4) for paid, primary buttons and the chart
- Late / overdue / high risk: #B91C1C [late] on #FEF2F2 [late-soft]
- To clarify / medium risk: #B45309 [clarify] on #FFFBEB [clarify-soft]
- Cards radius 16px [rounded-card], hero/panels 20px [rounded-tile]. Shadow at most 0 1px 2px rgba(17,17,17,.03); floating panels/sheets may use the panel/sheet shadows in tailwind.config.ts.

### Status
- Never heavy filled pills. Status is a soft-tinted circle icon + colored status text (`StatusPill` small, `StatusIcon` 40px in list rows, both in components/StatusPill.tsx).
- Tones: paid green (CircleCheck), overdue red (CircleAlert), clarify amber (CircleHelp), active ink on grey (Clock), waiting/invoiced grey (Hourglass), new/neutral grey.

### Icons
- lucide-react outline icons everywhere (nav, rows, buttons, chips). No emoji as icons, no sparkles/magic wands.

### Type
- Inter everywhere (next/font). Hero numbers 34-40px, weight 600, -1px tracking (`num` class: tabular figures). Page titles 28px/600. Section headings 15px/600 sentence case. Body 14-15px, meta 12-13px in secondary/muted.
- Money always formatted: ₦120,000 (naira sign, commas, no decimals). Any amount on screen goes through `useUI().money()` / `mask()` so the eye toggle can hide it.

### Layout
- Desktop (768px+): fixed white sidebar 220px with hairline right border, wordmark, green "New deal" button, light nav (Deals, Invoices, Payments, Settings) with icons; active item on #F7F7F8 with green icon.
- Mobile (under 768px): sticky compact header (wordmark, search, bell). Bottom tab bar: Deals, Invoices, raised round green "+", Payments, Settings. Safe-area padding, 44px minimum touch targets. "+" opens a bottom sheet with the paste box.
- Page header: title left, "Today" date chip right (amber when a pretend date is set).
- Home: hero card ("Owed to you" + eye toggle, big number, green "↗ ₦X paid this month", money flow chart in plain SVG with 1W/1M/3M/1Y/All pills), then "Needs attention" (1-2 compact rows), then deals as list rows (tinted icon, brand, colored status line, amount right, chevron) with filter pills. On 1024px+ a List / Board toggle keeps the column board.
- Other pages use the same white card + list row language. Invoice print layout is separate; app chrome is hidden in print.
- No chart libraries: charts are plain SVG + Framer Motion.

### Motion
Subtle and purposeful. Every animation explains a state change.
- Ease: [0.22, 1, 0.36, 1]. Durations 180-400ms. No bounce, no spring wobble.
- Rows and cards: fade + 8px rise, staggered 50ms.
- Page content fades between routes (app/template.tsx).
- Bottom sheet slides up on mobile; on desktop the same sheet is a centred dialog (fade + 8px rise + scale from .97).
- Chart lines draw in with pathLength; switching range redraws.
- Buttons press down 1px on :active.
- AI results: extracted fields stagger in (60-80ms apart), slide 12px from the left.
- AI-written text (replies, reminders) types out quickly, ~40 chars/sec, with skip on click.
- Cards moving status: Framer `layout` / `layoutId`. Paid: brief green ring pulse. Overdue: red border.
- Big numbers count up/down over 400ms.
- Loading: small spinner + honest text ("Reading the chat…"). No skeleton shimmer walls.
- Respect prefers-reduced-motion (MotionConfig reducedMotion="user").

### Banned (this is the "AI slop" look, never do these)
- Gradients, purple/violet, glassmorphism, glows, neon
- Sparkle/magic-wand icons, emoji as icons, "✨ AI-powered" badges
- Generic landing-page hero sections, testimonials, pricing tables
- Huge rounded "bubbly" cards, drop shadows heavier than 0 1px 2px rgba(0,0,0,.04) (panels and sheets may use the panel/sheet shadows in tailwind.config.ts)
- Default unstyled shadcn look, Lorem ipsum, placeholder avatars
- Em dashes in any UI copy
- Copy like "Unlock", "Supercharge", "Seamless", "Revolutionize", "Effortlessly"

### Copy voice
Plain, short, Nigerian-friendly. "Brand owes you ₦120,000. 3 days late." not "Outstanding receivables detected." Risk flags say "Worth clarifying before you accept", never legal language. Small "Not legal advice" note under the risk section.
