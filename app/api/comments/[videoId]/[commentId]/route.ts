import { NextResponse } from "next/server";
import { getUserFromRequest } from "@/utils/auth";
import { getYouTubeClientForUser } from "@/utils/youtube";
import { logEvent } from "@/utils/logger";

export async function DELETE(_: Request, { params }: any) {
  try {
    const req = _ as Request;
    const user = await getUserFromRequest(req);
    if (!user)
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { commentId } = await params;
    const yt = await getYouTubeClientForUser(user);

    await yt.comments.delete({ id: commentId });

    await logEvent("DELETE_COMMENT", commentId, user.id);

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("Delete comment error:", err);
    return NextResponse.json(
      { error: "Failed to delete comment" },
      { status: 500 }
    );
  }
}
