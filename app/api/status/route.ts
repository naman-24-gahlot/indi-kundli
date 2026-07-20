import { NextResponse } from "next/server";
import { redis } from "@/lib/redis";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const [laptopOnline, chatActive] = await Promise.all([
      redis.exists("laptop:heartbeat"),
      redis.exists("chat:session:active"),
    ]);
    return NextResponse.json({
      laptopOnline: Boolean(laptopOnline),
      chatActive: Boolean(chatActive),
    });
  } catch (err) {
    // Redis unreachable reads as "everything offline" rather than a 500 —
    // the UI treats this the same as the laptop being off.
    console.error("[status] error:", err);
    return NextResponse.json({ laptopOnline: false, chatActive: false });
  }
}
