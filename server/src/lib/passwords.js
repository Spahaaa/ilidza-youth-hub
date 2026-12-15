import bcrypt from 'bcryptjs';

// Cost factor comes from BCRYPT_ROUNDS (tests use a low value to stay fast).
export function hashPassword(password) {
  const rounds = Number(process.env.BCRYPT_ROUNDS) || 10;
  return bcrypt.hashSync(password, rounds);
}

export function verifyPassword(password, passwordHash) {
  return bcrypt.compareSync(password, passwordHash);
}
