const FALLBACK_ORIGIN = "https://safe-redirect.invalid";

/**
 * Allow only same-origin relative paths for post-auth redirects.
 * Blocks open redirects like `//evil.com`, `/\evil`, and absolute URLs.
 */
export function sanitizeNextPath(
  next: string | null | undefined,
  fallback = "/dashboard",
): string {
  if (typeof next !== "string") return fallback;

  const trimmed = next.trim();
  if (!trimmed.startsWith("/") || trimmed.startsWith("//")) {
    return fallback;
  }

  if (trimmed.includes("\\") || /[\0\r\n]/.test(trimmed)) {
    return fallback;
  }

  let decoded: string;
  try {
    decoded = decodeURIComponent(trimmed);
  } catch {
    return fallback;
  }

  if (
    !decoded.startsWith("/") ||
    decoded.startsWith("//") ||
    decoded.includes("\\") ||
    /[\0\r\n]/.test(decoded)
  ) {
    return fallback;
  }

  try {
    const resolved = new URL(trimmed, FALLBACK_ORIGIN);
    if (resolved.origin !== FALLBACK_ORIGIN) {
      return fallback;
    }
    return `${resolved.pathname}${resolved.search}${resolved.hash}`;
  } catch {
    return fallback;
  }
}
