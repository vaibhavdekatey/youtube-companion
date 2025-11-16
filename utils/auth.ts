import jwt from "jsonwebtoken";
import { cookies } from "next/headers";
import { NextRequest } from "next/server";
import { query } from "./db";

const SESSION_COOKIE_NAME = "yt_session";
const JWT_SECRET = process.env.SESSION_SECRET || "please-set-session-secret";

export function createSessionToken(payload: object) {
  return jwt.sign(payload, JWT_SECRET, { expiresIn: "30d" });
}

export function verifySessionToken(token: string) {
  try {
    return jwt.verify(token, JWT_SECRET) as any;
  } catch (err) {
    return null;
  }
}

export async function getUserFromRequest(req: Request) {
  try {
    const cookieHeader = req.headers.get("cookie") || "";
    const cookie = require("cookie");
    const parsed = cookie.parse(cookieHeader || "");
    const token = parsed[SESSION_COOKIE_NAME];
    if (!token) return null;

    const payload = verifySessionToken(token);
    if (!payload || !payload.userId) return null;

    const userId = Number((payload as any).userId);
    const res = await query("SELECT * FROM users WHERE id = $1", [userId]);
    if (!res.rows || res.rows.length === 0) return null;
    return res.rows[0];
  } catch (err) {
    console.error("getUserFromRequest error:", err);
    return null;
  }
}
