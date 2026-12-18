// The 5 test briefs, shared by scripts/test-analyze.ts and mock mode. Fictional.

export type TestBrief = { id: "A" | "B" | "C" | "D" | "E" | "F"; text: string; fee: number | null };

export const TEST_BRIEFS: TestBrief[] = [
  {
    id: "A",
    fee: 150000,
    text: "Boss how far, we need you to run 3 reels and 5 stories for our new product. Our budget na 150k. We go pay you 50k first, balance after campaign. Abeg we need am before Friday. We fit also use the videos run ads anytime.",
  },
  {
    id: "B",
    fee: 120000,
    text: "Hi Tobi, this is Amaka from Bloom Skincare. We'd love 1 Instagram reel + 3 stories for our new sunscreen launch. Budget is 120,000 naira, and we pay within 2 weeks after it goes live. Please post by Friday 20th Dec.",
  },
  {
    id: "C",
    fee: 80000,
    text: "Hey! Need a 6-tweet thread on our savings app plus 1 pinned post for a week. 80k. Payment end of month. Can we see a first draft Monday?",
  },
  {
    id: "D",
    fee: null,
    text: "Hi dear, love your content! We want to work with you on our launch. Can you do something for us? We'll pay you well, send your rate card.",
  },
  {
    id: "E",
    fee: 200000,
    text: "Dear Tobi, Kwara Kicks would like to commission 2 TikTok videos (30 to 45 seconds) for N200,000 total. 50% on signing, 50% within 7 days of posting. Usage: organic only, 3 months. Up to 2 rounds of revisions. Deadline: 23 December 2026.",
  },
  {
    // Contact details are made up: 0800 is not a mobile range, and .example is a reserved domain.
    id: "F",
    fee: 100000,
    text: "Hello! Ada from Glow Lab here. We want 2 Instagram reels for our new serum, 100k total, half before you post and half on delivery. Please post by 30 December. WhatsApp me on 0800 000 0002 or email partnerships@glowlab.example.",
  },
];
