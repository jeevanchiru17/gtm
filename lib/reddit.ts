import { BRAND } from "./brand";
import type { RedditPost } from "./types";

// Live Reddit client (script app, password grant). Only used when MOCK_MODE=false.

const REQUIRED = [
  "REDDIT_CLIENT_ID",
  "REDDIT_CLIENT_SECRET",
  "REDDIT_USERNAME",
  "REDDIT_PASSWORD",
  "REDDIT_USER_AGENT",
] as const;

export function isMockMode(): boolean {
  if (process.env.MOCK_MODE === "false") {
    const missing = REQUIRED.filter((k) => !process.env[k]);
    if (missing.length) {
      console.warn(`MOCK_MODE=false but missing ${missing.join(", ")}; staying in mock mode.`);
      return true;
    }
    return false;
  }
  return true;
}

let cachedToken: { value: string; expiresAt: number } | null = null;

async function getToken(): Promise<string> {
  if (cachedToken && cachedToken.expiresAt > Date.now() + 60_000) return cachedToken.value;

  const basic = Buffer.from(
    `${process.env.REDDIT_CLIENT_ID}:${process.env.REDDIT_CLIENT_SECRET}`,
  ).toString("base64");

  const res = await fetch("https://www.reddit.com/api/v1/access_token", {
    method: "POST",
    headers: {
      Authorization: `Basic ${basic}`,
      "Content-Type": "application/x-www-form-urlencoded",
      "User-Agent": process.env.REDDIT_USER_AGENT!,
    },
    body: new URLSearchParams({
      grant_type: "password",
      username: process.env.REDDIT_USERNAME!,
      password: process.env.REDDIT_PASSWORD!,
    }),
  });
  if (!res.ok) throw new Error(`Reddit auth failed: HTTP ${res.status}`);
  const data = (await res.json()) as { access_token?: string; expires_in?: number; error?: string };
  if (!data.access_token) throw new Error(`Reddit auth failed: ${data.error ?? "no token"}`);

  cachedToken = { value: data.access_token, expiresAt: Date.now() + (data.expires_in ?? 3600) * 1000 };
  return cachedToken.value;
}

async function redditFetch(path: string, init: RequestInit = {}): Promise<Response> {
  const token = await getToken();
  return fetch(`https://oauth.reddit.com${path}`, {
    ...init,
    headers: {
      ...(init.headers ?? {}),
      Authorization: `Bearer ${token}`,
      "User-Agent": process.env.REDDIT_USER_AGENT!,
    },
  });
}

interface Listing {
  data: { children: { kind: string; data: Record<string, unknown> }[] };
}

/** Searches the configured subreddits for recent posts matching the brand keywords. */
export async function searchPosts(seenIds: string[], limit: number): Promise<RedditPost[]> {
  const subs = (process.env.REDDIT_SUBREDDITS || BRAND.subreddits.join(","))
    .split(",")
    .map((s) => s.trim().replace(/^r\//, ""))
    .filter(Boolean);
  const query = BRAND.keywords.map((k) => `"${k}"`).join(" OR ");
  const params = new URLSearchParams({
    q: query,
    sort: "new",
    t: "week",
    restrict_sr: "on",
    limit: "25",
    raw_json: "1",
  });

  const res = await redditFetch(`/r/${subs.join("+")}/search?${params}`);
  if (!res.ok) throw new Error(`Reddit search failed: HTTP ${res.status}`);
  const listing = (await res.json()) as Listing;

  const seen = new Set(seenIds);
  return listing.data.children
    .filter((c) => c.kind === "t3")
    .map((c) => c.data)
    .filter((d) => !d.locked && !d.archived && !seen.has(String(d.name)))
    .slice(0, limit)
    .map((d) => ({
      id: String(d.name),
      subreddit: String(d.subreddit),
      title: String(d.title ?? ""),
      body: String(d.selftext ?? "").slice(0, 4000),
      author: `u/${String(d.author ?? "[deleted]")}`,
      url: `https://www.reddit.com${String(d.permalink ?? "")}`,
      createdUtc: Number(d.created_utc ?? 0),
    }));
}

/** Posts a top-level comment on a post. Returns the comment's permalink. */
export async function postComment(thingId: string, text: string): Promise<string> {
  if (!/^t3_[a-z0-9]+$/i.test(thingId)) throw new Error("Invalid post id.");

  const res = await redditFetch("/api/comment", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ thing_id: thingId, text, api_type: "json" }),
  });
  if (!res.ok) throw new Error(`Reddit comment failed: HTTP ${res.status}`);

  const data = (await res.json()) as {
    json?: { errors?: unknown[][]; data?: { things?: { data?: { permalink?: string } }[] } };
  };
  const errors = data.json?.errors ?? [];
  if (errors.length) throw new Error(`Reddit rejected the comment: ${JSON.stringify(errors)}`);

  const permalink = data.json?.data?.things?.[0]?.data?.permalink;
  return permalink ? `https://www.reddit.com${permalink}` : "https://www.reddit.com/";
}
