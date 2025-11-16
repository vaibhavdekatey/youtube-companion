// app/api/comments/[videoId]/route.ts
import { NextResponse } from "next/server";
import { getUserFromRequest } from "@/utils/auth";
import { getYouTubeClientForUser } from "@/utils/youtube";
import { logEvent } from "@/utils/logger";

export async function GET(_: Request, { params }: any) {
  try {
    const req = _ as Request;
    const user = await getUserFromRequest(req);
    if (!user)
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const videoId = (await params).videoId;
    const yt = await getYouTubeClientForUser(user);

    const res = await yt.commentThreads.list({
      videoId,
      part: ["snippet", "replies"],
      maxResults: 100,
    });

    await logEvent("FETCH_COMMENTS", videoId, user.id);

    return NextResponse.json(res.data.items || []);
  } catch (err) {
    console.error("Comments GET error:", err);
    return NextResponse.json(
      { error: "Failed to fetch comments" },
      { status: 500 }
    );
  }
}

export async function POST(req: Request, { params }: any) {
  try {
    const user = await getUserFromRequest(req);
    if (!user)
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const videoId = (await params).videoId;
    const body = await req.json();
    const yt = await getYouTubeClientForUser(user);

    const result = await yt.commentThreads.insert({
      part: ["snippet"],
      requestBody: {
        snippet: {
          videoId,
          topLevelComment: { snippet: { textOriginal: body.text } },
        },
      },
    });

    await logEvent(
      "ADD_COMMENT",
      JSON.stringify({ videoId, text: body.text }),
      user.id
    );

    return NextResponse.json(result.data);
  } catch (err) {
    console.error("Comments POST error:", err);
    return NextResponse.json(
      { error: "Failed to add comment" },
      { status: 500 }
    );
  }
}
