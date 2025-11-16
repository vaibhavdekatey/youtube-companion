import { NextResponse } from "next/server";
import { getUserFromRequest } from "@/utils/auth";
import { getYouTubeClientForUser } from "@/utils/youtube";
import { logEvent } from "@/utils/logger";

export async function GET(req: Request) {
  try {
    const user = await getUserFromRequest(req);
    if (!user)
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const yt = await getYouTubeClientForUser(user);

    // Step 1: Fetch user's channel to get uploads playlist
    const channelRes = await yt.channels.list({
      part: ["contentDetails"],
      mine: true,
    });

    const uploadsPlaylistId =
      channelRes.data.items?.[0]?.contentDetails?.relatedPlaylists?.uploads;

    if (!uploadsPlaylistId) {
      return NextResponse.json([]);
    }

    // Step 2: Fetch playlist items (video IDs)
    const playlistItemsRes = await yt.playlistItems.list({
      playlistId: uploadsPlaylistId,
      part: ["snippet", "contentDetails"],
      maxResults: 50,
    });

    const ids = playlistItemsRes.data.items
      ?.map((i) => i.contentDetails?.videoId)
      .filter(Boolean);

    if (!ids || ids.length === 0) {
      return NextResponse.json([]);
    }

    // Step 3: Fetch full video details
    const results = await yt.videos.list({
      id: ids,
      part: ["snippet", "statistics", "status"],
    });

    await logEvent("FETCH_VIDEOS", null, user.id);

    return NextResponse.json(results.data.items || []);
  } catch (err) {
    console.error("Videos GET error:", err);
    return NextResponse.json(
      { error: "Failed to fetch videos" },
      { status: 500 }
    );
  }
}
