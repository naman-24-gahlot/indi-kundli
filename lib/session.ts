const SESSION_KEY = "indi-kundli-session";

export type Session = { username: string };

export function getSession(): Session | null {
  if (typeof window === "undefined") return null;
  const raw = window.localStorage.getItem(SESSION_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as Session;
  } catch {
    return null;
  }
}

export function setSession(username: string) {
  window.localStorage.setItem(SESSION_KEY, JSON.stringify({ username }));
}

export function clearSession() {
  window.localStorage.removeItem(SESSION_KEY);
}
