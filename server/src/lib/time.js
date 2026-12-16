// Current time as an ISO-8601 UTC string, e.g. "2026-12-15T21:30:00.000Z".
export function nowIso() {
  return new Date().toISOString();
}

// Today's date in Sarajevo, e.g. "2026-12-15". The Swedish format happens to be the one we need.
const sarajevoDate = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Sarajevo' });
export function todayInSarajevo() {
  return sarajevoDate.format(new Date());
}
