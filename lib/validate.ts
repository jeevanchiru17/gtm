import type { RedditPost, Score } from "./types";

// Request bodies come from the browser, so check their shape before using them.

function str(v: unknown, max: number): string {
  if (typeof v !== "string") throw new Error("Invalid request body.");
  return v.slice(0, max);
}

export function parsePost(v: unknown): RedditPost {
  if (!v || typeof v !== "object") throw new Error("Invalid request body.");
  const p = v as Record<string, unknown>;
  const id = str(p.id, 32);
  if (!/^t3_[a-z0-9]+$/i.test(id)) throw new Error("Invalid post id.");
  return {
    id,
    subreddit: str(p.subreddit, 64),
    title: str(p.title, 400),
    body: str(p.body, 4000),
    author: str(p.author, 64),
    url: str(p.url, 300),
    createdUtc: Number(p.createdUtc) || 0,
    subredditRules: typeof p.subredditRules === "string" ? p.subredditRules.slice(0, 500) : undefined,
  };
}

export function parseScore(v: unknown): Score {
  if (!v || typeof v !== "object") throw new Error("Invalid request body.");
  const s = v as Record<string, unknown>;
  return {
    score: Number(s.score) || 0,
    relevant: Boolean(s.relevant),
    reason: str(s.reason, 500),
    promotionAllowed: Boolean(s.promotionAllowed),
    ruleNote: str(s.ruleNote, 500),
  };
}

export function errorMessage(err: unknown): string {
  return err instanceof Error ? err.message : "Unexpected error.";
}
