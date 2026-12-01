import { compare, hash } from "bcryptjs";

/** bcrypt cost. Keep at 12: high enough to be slow, bounded to limit CPU DoS. */
export const BCRYPT_COST = 12;

/**
 * A fixed cost-12 hash of a throwaway string. Used so an unknown-email login
 * still performs a bcrypt comparison, keeping timing close to a wrong password.
 * This is not a real account password.
 */
// Not a credential: a fixed cost-12 hash of a throwaway string.
const DUMMY_HASH =
  "$2b$12$zl6w9yRYFfl2QpSTnajcb.yDaJSnwaq4NbLf0NrDb9oSxqGGSYxny"; // nosemgrep: generic.secrets.security.detected-bcrypt-hash.detected-bcrypt-hash

export function hashPassword(password: string): Promise<string> {
  return hash(password, BCRYPT_COST);
}

export function verifyPassword(
  password: string,
  passwordHash: string,
): Promise<boolean> {
  return compare(password, passwordHash);
}

/**
 * Compare against the dummy hash. Always resolves false; callers ignore the
 * result and only need the CPU cost. Keep this in sync with BCRYPT_COST.
 */
export async function compareDummyPassword(password: string): Promise<void> {
  await compare(password, DUMMY_HASH);
}
