import { NextResponse } from "next/server";
import { hashPin } from "@/lib/auth";
import { profileKey, redis, type Profile } from "@/lib/redis";

const USERNAME_RE = /^[a-z0-9_]{3,20}$/;
const PIN_RE = /^\d{4}$/;

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  if (!body) {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  const username = String(body.username ?? "").trim().toLowerCase();
  const pin = String(body.pin ?? "");
  const dob = String(body.dob ?? "");
  const time = String(body.time ?? "");
  const birthplace = String(body.birthplace ?? "").trim();
  const gender = String(body.gender ?? "");

  if (!USERNAME_RE.test(username)) {
    return NextResponse.json(
      { error: "Username must be 3-20 characters: lowercase letters, numbers, underscores." },
      { status: 400 },
    );
  }
  if (!PIN_RE.test(pin)) {
    return NextResponse.json({ error: "PIN must be exactly 4 digits." }, { status: 400 });
  }
  if (!dob || !time || !birthplace || !gender) {
    return NextResponse.json({ error: "All fields are required." }, { status: 400 });
  }

  const key = profileKey(username);

  try {
    const existing = await redis.get(key);
    if (existing) {
      return NextResponse.json({ error: "That username is taken." }, { status: 409 });
    }

    const profile: Profile = {
      pin_hash: hashPin(pin),
      dob,
      time,
      birthplace,
      gender,
      chart: null,
      created_at: new Date().toISOString(),
    };

    await redis.set(key, profile);

    return NextResponse.json({ username });
  } catch (err) {
    console.error("[signup] Redis error:", err);
    return NextResponse.json({ error: "Server error. Please try again." }, { status: 500 });
  }
}
