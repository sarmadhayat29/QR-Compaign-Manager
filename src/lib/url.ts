const BLOCKED_PROTOCOLS = ["javascript:", "data:", "file:", "vbscript:"];

/**
 * Hosts that must never be fetched or stored as campaign destinations.
 * Covers loopback, RFC1918, link-local (incl. cloud metadata), and common
 * IPv6 private/link-local forms.
 */
export function isBlockedHost(hostname: string): boolean {
  const host = hostname.replace(/^\[|\]$/g, "").toLowerCase();

  if (
    host === "localhost" ||
    host === "0.0.0.0" ||
    host === "::" ||
    host === "::1" ||
    host === "0:0:0:0:0:0:0:1" ||
    host === "metadata.google.internal" ||
    host.endsWith(".metadata.google.internal")
  ) {
    return true;
  }

  // IPv4 loopback / private / link-local (169.254.0.0/16 includes 169.254.169.254)
  if (
    /^127\./.test(host) ||
    /^10\./.test(host) ||
    /^192\.168\./.test(host) ||
    /^172\.(1[6-9]|2\d|3[0-1])\./.test(host) ||
    /^169\.254\./.test(host) ||
    /^100\.(6[4-9]|[7-9]\d|1[01]\d|12[0-7])\./.test(host) // CGNAT 100.64/10
  ) {
    return true;
  }

  // IPv6 unique-local (fc00::/7) and link-local (fe80::/10)
  if (
    /^f[cd][0-9a-f]{0,2}:/i.test(host) ||
    /^fe[89ab][0-9a-f]:/i.test(host)
  ) {
    return true;
  }

  return false;
}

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

  if (isBlockedHost(url.hostname)) {
    throw new Error("Private or local network destinations are not allowed.");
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
