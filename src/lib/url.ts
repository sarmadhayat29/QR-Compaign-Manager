const BLOCKED_PROTOCOLS = ["javascript:", "data:", "file:", "vbscript:"];
const PRIVATE_HOST_PATTERNS = [
  /^localhost$/i,
  /^127\./,
  /^10\./,
  /^192\.168\./,
  /^172\.(1[6-9]|2\d|3[0-1])\./,
  /^0\.0\.0\.0$/,
  /^\[::1\]$/,
  /^metadata\.google\.internal$/i,
];

export function validateDestinationUrl(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) {
    throw new Error("Destination URL is required.");
  }

  let url: URL;
  try {
    url = new URL(trimmed);
  } catch {
    throw new Error("Enter a valid URL including https://");
  }

  if (url.protocol !== "http:" && url.protocol !== "https:") {
    throw new Error("Only http and https destinations are allowed.");
  }

  const lower = trimmed.toLowerCase();
  for (const proto of BLOCKED_PROTOCOLS) {
    if (lower.startsWith(proto)) {
      throw new Error("This URL protocol is not allowed.");
    }
  }

  const host = url.hostname;
  for (const pattern of PRIVATE_HOST_PATTERNS) {
    if (pattern.test(host)) {
      throw new Error("Private or local network destinations are not allowed.");
    }
  }

  return url.toString();
}

export function appendUtmParams(
  destinationUrl: string,
  utm: {
    utm_source?: string | null;
    utm_medium?: string | null;
    utm_campaign?: string | null;
    utm_term?: string | null;
    utm_content?: string | null;
  },
): string {
  const url = new URL(destinationUrl);

  const pairs: Array<[string, string | null | undefined]> = [
    ["utm_source", utm.utm_source],
    ["utm_medium", utm.utm_medium],
    ["utm_campaign", utm.utm_campaign],
    ["utm_term", utm.utm_term],
    ["utm_content", utm.utm_content],
  ];

  for (const [key, value] of pairs) {
    if (value && value.trim()) {
      url.searchParams.set(key, value.trim());
    }
  }

  return url.toString();
}
