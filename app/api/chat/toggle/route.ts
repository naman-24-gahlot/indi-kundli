import { NextResponse } from "next/server";
import { redis } from "@/lib/redis";

const HEARTBEAT_KEY = "laptop:heartbeat";
const CHAT_FLAG_KEY = "chat:session:active";
const SESSION_TTL_S = 120;

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const on = body?.on;
  if (typeof on !== "boolean") {
    return NextResponse.json({ error: "Expected { on: boolean }." }, { status: 400 });
  }

  try {
    if (on) {
      const laptopOnline = await redis.exists(HEARTBEAT_KEY);
      if (!laptopOnline) {
        return NextResponse.json(
          { error: "Laptop offline — live chat needs the worker running." },
          { status: 409 },
        );
      }
      await redis.set(CHAT_FLAG_KEY, "1", { ex: SESSION_TTL_S });
      return NextResponse.json({ chatActive: true });
    }

    await redis.del(CHAT_FLAG_KEY);
    return NextResponse.json({ chatActive: false });
  } catch (err) {
    console.error("[chat/toggle] error:", err);
    return NextResponse.json({ error: "Server error. Please try again." }, { status: 500 });
  }
}
