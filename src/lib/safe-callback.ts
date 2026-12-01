const FALLBACK = "/dashboard";

/**
 * Only allow same-origin, absolute-path redirects. Rejects absolute URLs,
 * protocol-relative `//host`, backslashes (browsers treat `\` as `/`) and
 * control characters. Used for `callbackUrl` after sign-in.
 */
export function safeCallbackUrl(
  raw: unknown,
  fallback: string = FALLBACK,
): string {
  if (typeof raw !== "string") return fallback;
  const value = raw.trim();
  if (!value.startsWith("/") || value.startsWith("//")) return fallback;
  if (value.includes("\\") || /[\u0000-\u001f]/.test(value)) return fallback;
  try {
    const parsed = new URL(value, "http://localhost");
    if (parsed.origin !== "http://localhost") return fallback;
    return `${parsed.pathname}${parsed.search}${parsed.hash}`;
  } catch {
    return fallback;
  }
}
