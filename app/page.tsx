"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { Draft, QueueItem, RedditPost, Score } from "@/lib/types";

const STORAGE_KEY = "reply-desk-v1";
const AUTO_SCAN_MS = 30_000;

type Tab = "review" | "posted" | "filtered" | "rejected";
type Mode = "unknown" | "mock" | "live";

interface LogLine {
  at: number;
  text: string;
}

async function api<T>(path: string, body: unknown): Promise<T> {
  const res = await fetch(path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({ error: `HTTP ${res.status}` }));
  if (!res.ok || data.error) throw new Error(data.error ?? `HTTP ${res.status}`);
  return data as T;
}

function timeAgo(unixSeconds: number): string {
  const s = Math.max(0, Math.floor(Date.now() / 1000 - unixSeconds));
  if (s < 60) return "just now";
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  return `${Math.floor(s / 86400)}d ago`;
}

export default function Page() {
  const [items, setItems] = useState<QueueItem[]>([]);
  const [log, setLog] = useState<LogLine[]>([]);
  const [mode, setMode] = useState<Mode>("unknown");
  const [aiMode, setAiMode] = useState<"claude" | "scripted" | null>(null);
  const [tab, setTab] = useState<Tab>("review");
  const [scanning, setScanning] = useState(false);
  const [autoScan, setAutoScan] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const itemsRef = useRef<QueueItem[]>([]);
  itemsRef.current = items;

  // ---- persistence (browser only; the demo needs no database)
  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "null");
      if (saved?.items) {
        // Anything mid-flight when the page closed goes back to a safe state.
        const restored = (saved.items as QueueItem[]).map((it) =>
          ["scoring", "drafting", "posting"].includes(it.status)
            ? { ...it, status: "error" as const, error: "Interrupted. Click Retry." }
            : it,
        );
        setItems(restored);
        setLog(saved.log ?? []);
        setMode(saved.mode ?? "unknown");
        setAiMode(saved.aiMode ?? null);
      }
    } catch {
      /* ignore corrupt storage */
    }
    setLoaded(true);
  }, []);

  useEffect(() => {
    if (loaded)
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ items, log: log.slice(0, 100), mode, aiMode }));
  }, [items, log, mode, aiMode, loaded]);

  const addLog = useCallback((text: string) => {
    setLog((l) => [{ at: Date.now(), text }, ...l].slice(0, 100));
  }, []);

  const update = useCallback((id: string, patch: Partial<QueueItem>) => {
    setItems((list) => list.map((it) => (it.post.id === id ? { ...it, ...patch, updatedAt: Date.now() } : it)));
  }, []);

  // ---- pipeline: score -> (if relevant) draft -> human review
  const draftFor = useCallback(
    async (post: RedditPost, score: Score) => {
      update(post.id, { status: "drafting", error: undefined });
      try {
        const { draft } = await api<{ draft: Draft }>("/api/draft", { post, score });
        update(post.id, { status: "review", draft, editedReply: draft.reply });
        addLog(`Draft ready for "${post.title.slice(0, 60)}"${draft.selfCheck.passes ? "" : " (self-check flagged issues)"}`);
      } catch (err) {
        update(post.id, { status: "error", error: (err as Error).message });
        addLog(`Drafting failed: ${(err as Error).message}`);
      }
    },
    [update, addLog],
  );

  const processPost = useCallback(
    async (post: RedditPost) => {
      update(post.id, { status: "scoring", error: undefined });
      try {
        const { score } = await api<{ score: Score }>("/api/score", { post });
        if (!score.relevant) {
          update(post.id, { status: "filtered", score });
          addLog(`Filtered out r/${post.subreddit}: score ${score.score}/10`);
          return;
        }
        update(post.id, { score });
        addLog(`Relevant (${score.score}/10) in r/${post.subreddit}; drafting reply`);
        await draftFor(post, score);
      } catch (err) {
        update(post.id, { status: "error", error: (err as Error).message });
        addLog(`Scoring failed: ${(err as Error).message}`);
      }
    },
    [update, addLog, draftFor],
  );

  const scan = useCallback(async () => {
    if (scanning) return;
    setScanning(true);
    try {
      const seenIds = itemsRef.current.map((it) => it.post.id);
      const { mock, ai, posts } = await api<{ mock: boolean; ai: "claude" | "scripted"; posts: RedditPost[] }>(
        "/api/scan",
        { seenIds },
      );
      setMode(mock ? "mock" : "live");
      setAiMode(ai);
      if (!posts.length) {
        addLog(mock ? "No new sample threads left. Click 'Reset demo' to start over." : "No new matching threads.");
        return;
      }
      addLog(`Found ${posts.length} new thread${posts.length > 1 ? "s" : ""}`);
      setItems((list) => [
        ...posts.map((post) => ({ post, status: "scoring" as const, updatedAt: Date.now() })),
        ...list,
      ]);
      setTab("review");
      await Promise.all(posts.map((p) => processPost(p)));
    } catch (err) {
      addLog(`Scan failed: ${(err as Error).message}`);
    } finally {
      setScanning(false);
    }
  }, [scanning, addLog, processPost]);

  useEffect(() => {
    if (!autoScan) return;
    const t = setInterval(() => void scan(), AUTO_SCAN_MS);
    return () => clearInterval(t);
  }, [autoScan, scan]);

  // ---- human actions
  const approve = async (item: QueueItem) => {
    const reply = (item.editedReply ?? item.draft?.reply ?? "").trim();
    if (!reply) return;
    update(item.post.id, { status: "posting", error: undefined });
    try {
      const res = await api<{ simulated: boolean; url: string | null }>("/api/post", { post: item.post, reply });
      update(item.post.id, {
        status: "posted",
        editedReply: reply,
        simulated: res.simulated,
        postedUrl: res.url ?? undefined,
      });
      addLog(`${res.simulated ? "Simulated post" : "Posted"} reply in r/${item.post.subreddit}`);
    } catch (err) {
      update(item.post.id, { status: "review", error: (err as Error).message });
      addLog(`Posting failed: ${(err as Error).message}`);
    }
  };

  const reject = (item: QueueItem) => {
    update(item.post.id, { status: "rejected" });
    addLog(`Rejected draft for r/${item.post.subreddit}`);
  };

  const retry = (item: QueueItem) => {
    if (item.score?.relevant) void draftFor(item.post, item.score);
    else void processPost(item.post);
  };

  const reset = () => {
    if (!confirm("Clear the queue and activity log?")) return;
    setItems([]);
    setLog([]);
    setMode("unknown");
    setAiMode(null);
    setAutoScan(false);
    localStorage.removeItem(STORAGE_KEY);
  };

  // ---- views
  const inTab = (t: Tab) =>
    items.filter((it) => {
      if (t === "review") return ["scoring", "drafting", "review", "posting", "error"].includes(it.status);
      return it.status === t;
    });
  const visible = inTab(tab);
  const counts: Record<Tab, number> = {
    review: inTab("review").length,
    posted: inTab("posted").length,
    filtered: inTab("filtered").length,
    rejected: inTab("rejected").length,
  };

  return (
    <main className="wrap">
      <header className="top">
        <div>
          <h1>Reply Desk</h1>
          <p className="sub">Finds relevant Reddit threads, drafts helpful replies, and posts only what you approve.</p>
        </div>
        <div className="controls">
          {mode !== "unknown" && (
            <span className={`badge ${mode}`}>
              {mode === "mock" ? "Mock mode · sample threads, simulated posting" : "Live · posting to Reddit"}
            </span>
          )}
          {aiMode && (
            <span className={`badge ${aiMode === "claude" ? "live" : "mock"}`}>
              {aiMode === "claude" ? "AI: Claude (live)" : "AI: scripted demo responses"}
            </span>
          )}
          <label className="toggle">
            <input type="checkbox" checked={autoScan} onChange={(e) => setAutoScan(e.target.checked)} />
            Auto-scan every 30s
          </label>
          <button className="primary" onClick={() => void scan()} disabled={scanning}>
            {scanning ? "Scanning…" : "Scan Reddit now"}
          </button>
          <button className="ghost" onClick={reset}>
            Reset demo
          </button>
        </div>
      </header>

      <div className="layout">
        <section>
          <nav className="tabs">
            {(["review", "posted", "filtered", "rejected"] as Tab[]).map((t) => (
              <button key={t} className={tab === t ? "active" : ""} onClick={() => setTab(t)}>
                {{ review: "Needs review", posted: "Posted", filtered: "Filtered out", rejected: "Rejected" }[t]}
                <span className="count">{counts[t]}</span>
              </button>
            ))}
          </nav>

          {visible.length === 0 && (
            <div className="empty">
              {items.length === 0 ? "Click “Scan Reddit now” to find threads." : "Nothing here yet."}
            </div>
          )}

          {visible.map((item) => (
            <Card
              key={item.post.id}
              item={item}
              live={mode === "live"}
              onEdit={(text) => update(item.post.id, { editedReply: text })}
              onApprove={() => void approve(item)}
              onReject={() => reject(item)}
              onRetry={() => retry(item)}
            />
          ))}
        </section>

        <aside className="log">
          <h2>Activity</h2>
          {log.length === 0 && <p className="muted">No activity yet.</p>}
          <ul>
            {log.map((l, i) => (
              <li key={i}>
                <time>{new Date(l.at).toLocaleTimeString()}</time>
                {l.text}
              </li>
            ))}
          </ul>
        </aside>
      </div>
    </main>
  );
}

