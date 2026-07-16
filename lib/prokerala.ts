// Server-side only. Talks to Prokerala's Astrology API v2.
// Endpoint paths, param names, and response field names verified against
// the official PHP SDK source (github.com/prokerala/astrology-sdk):
//   - Token: POST https://api.prokerala.com/token (client_credentials)
//   - Base:  https://api.prokerala.com/v2
//   - /astrology/planet-position  -> data.planet_position[]
//   - /astrology/birth-details    -> data.{nakshatra, chandra_rasi, soorya_rasi, zodiac, additional_info}
//   - /astrology/dasha-periods    -> data.dasha_periods[]

const TOKEN_URL = process.env.PROKERALA_TOKEN_URL ?? "https://api.prokerala.com/token";
const API_BASE = process.env.PROKERALA_API_BASE ?? "https://api.prokerala.com/v2";

// Lahiri ayanamsa, the standard reference point for Vedic (sidereal) charts.
const AYANAMSA = 1;

let cachedToken: { value: string; expiresAt: number } | null = null;

async function getAccessToken(): Promise<string> {
  if (cachedToken && Date.now() < cachedToken.expiresAt) {
    return cachedToken.value;
  }

  const clientId = process.env.PROKERALA_CLIENT_ID;
  const clientSecret = process.env.PROKERALA_CLIENT_SECRET;
  if (!clientId || !clientSecret) {
    throw new Error("Prokerala credentials are not configured.");
  }

  const res = await fetch(TOKEN_URL, {
    method: "POST",
    headers: {
      Accept: "application/json",
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: new URLSearchParams({
      grant_type: "client_credentials",
      client_id: clientId,
      client_secret: clientSecret,
    }),
  });

  const data = await res.json();
  if (!res.ok || !data.access_token) {
    throw new Error(data?.errors?.[0]?.detail ?? "Failed to authenticate with Prokerala.");
  }

  cachedToken = { value: data.access_token, expiresAt: Date.now() + (data.expires_in - 60) * 1000 };
  return cachedToken.value;
}

async function callProkerala<T>(path: string, params: Record<string, string | number>): Promise<T> {
  const token = await getAccessToken();
  const query = new URLSearchParams(params as Record<string, string>).toString();
  const res = await fetch(`${API_BASE}${path}?${query}`, {
    headers: { Authorization: `Bearer ${token}`, Accept: "application/json" },
  });

  const body = await res.json();
  if (!res.ok) {
    throw new Error(body?.errors?.[0]?.detail ?? `Prokerala request to ${path} failed.`);
  }
  return body.data as T;
}

export type RasiRef = { id: number; name: string; lord: { id: number; name: string } };

type PlanetPositionResponse = {
  planet_position: Array<{
    id: number;
    name: string;
    longitude: number;
    is_retrograde: boolean;
    position: number;
    degree: number;
    rasi: RasiRef;
  }>;
};

type BirthDetailsResponse = {
  nakshatra: { id: number; name: string; lord: { id: number; name: string }; pada: number };
  chandra_rasi: RasiRef;
  soorya_rasi: RasiRef;
  zodiac: { id: number; name: string };
  additional_info: {
    deity: string;
    ganam: string;
    symbol: string;
    animal_sign: string;
    nadi: string;
    color: string;
    best_direction: string;
    syllables: string;
    birth_stone: string;
    gender: string;
    planet: string;
    enemy_yoni: string;
  };
};

type DashaPeriodsResponse = {
  dasha_periods: Array<{
    id: number;
    name: string;
    start: string;
    end: string;
    antardasha?: Array<{ id: number; name: string; start: string; end: string }>;
  }>;
};

export async function fetchPlanetPositions(datetime: string, coordinates: string) {
  return callProkerala<PlanetPositionResponse>("/astrology/planet-position", {
    datetime,
    coordinates,
    ayanamsa: AYANAMSA,
    la: "en",
  });
}

export async function fetchBirthDetails(datetime: string, coordinates: string) {
  return callProkerala<BirthDetailsResponse>("/astrology/birth-details", {
    datetime,
    coordinates,
    ayanamsa: AYANAMSA,
    la: "en",
  });
}

export async function fetchDashaPeriods(datetime: string, coordinates: string) {
  return callProkerala<DashaPeriodsResponse>("/astrology/dasha-periods", {
    datetime,
    coordinates,
    ayanamsa: AYANAMSA,
    la: "en",
  });
}
