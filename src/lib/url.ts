const BLOCKED_PROTOCOLS = ["javascript:", "data:", "file:", "vbscript:"];

/** Parse dotted or integer IPv4 hostnames into octets. */
function parseIPv4Parts(hostname: string): [number, number, number, number] | null {
  const host = hostname.replace(/^\[|\]$/g, "").toLowerCase();

  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(host)) {
    const parts = host.split(".").map((p) => Number(p));
    if (parts.length !== 4 || parts.some((p) => !Number.isInteger(p) || p < 0 || p > 255)) {
      return null;
    }
    return parts as [number, number, number, number];
  }

  // Decimal / hex integer forms (e.g. 2130706433, 0x7f000001 → 127.0.0.1)
  if (/^\d+$/.test(host) || /^0x[0-9a-f]+$/i.test(host)) {
    const n = Number(host);
    if (!Number.isFinite(n) || n < 0 || n > 0xffffffff) return null;
    const int = n >>> 0;
    return [
      (int >>> 24) & 255,
      (int >>> 16) & 255,
      (int >>> 8) & 255,
      int & 255,
    ];
  }

  return null;
}

function isBlockedIPv4(parts: [number, number, number, number]): boolean {
  const [a, b] = parts;
  if (a === 0 || a === 127) return true;
  if (a === 10) return true;
  if (a === 172 && b >= 16 && b <= 31) return true;
  if (a === 192 && b === 168) return true;
  if (a === 169 && b === 254) return true;
  if (a === 100 && b >= 64 && b <= 127) return true; // CGNAT 100.64/10
  return false;
}

/**
 * Hosts that must never be fetched or stored as campaign destinations.
 * Covers loopback, RFC1918, link-local (incl. cloud metadata), and common
 * IPv6 private/link-local forms. Also blocks decimal/hex IPv4 encodings.
 */
export function isBlockedHost(hostname: string): boolean {
  let host = hostname.replace(/^\[|\]$/g, "").toLowerCase();

  // IPv4-mapped IPv6 (::ffff:127.0.0.1) → check the embedded IPv4
  const v4Mapped = host.match(/^::ffff:(\d{1,3}(?:\.\d{1,3}){3})$/i);
  if (v4Mapped) {
    host = v4Mapped[1];
  }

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

  const ipv4 = parseIPv4Parts(host);
  if (ipv4 && isBlockedIPv4(ipv4)) {
    return true;
  }

  // IPv4 loopback / private / link-local string forms (incl. 169.254.169.254)
  if (
    /^127\./.test(host) ||
    /^10\./.test(host) ||
    /^192\.168\./.test(host) ||
    /^172\.(1[6-9]|2\d|3[0-1])\./.test(host) ||
    /^169\.254\./.test(host) ||
    /^100\.(6[4-9]|[7-9]\d|1[01]\d|12[0-7])\./.test(host)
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
