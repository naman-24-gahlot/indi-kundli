import { NextResponse } from "next/server";
import { redis } from "@/lib/redis";

const CHAT_FLAG_KEY = "chat:session:active";
const CHAT_QUEUE_KEY = "chat:queue";
const USERNAME_RE = /^[a-z0-9_]{3,20}$/;
const MESSAGE_MAX_CHARS = 1000;

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const username = String(body?.username ?? "").trim().toLowerCase();
  const message = String(body?.message ?? "").trim();

  if (!USERNAME_RE.test(username)) {
    return NextResponse.json({ error: "Invalid username." }, { status: 400 });
  }
  if (!message || message.length > MESSAGE_MAX_CHARS) {
    return NextResponse.json(
      { error: `Message must be 1-${MESSAGE_MAX_CHARS} characters.` },
      { status: 400 },
    );
  }

  try {
    const active = await redis.exists(CHAT_FLAG_KEY);
    if (!active) {
      return NextResponse.json({ error: "Live chat is not active." }, { status: 409 });
    }

    const id = crypto.randomUUID();
    await redis.rpush(CHAT_QUEUE_KEY, JSON.stringify({ id, username, message }));
    return NextResponse.json({ id });
  } catch (err) {
    console.error("[chat/send] error:", err);
    return NextResponse.json({ error: "Server error. Please try again." }, { status: 500 });
  }
}
