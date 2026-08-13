import { createHash } from "crypto";

export function getClientIp(request: Request): string | null {
  return (
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip") ||
    null
  );
}

/** Free geo from platform headers (Vercel / Cloudflare). No paid geo API. */
export function getGeoFromHeaders(request: Request): {
  country: string | null;
  region: string | null;
  city: string | null;
} {
  const country =
    request.headers.get("x-vercel-ip-country") ||
    request.headers.get("cf-ipcountry") ||
    request.headers.get("x-country-code") ||
    null;

  const region =
    request.headers.get("x-vercel-ip-country-region") ||
    request.headers.get("x-vercel-ip-region") ||
    null;

  const city =
    request.headers.get("x-vercel-ip-city") ||
    request.headers.get("cf-ipcity") ||
    null;

  const normalizedCountry =
    country && country !== "XX" && country !== "T1" ? country : null;

  return {
    country: normalizedCountry,
    region: region && region !== "XX" ? decodeURIComponent(region) : null,
    city: city ? decodeURIComponent(city) : null,
  };
}

export function detectDevice(ua: string): {
  device_type: string;
  os: string;
  browser: string;
} {
  const lower = ua.toLowerCase();
  let device_type = "desktop";
  if (/ipad|tablet/.test(lower)) device_type = "tablet";
  else if (/mobile|android|iphone/.test(lower)) device_type = "mobile";

  let os = "unknown";
  if (/windows/.test(lower)) os = "Windows";
  else if (/iphone|ipad|ios/.test(lower)) os = "iOS";
  else if (/android/.test(lower)) os = "Android";
  else if (/mac os|macintosh/.test(lower)) os = "macOS";
  else if (/linux/.test(lower)) os = "Linux";

  let browser = "unknown";
  if (/edg\//.test(lower)) browser = "Edge";
  else if (/chrome\//.test(lower) && !/edg\//.test(lower)) browser = "Chrome";
  else if (/safari\//.test(lower) && !/chrome\//.test(lower)) browser = "Safari";
  else if (/firefox\//.test(lower)) browser = "Firefox";

  return { device_type, os, browser };
}

/**
 * Approximate unique-scanner key for product analytics — not identity.
 *
 * Same QR/campaign + IP + user-agent → same hash. Limitations:
 * - Shared NAT / VPN / office networks collapse many people into one "unique"
 * - The same person on a new device or browser counts as a new unique
 * - Raw IP is hashed with the QR id and never stored
 */
export function visitorHash(
  ip: string | null,
  ua: string | null,
  scopeId: string,
): string {
  return createHash("sha256")
    .update(`${scopeId}|${ip ?? ""}|${ua ?? ""}`)
    .digest("hex")
    .slice(0, 32);
}

/** Link-preview crawlers that would inflate scan counts without a real open. */
export function isAutomatedScanner(ua: string | null): boolean {
  if (!ua) return false;
  return /googlebot|bingbot|bingpreview|yandexbot|baiduspider|applebot|petalbot|semrushbot|ahrefsbot|facebookexternalhit|facebot|twitterbot|slackbot|telegrambot|discordbot|linkedinbot|skypeuripreview|embedly|iframely|pinterest|whatsapp|headlesschrome|lighthouse|phantomjs/i.test(
    ua,
  );
}
