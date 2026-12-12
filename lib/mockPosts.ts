import type { RedditPost } from "./types";

// Invented sample threads for mock mode. None of these are real Reddit posts.
// A mix of strong matches, weak matches, and posts the agent should skip.

type MockSeed = Omit<RedditPost, "createdUtc" | "url">;

const SEEDS: MockSeed[] = [
  {
    id: "t3_mock001",
    subreddit: "freelance",
    author: "u/mock_designer_jen",
    title: "How do you budget when one month is $9k and the next is $1.2k?",
    body: "Two years freelancing as a designer. Income is all over the place. Every budgeting method I find assumes a fixed paycheck. I either overspend in good months or panic in bad ones. What actually works for you?",
    subredditRules: "Self-promotion allowed only if disclosed and directly relevant.",
  },
  {
    id: "t3_mock002",
    subreddit: "personalfinance",
    author: "u/mock_contractor_dev",
    title: "First year as a contractor - how much should I set aside for taxes?",
    body: "Just went from W-2 to 1099. Clients pay me net-30, sometimes net-60. I keep hearing '30%' but no idea if that's right or how people actually make themselves not spend it.",
    subredditRules: "No self-promotion, no referral links, no product recommendations from affiliated users.",
  },
  {
    id: "t3_mock003",
    subreddit: "Entrepreneur",
    author: "u/mock_agency_owner",
    title: "Hiring my first employee - payroll software recommendations?",
    body: "Agency of one, about to hire a part-time project manager. What payroll tools are you using in the US?",
    subredditRules: "Promotion only in the weekly thread.",
  },
  {
    id: "t3_mock004",
    subreddit: "digitalnomad",
    author: "u/mock_nomad_writer",
    title: "Lean months are killing me - how do you build a buffer?",
    body: "Freelance writer, currently in Lisbon. Had three great months, then a two-month drought and burned through everything. How do people smooth this out without a giant emergency fund to start?",
    subredditRules: "Disclosed self-promotion tolerated in comments if helpful.",
  },
  {
    id: "t3_mock005",
    subreddit: "freelance",
    author: "u/mock_photo_sam",
    title: "Client hasn't paid in 90 days, what are my options?",
    body: "Wedding photographer. Client is ghosting me on a $3,400 invoice. Contract has a late fee clause. Small claims? Collections?",
    subredditRules: "Self-promotion allowed only if disclosed and directly relevant.",
  },
  {
    id: "t3_mock006",
    subreddit: "personalfinance",
    author: "u/mock_gig_driver",
    title: "Gig worker with variable income: spreadsheet vs app?",
    body: "I drive for two delivery apps and do some handyman work. Weekly income ranges from $300 to $1,100. Is a spreadsheet good enough or is there an app that handles variable income better?",
    subredditRules: "No self-promotion, no referral links, no product recommendations from affiliated users.",
  },
  {
    id: "t3_mock007",
    subreddit: "Entrepreneur",
    author: "u/mock_solo_consultant",
    title: "Paying myself a 'salary' from my LLC - how do you decide the amount?",
    body: "Revenue is lumpy (big retainers, then nothing). I want to pay myself the same amount every month so my personal life is stable. How do you pick the number?",
    subredditRules: "Disclosed promotion allowed in comments if it adds value.",
  },
  {
    id: "t3_mock008",
    subreddit: "digitalnomad",
    author: "u/mock_backpacker",
    title: "Best eSIM for Southeast Asia?",
    body: "Heading to Vietnam, Thailand and Indonesia for 3 months. Which eSIM has been reliable for you?",
    subredditRules: "Disclosed self-promotion tolerated in comments if helpful.",
  },
  {
    id: "t3_mock009",
    subreddit: "freelance",
    author: "u/mock_va_priya",
    title: "Quarterly taxes snuck up on me again. How do you not get caught off guard?",
    body: "Virtual assistant, 3 years in. Every quarter I scramble. I have the money in theory but it's mixed in with everything else. Looking for a system that actually sticks.",
    subredditRules: "Self-promotion allowed only if disclosed and directly relevant.",
  },
  {
    id: "t3_mock010",
    subreddit: "personalfinance",
    author: "u/mock_new_grad",
    title: "Should I pay off student loans or invest first?",
    body: "Salaried job, $62k. $18k in loans at 5.5%. No other debt. Do I aggressively pay off or start investing?",
    subredditRules: "No self-promotion, no referral links, no product recommendations from affiliated users.",
  },
];

/** Returns up to `count` sample posts the client hasn't seen yet, stamped as new. */
export function nextMockPosts(seenIds: string[], count: number): RedditPost[] {
  const seen = new Set(seenIds);
  const now = Math.floor(Date.now() / 1000);
  return SEEDS.filter((p) => !seen.has(p.id))
    .slice(0, count)
    .map((p, i) => ({
      ...p,
      createdUtc: now - (i + 1) * 47,
      url: `https://www.reddit.com/r/${p.subreddit}/comments/${p.id.slice(3)}/`,
    }));
}

export const MOCK_POST_COUNT = SEEDS.length;
