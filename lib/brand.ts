// The client brief. Fernwick is a FICTIONAL brand used for the demo.
// Replace this object with your real client's brief.

export const BRAND = {
  name: "Fernwick",
  pitch:
    "A budgeting app for freelancers with irregular income. It smooths lumpy " +
    "payments into a steady monthly 'paycheck', sets aside tax money automatically, " +
    "and forecasts lean months.",
  audience: "Freelancers, contractors and gig workers with variable income.",
  voice: [
    "Helpful first, brand second: answer the person's actual question before mentioning the product.",
    "Plain, friendly, peer-to-peer tone. Sounds like a knowledgeable person on Reddit, not an ad.",
    "Short: 60-150 words. No headings, no emoji, no hashtags, no exclamation-mark hype.",
    "Mention Fernwick at most once, and only when it genuinely fits the problem.",
  ],
  avoid: [
    "Claims about guaranteed savings, returns, or tax outcomes.",
    "Specific tax or legal advice. Say 'talk to an accountant' for anything jurisdiction-specific.",
    "Disparaging competitors or naming them.",
    "Discount codes, links, or calls to action like 'sign up now'.",
    "Pretending to be a customer or an unaffiliated user.",
  ],
  disclosure: "(Disclosure: I work on Fernwick.)",
  keywords: [
    "irregular income budget",
    "freelance budgeting",
    "variable income",
    "set aside for taxes",
    "lean months freelance",
  ],
  subreddits: ["freelance", "personalfinance", "Entrepreneur", "digitalnomad"],
} as const;

export function briefAsText(): string {
  return [
    `Brand: ${BRAND.name}`,
    `What it is: ${BRAND.pitch}`,
    `Audience: ${BRAND.audience}`,
    `Voice:\n- ${BRAND.voice.join("\n- ")}`,
    `Never:\n- ${BRAND.avoid.join("\n- ")}`,
    `Required disclosure line (append exactly, whenever the brand is mentioned): ${BRAND.disclosure}`,
  ].join("\n\n");
}
