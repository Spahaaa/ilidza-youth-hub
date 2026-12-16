import { conflict, notFound, validationError } from '../lib/errors.js';
import { containsPattern } from '../lib/search.js';
import { nowIso } from '../lib/time.js';

// --- Reading (public) ---

export function listMeasures(db, { area, status, q }) {
  const conditions = [];
  const params = {};

  if (area) {
    conditions.push('area = @area');
    params.area = area;
  }
  if (status) {
    conditions.push('status = @status');
    params.status = status;
  }
  if (q) {
    conditions.push("normalize_text(title || ' ' || description) LIKE @pattern ESCAPE '\\'");
    params.pattern = containsPattern(q);
  }

  const where = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
  return db.prepare(`SELECT * FROM strategy_measures ${where} ORDER BY code LIMIT 100`).all(params);
}

export function getMeasure(db, id) {
  const measure = db.prepare('SELECT * FROM strategy_measures WHERE id = ?').get(id);
  if (!measure) throw notFound();
  return measure;
}

// --- Managing (the routes let only admins through) ---

export function createMeasure(db, input) {
  const measure = { evidenceNote: null, verifiedAt: null, isSample: true, ...input };
  checkHonesty(measure);

  const { lastInsertRowid } = withUniqueCode(() =>
    db
      .prepare(
        `INSERT INTO strategy_measures
           (code, title, area, description, institution, status, source_url, evidence_note, verified_at,
            is_sample, created_at, updated_at)
         VALUES
           (@code, @title, @area, @description, @institution, @status, @sourceUrl, @evidenceNote, @verifiedAt,
            @isSample, @now, @now)`,
      )
      .run(toParams(measure)),
  );
  return getMeasure(db, lastInsertRowid);
}

// changes: any of the fields. The honesty rule is checked on the result, not only on the changes:
// otherwise { status: 'implemented' } alone would slip through.
export function updateMeasure(db, id, changes) {
  const current = getMeasure(db, id);
  if (Object.keys(changes).length === 0) return current;
  const measure = {
    ...current,
    sourceUrl: current.source_url,
    evidenceNote: current.evidence_note,
    verifiedAt: current.verified_at,
    isSample: current.is_sample === 1,
    ...changes,
  };
  checkHonesty(measure);

  withUniqueCode(() =>
    db
      .prepare(
        `UPDATE strategy_measures
         SET code = @code, title = @title, area = @area, description = @description,
             institution = @institution, status = @status, source_url = @sourceUrl,
             evidence_note = @evidenceNote, verified_at = @verifiedAt, is_sample = @isSample,
             updated_at = @now
         WHERE id = @id`,
      )
      .run(toParams(measure)),
  );
  return getMeasure(db, id);
}

export function deleteMeasure(db, id) {
  getMeasure(db, id); // 404 if it doesn't exist
  db.prepare('DELETE FROM strategy_measures WHERE id = ?').run(id);
}

// --- Helpers ---

const NEEDS_VERIFICATION = ['in_progress', 'implemented'];

// The honesty rule (A8.4): we may claim that something is happening or done only if somebody
// checked it. A source is always required, so here only the date can be missing.
function checkHonesty({ status, verifiedAt }) {
  if (NEEDS_VERIFICATION.includes(status) && !verifiedAt) {
    throw validationError({
      verifiedAt: { rule: 'requiredForStatus', params: { statuses: NEEDS_VERIFICATION } },
    });
  }
}

// SQLite has no true and false, and an empty note is the same as no note.
function toParams(measure) {
  return {
    ...measure,
    evidenceNote: measure.evidenceNote || null,
    isSample: measure.isSample ? 1 : 0,
    now: nowIso(),
  };
}

// The database makes sure that each code exists only once. We only translate its error.
function withUniqueCode(save) {
  try {
    return save();
  } catch (error) {
    if (error.code === 'SQLITE_CONSTRAINT_UNIQUE') throw conflict('CODE_TAKEN');
    throw error;
  }
}
