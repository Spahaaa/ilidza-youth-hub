// The only place where database rows (snake_case) become API JSON (camelCase).

// Public name: first name + last initial, e.g. "Amina Hadžić" -> "Amina H."
export function displayName(name) {
  const words = name.trim().split(/\s+/);
  if (words.length === 1) return words[0];
  const lastInitial = [...words.at(-1)][0];
  return `${words[0]} ${lastInitial}.`;
}

// What other people may see about a user.
export function toUserSummary(user) {
  return { id: user.id, displayName: displayName(user.name) };
}

// Full account details: only for the user themselves and for the admin user list.
export function toCurrentUser(user) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    createdAt: user.created_at,
  };
}
