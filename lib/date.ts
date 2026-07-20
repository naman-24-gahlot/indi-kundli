// IST calendar helpers. Quote keys are bucketed by the Indian calendar day
// (matching the worker), regardless of where the server or user is.

export function istDate(): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

export function istDayOfMonth(): number {
  return Number(
    new Intl.DateTimeFormat("en-US", { timeZone: "Asia/Kolkata", day: "numeric" }).format(
      new Date(),
    ),
  );
}
