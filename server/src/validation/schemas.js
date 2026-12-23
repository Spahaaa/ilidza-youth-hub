import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { nowIso, todayInSarajevo } from '../lib/time.js';

// Adds a length check that reports both limits.
function withLength(schema, min, max) {
  return schema.refine((text) => text.length >= min && text.length <= max, {
    params: { rule: 'length', params: { min, max } },
  });
}

// Some characters can't be seen, and trim() leaves them. A text with nothing else is empty.
const hasVisibleCharacter = (value) => /[^\s\u00ad\u200b-\u200d\u2060\ufeff]/.test(value);
const trimmedText = z
  .string()
  .trim()
  .transform((value) => (hasVisibleCharacter(value) ? value : ''));

const text = (min, max) => withLength(trimmedText, min, max);
const lowercaseText = z.string().trim().toLowerCase();

export const registerSchema = z.object({
  // Names are public, so nobody should publish their email address by accident.
  name: text(2, 80).refine((name) => !name.includes('@'), { params: { rule: 'invalid' } }),
  email: withLength(lowercaseText.pipe(z.email()), 1, 120),
  // Spaces are valid, and bcrypt measures its upper limit in UTF-8 bytes.
  password: z.string().refine((password) => password.length >= 8 && !bcrypt.truncates(password), {
    params: { rule: 'passwordLength', params: { min: 8, maxBytes: 72 } },
  }),
});

// Only checks that both are present. Anything else wrong is simply a failed login.
export const loginSchema = z.object({
  email: lowercaseText,
  password: z.string(),
});

// --- Help requests ---

const category = z.enum(['cv_career', 'tutoring', 'interview', 'digital_skills', 'other']);
const searchTerm = text(0, 100).optional();

export const helpRequestSchema = z.object({
  title: text(5, 120),
  category,
  description: text(20, 2000),
  // No default here, or every edit without it would show the name again.
  isAnonymous: z.boolean().optional(),
});

export const helpRequestUpdateSchema = helpRequestSchema.partial();

export const helpRequestQuerySchema = z.object({
  scope: z.enum(['board', 'mine', 'volunteering', 'all']).default('board'),
  status: z.enum(['pending', 'open', 'matched', 'completed', 'rejected', 'cancelled']).optional(),
  category: category.optional(),
  q: searchTerm,
});

export const offerSchema = z.object({ message: text(0, 500).default('') });

// Hours of help in steps of half an hour
export const completeSchema = z.object({
  hours: z
    .number()
    .refine((hours) => hours >= 0.5 && hours <= 100, {
      params: { rule: 'range', params: { min: 0.5, max: 100 } },
    })
    .refine((hours) => Number.isInteger(hours * 2), {
      params: { rule: 'step', params: { step: 0.5 } },
    }),
  thankYou: text(0, 300).optional(),
});

// The admin's explanation when rejecting or closing something
export const noteSchema = z.object({ note: text(3, 500) });

// --- Chat ---

export const messageSchema = z.object({ body: text(1, 2000) });

// ?after=12 means: only messages with a higher id than 12
export const messageQuerySchema = z.object({
  after: z
    .string()
    .regex(/^\d{1,15}$/)
    .transform(Number)
    .optional(),
});

// --- Initiatives ---

// Saved as UTC in one format, because the database compares dates as text.
const futureDate = z
  .string()
  .trim()
  .pipe(z.iso.datetime({ offset: true }))
  .transform((date) => new Date(date).toISOString())
  .refine((date) => date > nowIso(), { params: { rule: 'future' } });

export const initiativeSchema = z.object({
  title: text(5, 120),
  description: text(20, 2000),
  location: text(2, 120),
  eventDate: futureDate,
  // null or missing: no limit. No default here, or every edit without it would remove the limit.
  capacity: z
    .int()
    .refine((capacity) => capacity >= 1 && capacity <= 500, {
      params: { rule: 'range', params: { min: 1, max: 500 } },
    })
    .nullable()
    .optional(),
});

export const initiativeUpdateSchema = initiativeSchema.partial();
// The idea behind an action can only be given when it is proposed.
export const initiativeCreateSchema = initiativeSchema.extend({ ideaId: z.int().positive().optional() });

export const initiativeQuerySchema = z.object({
  scope: z.enum(['public', 'mine', 'all']).default('public'),
  status: z.enum(['pending', 'approved', 'rejected', 'completed', 'cancelled']).optional(),
  q: searchTerm,
});

export const attendanceSchema = z.object({
  attendance: z
    .array(z.object({ userId: z.int().positive(), attended: z.boolean() }))
    .refine((entries) => new Set(entries.map(({ userId }) => userId)).size === entries.length, {
      params: { rule: 'invalid' },
    }),
});

// --- Skill offers, ideas, reports ---

export const skillSchema = z.object({
  title: text(5, 120),
  category,
  description: text(20, 1000),
  availability: text(2, 120),
});

export const skillQuerySchema = z.object({
  scope: z.enum(['public', 'mine', 'pending']).default('public'),
});

export const ideaSchema = z.object({ title: text(5, 120), description: text(20, 1000) });

export const ideaQuerySchema = skillQuerySchema;

export const reportSchema = z.object({
  kind: z.enum(['request', 'chat', 'initiative', 'skill', 'idea']),
  targetId: z.int().positive(),
  reason: text(5, 500),
});

// --- Strategy measures ---

const area = z.enum(['education', 'employment', 'health', 'culture_sport', 'participation', 'social']);
const strategyStatus = z.enum(['not_verified', 'planned', 'in_progress', 'implemented']);

// Only http and https. A link such as javascript:... would run code when somebody clicks it.
const isWebLink = (link) => /^https?:\/\//i.test(link) && URL.canParse(link);

// The optional fields have no default here, or every edit without them would reset them.
// The honesty rule needs the whole measure, so it is in services/strategy.js.
export const strategyMeasureSchema = z.object({
  code: text(1, 20).refine((code) => /^[A-Z0-9.-]+$/.test(code), { params: { rule: 'invalid' } }),
  title: text(5, 200),
  area,
  description: text(10, 3000),
  institution: text(2, 300),
  status: strategyStatus,
  sourceUrl: text(1, 500).refine(isWebLink, { params: { rule: 'url' } }),
  evidenceNote: text(0, 1000).nullable().optional(),
  verifiedAt: z.iso
    .date()
    .refine((date) => date <= todayInSarajevo(), { params: { rule: 'notFuture' } })
    .nullable()
    .optional(),
  isSample: z.boolean().optional(),
});

export const strategyMeasureUpdateSchema = strategyMeasureSchema.partial();

export const strategyQuerySchema = z.object({
  area: area.optional(),
  status: strategyStatus.optional(),
  q: searchTerm,
});

// --- Opportunities ---

export const opportunitySchema = z.object({
  title: text(5, 160),
  kind: z.enum(['scholarship', 'internship', 'training', 'competition', 'other']),
  organizer: text(2, 160),
  description: text(10, 1000),
  deadline: z.iso.date().nullable(),
  sourceUrl: text(1, 500).refine(isWebLink, { params: { rule: 'url' } }),
  isSample: z.boolean(),
});
