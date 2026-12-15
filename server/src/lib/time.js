// Current time as an ISO-8601 UTC string, e.g. "2026-12-15T21:30:00.000Z".
export function nowIso() {
  return new Date().toISOString();
}
