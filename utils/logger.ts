import { query } from "./db";

export async function logEvent(
  eventType: string,
  details?: string,
  userId?: number | null
) {
  try {
    await query(
      `INSERT INTO event_logs (event_type, details, user_id) VALUES ($1, $2, $3)`,
      [eventType, details || null, userId ?? null]
    );
  } catch (err) {
    console.error("Failed to log event:", err);
  }
}
