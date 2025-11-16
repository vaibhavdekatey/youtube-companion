// app/api/oauth/callback/route.ts
import { NextResponse } from "next/server";
import { google } from "googleapis";
import { query } from "@/utils/db";
import { createSessionToken } from "@/utils/auth";
import cookie from "cookie";
import { logEvent } from "@/utils/logger";

export async function GET(req: Request) {
  try {
    const url = new URL(req.url);
    const code = url.searchParams.get("code");
    if (!code) {
      return NextResponse.json({ error: "Missing code" }, { status: 400 });
    }

    const oauth2Client = new google.auth.OAuth2(
      process.env.YT_CLIENT_ID,
      process.env.YT_CLIENT_SECRET,
      process.env.YT_REDIRECT_URL
    );

    // Exchange code for tokens
    const { tokens } = await oauth2Client.getToken(code);
    oauth2Client.setCredentials(tokens);

    // Fetch userinfo
    const oauth2 = google.oauth2({ auth: oauth2Client, version: "v2" });
    const userinfoRes = await oauth2.userinfo.get();
    const profile = userinfoRes.data;

    // Upsert user in DB
    const googleId = profile.id;
    const email = profile.email || null;
    const accessToken = tokens.access_token || null;
    const refreshToken = tokens.refresh_token || null;
    const expiryDate = tokens.expiry_date ? Number(tokens.expiry_date) : null;

    // check if user exists
    const existing = await query("SELECT * FROM users WHERE google_id = $1", [
      googleId,
    ]);
    let user;
    if (existing.rows.length > 0) {
      const res = await query(
        `UPDATE users SET email = $1, access_token = $2, refresh_token = $3, expiry_date = $4, updated_at = NOW() WHERE google_id = $5 RETURNING *`,
        [email, accessToken, refreshToken, expiryDate, googleId]
      );
      user = res.rows[0];
    } else {
      const res = await query(
        `INSERT INTO users (google_id, email, access_token, refresh_token, expiry_date) VALUES ($1,$2,$3,$4,$5) RETURNING *`,
        [googleId, email, accessToken, refreshToken, expiryDate]
      );
      user = res.rows[0];
    }

    // create session token
    const token = createSessionToken({ userId: user.id });

    // set cookie and redirect to dashboard video list
    const cookieSerialized = cookie.serialize("yt_session", token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 30, // 30 days
    });

    await logEvent(
      "USER_LOGIN",
      `user ${user.email || user.google_id} logged in`,
      user.id
    );

    const res = NextResponse.redirect(
      `${process.env.APP_URL || "http://localhost:3000"}/dashboard/videos`
    );
    res.headers.set("Set-Cookie", cookieSerialized);
    return res;
  } catch (err) {
    console.error("OAuth callback error:", err);
    return NextResponse.json(
      { error: "OAuth callback failed" },
      { status: 500 }
    );
  }
}
