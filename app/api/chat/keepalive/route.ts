import { NextResponse } from "next/server";
import { redis } from "@/lib/redis";

const CHAT_FLAG_KEY = "chat:session:active";
const SESSION_TTL_S = 120;

export async function POST() {
  try {
    // EXPIRE returns 0 when the key doesn't exist, so this can only refresh
    // an already-active session — it can never turn chat on by itself.
    const refreshed = await redis.expire(CHAT_FLAG_KEY, SESSION_TTL_S);
    if (!refreshed) {
      return NextResponse.json({ error: "Chat session is not active." }, { status: 409 });
    }
    return NextResponse.json({ chatActive: true });
  } catch (err) {
    console.error("[chat/keepalive] error:", err);
    return NextResponse.json({ error: "Server error. Please try again." }, { status: 500 });
  }
}
