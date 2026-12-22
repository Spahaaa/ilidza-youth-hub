// Remembers small things in this browser. Storage can be blocked, for example in private mode.
// Then nothing is remembered, but the site still works.
export function readStorage(key: string): string | null {
  try {
    return localStorage.getItem(key)
  } catch {
    return null
  }
}

export function writeStorage(key: string, value: string) {
  try {
    localStorage.setItem(key, value)
  } catch {
    // Not saved.
  }
}
