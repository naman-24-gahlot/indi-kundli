import { Redis } from "@upstash/redis";

export const redis = Redis.fromEnv();

export type ChartPlanet = {
  name: string;
  sign: string;
  signLord: string;
  degree: number;
  isRetrograde: boolean;
  position: number;
};

export type Chart = {
  ascendant: { sign: string; degree: number } | null;
  moonSign: string;
  sunSign: string;
  nakshatra: { name: string; pada: number; lord: string };
  planets: ChartPlanet[];
  currentMahadasha: { planet: string; start: string; end: string } | null;
  mahadashaSequence: Array<{ planet: string; start: string; end: string }>;
  computedAt: string;
};

export type Profile = {
  pin_hash: string;
  dob: string;
  time: string;
  birthplace: string;
  gender: string;
  chart: Chart | null;
  created_at: string;
};

export function profileKey(username: string) {
  return `profile:${username}`;
}
