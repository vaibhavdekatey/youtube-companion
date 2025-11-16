import { NextResponse } from "next/server";

export async function GET() {
  const root = "https://accounts.google.com/o/oauth2/v2/auth";
  const params = new URLSearchParams({
    client_id: process.env.YT_CLIENT_ID || "",
    redirect_uri: process.env.YT_REDIRECT_URL || "",
    response_type: "code",
    access_type: "offline",
    prompt: "consent",
    scope: [
      "https://www.googleapis.com/auth/youtube.readonly",
      "https://www.googleapis.com/auth/youtube.force-ssl",
      "https://www.googleapis.com/auth/youtube",
      "https://www.googleapis.com/auth/userinfo.profile",
      "https://www.googleapis.com/auth/userinfo.email",
      "openid",
    ].join(" "),
  });

  return NextResponse.redirect(`${root}?${params.toString()}`);
}
