import { NextResponse } from "next/server";
import { scorePost } from "@/lib/claude";
import { hasClaudeKey, scriptedScore } from "@/lib/scripted";
import { errorMessage, parsePost } from "@/lib/validate";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function POST(req: Request) {
  try {
    const { post } = (await req.json()) as { post?: unknown };
    const parsed = parsePost(post);
    const score = hasClaudeKey() ? await scorePost(parsed) : await scriptedScore(parsed.id);
    return NextResponse.json({ score });
  } catch (err) {
    return NextResponse.json({ error: errorMessage(err) }, { status: 500 });
  }
}
