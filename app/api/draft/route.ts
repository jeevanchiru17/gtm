import { NextResponse } from "next/server";
import { draftReply } from "@/lib/claude";
import { hasClaudeKey, scriptedDraft } from "@/lib/scripted";
import { errorMessage, parsePost, parseScore } from "@/lib/validate";

export const dynamic = "force-dynamic";
export const maxDuration = 120;

export async function POST(req: Request) {
  try {
    const { post, score } = (await req.json()) as { post?: unknown; score?: unknown };
    const parsed = parsePost(post);
    const draft = hasClaudeKey()
      ? await draftReply(parsed, parseScore(score))
      : await scriptedDraft(parsed.id);
    return NextResponse.json({ draft });
  } catch (err) {
    return NextResponse.json({ error: errorMessage(err) }, { status: 500 });
  }
}
