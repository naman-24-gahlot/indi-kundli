import { NextResponse } from "next/server";
import { verifyPin } from "@/lib/auth";
import { profileKey, redis, type Profile } from "@/lib/redis";

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  if (!body) {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  const username = String(body.username ?? "").trim().toLowerCase();
  const pin = String(body.pin ?? "");

  try {
    const profile = await redis.get<Profile>(profileKey(username));

    if (!profile || !verifyPin(pin, profile.pin_hash)) {
      return NextResponse.json({ error: "Incorrect username or PIN." }, { status: 401 });
    }

    return NextResponse.json({ username });
  } catch (err) {
    console.error("[login] Redis error:", err);
    return NextResponse.json({ error: "Server error. Please try again." }, { status: 500 });
  }
}
