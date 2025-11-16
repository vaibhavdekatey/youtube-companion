import { google } from "googleapis";
import { query } from "./db";

export async function getYouTubeClientForUser(user: any) {
  const oauth2Client = new google.auth.OAuth2(
    process.env.YT_CLIENT_ID,
    process.env.YT_CLIENT_SECRET,
    process.env.YT_REDIRECT_URL
  );

  oauth2Client.setCredentials({
    access_token: user.access_token ?? null,
    refresh_token: user.refresh_token ?? null,
    expiry_date: user.expiry_date ?? null,
  });

  oauth2Client.on &&
    oauth2Client.on("tokens", async (tokens: any) => {
      try {
        const updAccess = tokens.access_token ?? null;
        const updRefresh = tokens.refresh_token ?? user.refresh_token ?? null;
        const updExpiry = tokens.expiry_date ?? null;

        await query(
          `UPDATE users SET access_token = $1, refresh_token = $2, expiry_date = $3, updated_at = NOW() WHERE id = $4`,
          [updAccess, updRefresh, updExpiry, user.id]
        );
      } catch (err) {
        console.error("Failed to persist refreshed tokens:", err);
      }
    });

  return google.youtube({ version: "v3", auth: oauth2Client });
}
