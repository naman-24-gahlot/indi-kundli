import { NextResponse } from "next/server";
import { redis } from "@/lib/redis";

const ID_RE = /^[a-zA-Z0-9-]{1,64}$/;

type StoredResponse = { reply?: string; at?: string; error?: string };

export async function GET(request: Request) {
  const id = new URL(request.url).searchParams.get("id") ?? "";
  if (!ID_RE.test(id)) {
    return NextResponse.json({ error: "Invalid id." }, { status: 400 });
  }

  try {
    const stored = await redis.get<StoredResponse>(`chat:response:${id}`);
    if (!stored) {
      return NextResponse.json({ pending: true });
    }
    return NextResponse.json({ pending: false, ...stored });
  } catch (err) {
    console.error("[chat/response] error:", err);
    return NextResponse.json({ error: "Server error. Please try again." }, { status: 500 });
  }
}
