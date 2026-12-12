# Reply Desk: Reddit approve-and-post demo

This app finds Reddit threads that are relevant to a brand, scores them and drafts a helpful reply with Claude, then posts **only after a person clicks Approve**.

- **Mock mode** (default) uses invented sample threads and simulated posting. You only need a Claude API key.
- **Live mode** searches real subreddits and posts real comments. It needs approved Reddit API credentials.

The demo brand, **Fernwick**, is fictional. Replace `lib/brand.ts` with your client's brief.

## How it works

| Step | Where | What it does |
|---|---|---|
| Scan | `app/api/scan` | Mock: returns the next 4 sample threads. Live: searches the configured subreddits for the brand keywords. |
| Score | `app/api/score` → `lib/claude.ts` | Claude rates relevance from 0 to 10 and checks whether the subreddit allows a disclosed brand mention |
| Draft | `app/api/draft` → `lib/claude.ts` | Claude writes the reply in the brand voice, then checks it against the brief |
| Review | `app/page.tsx` | A person edits, approves, rejects or regenerates the draft |
| Post | `app/api/post` | Mock: simulates the post. Live: posts the comment through Reddit's API. |

The queue is saved in the browser (localStorage), so no database is needed for the demo. HTTP Basic auth protects every route (`middleware.ts`), using `DEMO_PASSWORD`.

## Run locally

Requires Node.js 20 or later.

```bash
cp .env.example .env.local   # fill in ANTHROPIC_API_KEY and DEMO_PASSWORD
npm install
npm run dev                  # http://localhost:3000
```

## Deploy to Vercel

1. Push this folder to a **private** GitHub repo.
2. In Vercel, choose **Add New → Project**, import the repo, and keep the framework preset as Next.js.
3. Under **Settings → Environment Variables**, add:
   - `DEMO_PASSWORD`: required. Without it the deployed app refuses all requests.
   - `ANTHROPIC_API_KEY`: from console.anthropic.com
   - `MOCK_MODE` = `true`
4. Deploy, open the URL, and log in with any username and your `DEMO_PASSWORD`.

## Switching to live Reddit

Once Reddit approves your API access and you have a script app:

1. In Vercel, set the `REDDIT_*` variables (see `.env.example`) and `MOCK_MODE=false`, then redeploy.
2. Point `REDDIT_SUBREDDITS` at **your own test subreddit** first.
3. If requests fail with HTTP 403 from Vercel, Reddit may be blocking cloud-hosting IP addresses. Run the app from another host in that case.

## Settings

- Model: `claude-opus-5-5` by default. Override with `CLAUDE_MODEL`.
- Scoring runs at `effort: low` and drafting at `effort: medium`.
- Claude calls use server-side refusal fallback (`fallbacks: "default"`). If a request is declined, it reruns on a fallback model.
