import { NextResponse } from "next/server";
import { getUserFromRequest } from "@/utils/auth";
import { query } from "@/utils/db";

export async function GET(req: Request) {
  try {
    const user = await getUserFromRequest(req);
    if (!user)
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const result = await query(
      "SELECT * FROM event_logs WHERE user_id = $1 ORDER BY created_at DESC",
      [user.id]
    );
    return NextResponse.json(result.rows);
  } catch (err) {
    console.error("Logs GET error:", err);
    return NextResponse.json(
      { error: "Failed to fetch logs" },
      { status: 500 }
    );
  }
}
