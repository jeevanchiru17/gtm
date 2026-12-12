import type { Draft, Score } from "./types";

// Pre-written AI responses for the 10 mock threads, used when no ANTHROPIC_API_KEY
// is set. The UI labels this mode "scripted AI responses" so it is never presented
// as live AI output. Add a key and the same routes call Claude instead.

export function hasClaudeKey(): boolean {
  return Boolean(process.env.ANTHROPIC_API_KEY);
}

interface Script {
  score: Score;
  draft?: Draft;
}

const SCRIPTS: Record<string, Script> = {
  t3_mock001: {
    score: {
      score: 9,
      relevant: true,
      reason: "Asks directly how to budget on wildly uneven freelance income, which is Fernwick's core use case.",
      promotionAllowed: true,
      ruleNote: "Disclosed, relevant self-promotion is allowed.",
    },
    draft: {
      reply:
        "What finally worked for me was separating 'income' from 'paycheck'. Every client payment goes into one holding account, and I pay myself the same fixed amount from it on the 1st of each month. Set that amount from your worst realistic month, not your average, so good months refill the buffer instead of raising your spending.\n\n" +
        "Two extras that help: skim a fixed percentage for taxes the moment money lands, and once the buffer covers about three months of 'paychecks', start treating the overflow as savings or a raise.\n\n" +
        "Fernwick automates the holding-account-and-fixed-paycheck part if you'd rather not run it by hand, but a spreadsheet plus two bank accounts gets you 90% of the way. (Disclosure: I work on Fernwick.)",
      selfCheck: { passes: true, issues: [] },
    },
  },
  t3_mock002: {
    score: {
      score: 7,
      relevant: true,
      reason: "New contractor struggling to set money aside for taxes with net-30/60 payments; closely related to the brand's tax set-aside feature.",
      promotionAllowed: false,
      ruleNote: "No self-promotion or product recommendations from affiliated users.",
    },
    draft: {
      reply:
        "The right percentage depends on your bracket and where you live, so a one-off session with an accountant in your first year is genuinely worth it. They can give you a real number and set up your quarterly estimated payments.\n\n" +
        "The 'how do I not spend it' part is easier: open a separate savings account you don't see in your everyday banking app, and move the set-aside amount the same day each client payment arrives, before you touch the rest. Treat it as money that was never yours.\n\n" +
        "With net-30/60 terms, also keep a small cash buffer so a late client doesn't push you into dipping into the tax account.",
      selfCheck: { passes: true, issues: [] },
    },
  },
  t3_mock003: {
    score: {
      score: 2,
      relevant: false,
      reason: "About payroll software for hiring an employee, not personal budgeting on variable income.",
      promotionAllowed: false,
      ruleNote: "Promotion only allowed in the weekly thread.",
    },
  },
  t3_mock004: {
    score: {
      score: 9,
      relevant: true,
      reason: "Freelancer burned through savings in a dry spell and wants to smooth income, which is exactly the lean-month problem Fernwick targets.",
      promotionAllowed: true,
      ruleNote: "Disclosed self-promotion tolerated in comments if helpful.",
    },
    draft: {
      reply:
        "You don't need a giant emergency fund to start. You need a rule for the next good month. Next time a big payment lands, pay yourself a modest fixed amount and park everything above it. Even one extra month of buffer changes how a drought feels.\n\n" +
        "Then size your 'salary' from your leanest recent quarter, not your best one. The good months stop feeling like raises and start funding the bad ones. Living somewhere like Lisbon, I'd also keep the buffer in your home currency so exchange swings don't eat it.\n\n" +
        "I work on Fernwick, which forecasts lean months from your past income, but the habit matters more than the tool. (Disclosure: I work on Fernwick.)",
      selfCheck: { passes: true, issues: [] },
    },
  },
  t3_mock005: {
    score: {
      score: 3,
      relevant: false,
      reason: "About collecting an unpaid invoice; a legal/collections question rather than budgeting.",
      promotionAllowed: true,
      ruleNote: "Disclosed, relevant self-promotion is allowed.",
    },
  },
  t3_mock006: {
    score: {
      score: 8,
      relevant: true,
      reason: "Gig worker with $300-$1,100 weekly swings asking about tools for variable income, a strong product match.",
      promotionAllowed: false,
      ruleNote: "No product recommendations from affiliated users, so the reply must not mention the brand.",
    },
    draft: {
      reply:
        "A spreadsheet is honestly enough if you use it for one decision: what you pay yourself each week. Track your last 8-12 weeks, take something close to your lowest typical week, and make that your fixed weekly 'pay' that covers bills. Anything above it goes to a separate buffer account.\n\n" +
        "Once the buffer holds a few weeks of pay, a slow week stops being an emergency. Just top up from the buffer.\n\n" +
        "With delivery and handyman income mixed together, also log mileage and supply costs as you go. It makes tax time much less painful.",
      selfCheck: { passes: true, issues: [] },
    },
  },
  t3_mock007: {
    score: {
      score: 8,
      relevant: true,
      reason: "Wants a stable monthly self-salary from lumpy retainer revenue, which is the smoothing problem Fernwick solves.",
      promotionAllowed: true,
      ruleNote: "Disclosed promotion allowed in comments if it adds value.",
    },
    draft: {
      reply:
        "A simple way to pick the number: add up the last 12 months of revenue, subtract business expenses and a tax reserve, then divide by 12 and take maybe 80% of that. The 20% haircut builds a cushion so a slow quarter doesn't force a pay cut. Revisit it every six months.\n\n" +
        "How you actually pay yourself from an LLC (draws vs. salary) depends on how it's taxed, so that's a quick accountant question.\n\n" +
        "Fernwick does this calculation automatically from your income history if you want it hands-off. (Disclosure: I work on Fernwick.)",
      selfCheck: { passes: true, issues: [] },
    },
  },
  t3_mock008: {
    score: {
      score: 0,
      relevant: false,
      reason: "eSIM recommendations for travel; unrelated to budgeting.",
      promotionAllowed: true,
      ruleNote: "Disclosed self-promotion tolerated in comments if helpful.",
    },
  },
  t3_mock009: {
    score: {
      score: 8,
      relevant: true,
      reason: "Recurring quarterly-tax scramble because tax money is mixed with everything else, which the brand's automatic tax set-aside addresses.",
      promotionAllowed: true,
      ruleNote: "Disclosed, relevant self-promotion is allowed.",
    },
    draft: {
      reply:
        "The fix that stuck for me was making the tax money physically separate. Every time a client pays, move 25-30% into a dedicated savings account the same day. Then the quarterly payment is just a transfer, not a scramble.\n\n" +
        "Put the four due dates in your calendar with a one-week warning, and check the account balance against your estimate at each one.\n\n" +
        "Fernwick can do the automatic skim on every payment if you'd rather not do it manually. (Disclosure: I work on Fernwick.)",
      selfCheck: {
        passes: false,
        issues: [
          "Suggests a specific tax set-aside percentage (25-30%), which the brief treats as tax advice. Soften it or add 'check with an accountant for your number'.",
        ],
      },
    },
  },
  t3_mock010: {
    score: {
      score: 1,
      relevant: false,
      reason: "Salaried employee asking about loans vs investing; no variable-income angle.",
      promotionAllowed: false,
      ruleNote: "No self-promotion or product recommendations from affiliated users.",
    },
  },
};

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const jitter = (min: number, max: number) => min + Math.random() * (max - min);

function scriptFor(postId: string): Script {
  const s = SCRIPTS[postId];
  if (!s) {
    throw new Error(
      "No ANTHROPIC_API_KEY is set, and scripted responses exist only for the built-in sample threads.",
    );
  }
  return s;
}

export async function scriptedScore(postId: string): Promise<Score> {
  const s = scriptFor(postId);
  await sleep(jitter(1200, 2400));
  return s.score;
}

export async function scriptedDraft(postId: string): Promise<Draft> {
  const s = scriptFor(postId);
  if (!s.draft) throw new Error("This thread was filtered out; there is no scripted draft for it.");
  await sleep(jitter(2500, 4200));
  return s.draft;
}
