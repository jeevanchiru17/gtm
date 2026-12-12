import { NextResponse } from "next/server";
import { isMockMode, postComment } from "@/lib/reddit";
import { errorMessage, parsePost } from "@/lib/validate";

export const dynamic = "force-dynamic";
export const maxDuration = 30;

// Called only when a human clicks "Approve & post" in the dashboard.
export async function POST(req: Request) {
  try {
    const { post, reply } = (await req.json()) as { post?: unknown; reply?: unknown };
    const target = parsePost(post);
    const text = typeof reply === "string" ? reply.trim() : "";
    if (!text) throw new Error("Reply is empty.");
    if (text.length > 10_000) throw new Error("Reply is too long for Reddit.");

    if (isMockMode()) {
      // Simulated post: nothing is sent to Reddit.
      await new Promise((r) => setTimeout(r, 900));
      return NextResponse.json({ simulated: true, url: null });
    }

    const url = await postComment(target.id, text);
    return NextResponse.json({ simulated: false, url });
  } catch (err) {
    return NextResponse.json({ error: errorMessage(err) }, { status: 500 });
  }
}
