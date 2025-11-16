// app/api/comments/[videoId]/[commentId]/reply/route.ts
import { NextResponse } from "next/server";
import { getUserFromRequest } from "@/utils/auth";
import { getYouTubeClientForUser } from "@/utils/youtube";
import { logEvent } from "@/utils/logger";

export async function POST(req: Request, { params }: any) {
  try {
    const user = await getUserFromRequest(req);
    if (!user)
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { commentId } = params;
    const body = await req.json();
    const yt = await getYouTubeClientForUser(user);

    const result = await yt.comments.insert({
      part: ["snippet"],
      requestBody: {
        snippet: { parentId: commentId, textOriginal: body.text },
      },
    });

    await logEvent(
      "REPLY_COMMENT",
      JSON.stringify({ commentId, text: body.text }),
      user.id
    );

    return NextResponse.json(result.data);
  } catch (err) {
    console.error("Reply error:", err);
    return NextResponse.json(
      { error: "Failed to reply to comment" },
      { status: 500 }
    );
  }
}
