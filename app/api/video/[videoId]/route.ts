import { NextResponse } from "next/server";
import { getUserFromRequest } from "@/utils/auth";
import { getYouTubeClientForUser } from "@/utils/youtube";
import { logEvent } from "@/utils/logger";

export async function GET(req: Request, { params }: any) {
  try {
    const user = await getUserFromRequest(req);
    if (!user)
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const videoId = (await params).videoId;
    if (
      !videoId ||
      typeof videoId !== "string" ||
      videoId.trim().length === 0
    ) {
      console.error(" Missing or invalid videoId:", videoId);
      return NextResponse.json(
        { error: "Invalid or missing videoId" },
        { status: 400 }
      );
    }

    const yt = await getYouTubeClientForUser(user);

    const res = await yt.videos.list({
      id: [videoId],
      part: ["snippet", "statistics", "status"],
    });

    if (res?.data?.items?.length) {
      await logEvent("FETCH_VIDEO", videoId, user.id);
      return NextResponse.json(res.data.items[0]);
    }

    console.warn(
      "⚠ Video not found via direct lookup. Trying playlist fallback..."
    );

    const channelRes = await yt.channels.list({
      part: ["contentDetails"],
      mine: true,
    });

    const uploadsPlaylistId =
      channelRes.data.items?.[0]?.contentDetails?.relatedPlaylists?.uploads;

    if (!uploadsPlaylistId) {
      return NextResponse.json(
        { error: "No uploads playlist found for this channel." },
        { status: 404 }
      );
    }

    const playlistItems = await yt.playlistItems.list({
      playlistId: uploadsPlaylistId,
      part: ["contentDetails"],
      maxResults: 50,
    });

    const ids = playlistItems.data.items
      ?.map((i) => i.contentDetails?.videoId)
      .filter(Boolean);

    if (!ids?.includes(videoId)) {
      return NextResponse.json(
        { error: "Video does not belong to this channel." },
        { status: 404 }
      );
    }

    const fallbackRes = await yt.videos.list({
      id: [videoId],
      part: ["snippet", "statistics", "status"],
    });

    if (!fallbackRes?.data?.items?.length) {
      return NextResponse.json({ error: "Video not found." }, { status: 404 });
    }

    await logEvent("FETCH_VIDEO", videoId, user.id);
    return NextResponse.json(fallbackRes.data.items[0]);
  } catch (err) {
    console.error("Video GET error:", err);
    return NextResponse.json(
      { error: "Failed to fetch video" },
      { status: 500 }
    );
  }
}

export async function PUT(req: Request, { params }: any) {
  try {
    const user = await getUserFromRequest(req);
    if (!user)
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const videoId = (await params).videoId;
    const body = await req.json();
    const { title, description } = body;

    const yt = await getYouTubeClientForUser(user);

    const existing = await yt.videos.list({
      id: [videoId],
      part: ["snippet"],
    });

    if (!existing.data.items?.length) {
      return NextResponse.json({ error: "Video not found" }, { status: 404 });
    }

    const oldSnippet = existing.data.items[0].snippet;

    const updatedSnippet = {
      ...oldSnippet,
      title,
      description,
    };

    const response = await yt.videos.update({
      part: ["snippet"],
      requestBody: {
        id: videoId,
        snippet: updatedSnippet,
      },
    });

    await logEvent(
      "UPDATE_VIDEO",
      JSON.stringify({ videoId, ...body }),
      user.id
    );

    return NextResponse.json(response.data);
  } catch (err) {
    console.error("Video PUT error:", err);
    return NextResponse.json(
      { error: "Failed to update video" },
      { status: 500 }
    );
  }
}
