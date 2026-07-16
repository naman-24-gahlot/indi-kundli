import tzLookup from "tz-lookup";

export type Coordinates = { lat: number; lon: number };

export async function geocode(place: string): Promise<Coordinates> {
  const url = `https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(place)}`;
  const res = await fetch(url, {
    headers: { "User-Agent": "indi-kundli/0.1 (personal astrology project)" },
  });
  if (!res.ok) {
    throw new Error("Geocoding service unavailable.");
  }
  const results = (await res.json()) as Array<{ lat: string; lon: string }>;
  if (results.length === 0) {
    throw new Error(`Could not find "${place}". Try a more specific city name.`);
  }
  return { lat: Number.parseFloat(results[0].lat), lon: Number.parseFloat(results[0].lon) };
}

/** UTC offset (e.g. "+05:30") for a given wall-clock date/time at these coordinates. */
export function utcOffsetFor(dob: string, time: string, coords: Coordinates): string {
  const timeZone = tzLookup(coords.lat, coords.lon);
  const naive = new Date(`${dob}T${time}:00Z`);
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    timeZoneName: "longOffset",
  }).formatToParts(naive);
  const tzName = parts.find((p) => p.type === "timeZoneName")?.value ?? "GMT+00:00";
  const match = tzName.match(/GMT([+-]\d{2}:\d{2})?/);
  return match?.[1] ?? "+00:00";
}
