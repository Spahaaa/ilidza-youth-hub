import { notFound } from '../lib/errors.js';
import { nowIso, todayInSarajevo } from '../lib/time.js';

// The nearest deadline first, then those without one. The public list leaves out what is over.
export function listOpportunities(db, { includeExpired = false } = {}) {
  return db
    .prepare(
      `SELECT * FROM opportunities
       WHERE @includeExpired = 1 OR deadline IS NULL OR deadline >= @today
       ORDER BY deadline IS NULL, deadline, id LIMIT 100`,
    )
    .all({ includeExpired: includeExpired ? 1 : 0, today: todayInSarajevo() });
}

export function getOpportunity(db, id) {
  const opportunity = db.prepare('SELECT * FROM opportunities WHERE id = ?').get(id);
  if (!opportunity) throw notFound();
  return opportunity;
}

export function createOpportunity(db, input) {
  const { lastInsertRowid } = db
    .prepare(
      `INSERT INTO opportunities
         (title, kind, organizer, description, deadline, source_url, is_sample, created_at, updated_at)
       VALUES (@title, @kind, @organizer, @description, @deadline, @sourceUrl, @isSample, @now, @now)`,
    )
    .run(toParams(input));
  return getOpportunity(db, lastInsertRowid);
}

export function updateOpportunity(db, id, input) {
  getOpportunity(db, id); // 404 if it doesn't exist
  db.prepare(
    `UPDATE opportunities
     SET title = @title, kind = @kind, organizer = @organizer, description = @description,
         deadline = @deadline, source_url = @sourceUrl, is_sample = @isSample, updated_at = @now
     WHERE id = @id`,
  ).run({ ...toParams(input), id });
  return getOpportunity(db, id);
}

export function deleteOpportunity(db, id) {
  getOpportunity(db, id);
  db.prepare('DELETE FROM opportunities WHERE id = ?').run(id);
}

const toParams = (input) => ({ ...input, isSample: input.isSample ? 1 : 0, now: nowIso() });
