import { NextResponse } from "next/server";
import { nextMockPosts } from "@/lib/mockPosts";
import { isMockMode, searchPosts } from "@/lib/reddit";
import { hasClaudeKey } from "@/lib/scripted";
import { errorMessage } from "@/lib/validate";

export const dynamic = "force-dynamic";

const BATCH_SIZE = 4;

export async function POST(req: Request) {
  try {
    const body = (await req.json().catch(() => ({}))) as { seenIds?: unknown };
    const seenIds = Array.isArray(body.seenIds) ? body.seenIds.map(String).slice(0, 1000) : [];

    const mock = isMockMode();
    const ai = hasClaudeKey() ? "claude" : "scripted";
    if (!mock && ai === "scripted") {
      throw new Error("Live Reddit mode needs ANTHROPIC_API_KEY; scripted responses only cover the sample threads.");
    }
    const posts = mock ? nextMockPosts(seenIds, BATCH_SIZE) : await searchPosts(seenIds, BATCH_SIZE);
    return NextResponse.json({ mock, ai, posts });
  } catch (err) {
    return NextResponse.json({ error: errorMessage(err) }, { status: 500 });
  }
}