function Card(props: {
  item: QueueItem;
  live: boolean;
  onEdit: (t: string) => void;
  onApprove: () => void;
  onReject: () => void;
  onRetry: () => void;
}) {
  const { item, live } = props;
  const { post, score, draft, status } = item;
  const busy = status === "scoring" || status === "drafting" || status === "posting";

  return (
    <article className={`card ${status}`}>
      <div className="meta">
        <span className="sr">r/{post.subreddit}</span>
        <span>{post.author}</span>
        <span>{timeAgo(post.createdUtc)}</span>
        {live && (
          <a href={post.url} target="_blank" rel="noreferrer">
            View thread ↗
          </a>
        )}
        {score && <span className={`score s${score.score >= 8 ? "hi" : score.score >= 6 ? "mid" : "lo"}`}>{score.score}/10</span>}
      </div>

      <h3>{post.title}</h3>
      <p className="body">{post.body}</p>

      {score && (
        <div className="why">
          <div>
            <b>Why:</b> {score.reason}
          </div>
          <div className={score.promotionAllowed ? "ok" : "warn"}>
            <b>Sub rules:</b> {score.ruleNote} {score.promotionAllowed ? "" : "(reply will not mention the brand)"}
          </div>
        </div>
      )}

      {busy && (
        <div className="progress">
          <span className="spinner" />
          {status === "scoring" ? "Scoring relevance…" : status === "drafting" ? "Drafting reply…" : "Posting…"}
        </div>
      )}

      {item.error && (
        <div className="error">
          {item.error}
          {status === "error" && (
            <button className="link" onClick={props.onRetry}>
              Retry
            </button>
          )}
        </div>
      )}

      {draft && (status === "review" || status === "posting") && (
        <div className="draft">
          <div className="draft-head">
            <b>Draft reply</b>
            {draft.selfCheck.passes ? (
              <span className="chip ok">Brand-safety check passed</span>
            ) : (
              <span className="chip warn">Check flagged {draft.selfCheck.issues.length} issue(s)</span>
            )}
          </div>
          {!draft.selfCheck.passes && (
            <ul className="issues">
              {draft.selfCheck.issues.map((x, i) => (
                <li key={i}>{x}</li>
              ))}
            </ul>
          )}
          <textarea
            value={item.editedReply ?? draft.reply}
            onChange={(e) => props.onEdit(e.target.value)}
            rows={7}
            disabled={status === "posting"}
          />
          <div className="actions">
            <button className="primary" onClick={props.onApprove} disabled={status === "posting"}>
              {live ? "Approve & post to Reddit" : "Approve & post (simulated)"}
            </button>
            <button className="ghost" onClick={props.onRetry} disabled={status === "posting"}>
              Regenerate
            </button>
            <button className="ghost danger" onClick={props.onReject} disabled={status === "posting"}>
              Reject
            </button>
          </div>
        </div>
      )}

      {status === "posted" && (
        <div className="posted">
          <div className="posted-head">
            {item.simulated ? "Simulated comment (not sent to Reddit)" : "Posted to Reddit"}
            {item.postedUrl && (
              <a href={item.postedUrl} target="_blank" rel="noreferrer">
                Open comment ↗
              </a>
            )}
          </div>
          <div className="comment">
            <span className="you">u/your_brand_account · just now</span>
            <p>{item.editedReply}</p>
          </div>
        </div>
      )}
    </article>
  );
}
