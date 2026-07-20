import { NextResponse } from "next/server";
import { istDate, istDayOfMonth } from "@/lib/date";
import { profileKey, redis, type Profile } from "@/lib/redis";
import presetQuotesJson from "@/data/presetQuotes.json";

const presetQuotes = presetQuotesJson as Record<string, string[]>;
const USERNAME_RE = /^[a-z0-9_]{3,20}$/;

// Stable bucket pick for profiles whose chart (and moon sign) isn't cast yet.
function stableHash(s: string): number {
  let h = 0;
  for (let i = 0; i < s.length; i++) {
    h = (h * 31 + s.charCodeAt(i)) >>> 0;
  }
  return h;
}

export async function GET(request: Request) {
  const username = String(new URL(request.url).searchParams.get("username") ?? "")
    .trim()
    .toLowerCase();
  if (!USERNAME_RE.test(username)) {
    return NextResponse.json({ error: "Invalid username." }, { status: 400 });
  }

  const date = istDate();

  // Live quote first — written by the laptop worker whenever it's up.
  try {
    const stored = await redis.get<{ quote: string }>(`quote:${username}:${date}`);
    if (stored?.quote) {
      return NextResponse.json({ quote: stored.quote, source: "live" });
    }
  } catch (err) {
    console.error("[quote] redis read failed, falling back to presets:", err);
  }

  // Preset fallback: bucket by moon sign, indexed by IST day-of-month.
  let moonSign: string | null = null;
  try {
    const profile = await redis.get<Profile>(profileKey(username));
    moonSign = profile?.chart?.moonSign ?? null;
  } catch {
    // profile unavailable — hash the username into a stable bucket below
  }

  const signs = Object.keys(presetQuotes);
  const sign =
    moonSign && presetQuotes[moonSign] ? moonSign : signs[stableHash(username) % signs.length];
  const bucket = presetQuotes[sign];
  const quote = bucket[(istDayOfMonth() - 1) % bucket.length];

  return NextResponse.json({ quote, source: "preset", sign });
}
