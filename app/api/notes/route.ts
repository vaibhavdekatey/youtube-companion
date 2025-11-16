import { NextResponse } from "next/server";
import { getUserFromRequest } from "@/utils/auth";
import { query } from "@/utils/db";
import { logEvent } from "@/utils/logger";

export async function GET(req: Request) {
  try {
    const user = await getUserFromRequest(req);
    if (!user)
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const result = await query(
      "SELECT * FROM notes WHERE user_id = $1 ORDER BY created_at DESC",
      [user.id]
    );
    return NextResponse.json(result.rows);
  } catch (err) {
    console.error("Notes GET error:", err);
    return NextResponse.json(
      { error: "Failed to fetch notes" },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const user = await getUserFromRequest(req);
    if (!user)
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const body = await req.json();
    const result = await query(
      `INSERT INTO notes (text, user_id) VALUES ($1, $2) RETURNING *`,
      [body.text, user.id]
    );

    await logEvent("ADD_NOTE", body.text, user.id);

    return NextResponse.json(result.rows[0]);
  } catch (err) {
    console.error("Notes POST error:", err);
    return NextResponse.json({ error: "Failed to add note" }, { status: 500 });
  }
}
