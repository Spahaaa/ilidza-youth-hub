import { normalizeText } from '../db/connection.js';

// Pattern for: normalize_text(column) LIKE ? ESCAPE '\'
// It finds the term anywhere in the text. % and _ in the term are ordinary characters.
export function containsPattern(term) {
  return `%${normalizeText(term).replace(/[\\%_]/g, '\\$&')}%`;
}
