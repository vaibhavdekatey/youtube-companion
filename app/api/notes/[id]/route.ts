import { NextResponse } from "next/server";
import { getUserFromRequest } from "@/utils/auth";
import { query } from "@/utils/db";
import { logEvent } from "@/utils/logger";

export async function PUT(req: Request, { params }: any) {
  try {
    const user = await getUserFromRequest(req);
    if (!user)
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const body = await req.json();

    const check = await query(
      "SELECT * FROM notes WHERE id = $1 AND user_id = $2",
      [params.id, user.id]
    );
    if (check.rows.length === 0) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }

    const result = await query(
      `UPDATE notes SET text = $1, updated_at = NOW() WHERE id = $2 RETURNING *`,
      [body.text, params.id]
    );

    await logEvent("EDIT_NOTE", body.text, user.id);

    return NextResponse.json(result.rows[0]);
  } catch (err) {
    console.error("Note PUT error:", err);
    return NextResponse.json(
      { error: "Failed to update note" },
      { status: 500 }
    );
  }
}

export async function DELETE(_: Request, { params }: any) {
  try {
    const user = await getUserFromRequest(_ as Request);
    if (!user)
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const check = await query(
      "SELECT * FROM notes WHERE id = $1 AND user_id = $2",
      [(await params).id, user.id]
    );
    if (check.rows.length === 0) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }

    await query("DELETE FROM notes WHERE id = $1", [params.id]);
    await logEvent("DELETE_NOTE", params.id, user.id);

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("Note DELETE error:", err);
    return NextResponse.json(
      { error: "Failed to delete note" },
      { status: 500 }
    );
  }
}
