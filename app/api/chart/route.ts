import { NextResponse } from "next/server";
import { geocode, utcOffsetFor } from "@/lib/geocode";
import { fetchBirthDetails, fetchDashaPeriods, fetchPlanetPositions } from "@/lib/prokerala";
import { profileKey, redis, type Chart, type Profile } from "@/lib/redis";

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const username = String(body?.username ?? "").trim().toLowerCase();
  if (!username) {
    return NextResponse.json({ error: "Missing username." }, { status: 400 });
  }

  const key = profileKey(username);

  try {
    const profile = await redis.get<Profile>(key);
    if (!profile) {
      return NextResponse.json({ error: "No such profile." }, { status: 404 });
    }

    if (profile.chart) {
      return NextResponse.json({ chart: profile.chart, cached: true });
    }

    const coords = await geocode(profile.birthplace);
    const offset = utcOffsetFor(profile.dob, profile.time, coords);
    const datetime = `${profile.dob}T${profile.time}:00${offset}`;
    const coordinates = `${coords.lat},${coords.lon}`;

    const [planetPositions, birthDetails, dashaPeriods] = await Promise.all([
      fetchPlanetPositions(datetime, coordinates),
      fetchBirthDetails(datetime, coordinates),
      fetchDashaPeriods(datetime, coordinates),
    ]);

    const ascendantEntry = planetPositions.planet_position.find((p) =>
      /ascendant/i.test(p.name),
    );

    const planets = planetPositions.planet_position
      .filter((p) => !/ascendant/i.test(p.name))
      .map((p) => ({
        name: p.name,
        sign: p.rasi.name,
        signLord: p.rasi.lord.name,
        degree: p.degree,
        isRetrograde: p.is_retrograde,
        position: p.position,
      }));

    const mahadashaSequence = dashaPeriods.dasha_periods.map((d) => ({
      planet: d.name,
      start: d.start,
      end: d.end,
    }));

    const now = Date.now();
    const currentMahadasha =
      mahadashaSequence.find((d) => {
        const start = Date.parse(d.start);
        const end = Date.parse(d.end);
        return now >= start && now <= end;
      }) ?? null;

    const chart: Chart = {
      ascendant: ascendantEntry
        ? { sign: ascendantEntry.rasi.name, degree: ascendantEntry.degree }
        : null,
      moonSign: birthDetails.chandra_rasi.name,
      sunSign: birthDetails.soorya_rasi.name,
      nakshatra: {
        name: birthDetails.nakshatra.name,
        pada: birthDetails.nakshatra.pada,
        lord: birthDetails.nakshatra.lord.name,
      },
      planets,
      currentMahadasha,
      mahadashaSequence,
      computedAt: new Date().toISOString(),
    };

    await redis.set(key, { ...profile, chart });

    return NextResponse.json({ chart, cached: false });
  } catch (err) {
    console.error("[chart] error:", err);
    const message = err instanceof Error ? err.message : "Failed to compute chart.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
