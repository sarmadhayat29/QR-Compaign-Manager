import type { Campaign, HealthStatus } from "@/types";

export interface HealthCheckResult {
  status: HealthStatus;
  httpStatus: number | null;
  message: string;
}

const MAX_REDIRECTS = 5;
const TIMEOUT_MS = 10_000;

function isPrivateHost(hostname: string): boolean {
  return (
    /^localhost$/i.test(hostname) ||
    /^127\./.test(hostname) ||
    /^10\./.test(hostname) ||
    /^192\.168\./.test(hostname) ||
    /^172\.(1[6-9]|2\d|3[0-1])\./.test(hostname) ||
    hostname === "[::1]"
  );
}

export async function checkDestinationUrl(
  destinationUrl: string,
): Promise<HealthCheckResult> {
  let url: URL;
  try {
    url = new URL(destinationUrl);
  } catch {
    return {
      status: "critical",
      httpStatus: null,
      message: "Destination URL is invalid",
    };
  }

  if (url.protocol !== "http:" && url.protocol !== "https:") {
    return {
      status: "critical",
      httpStatus: null,
      message: "Destination must use http or https",
    };
  }

  if (isPrivateHost(url.hostname)) {
    return {
      status: "critical",
      httpStatus: null,
      message: "Destination points to a private/local host",
    };
  }

  let current = url.toString();
  let redirects = 0;
  let lastStatus: number | null = null;

  while (redirects <= MAX_REDIRECTS) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);

    try {
      const response = await fetch(current, {
        method: "GET",
        redirect: "manual",
        signal: controller.signal,
        headers: {
          "User-Agent": "PulseCampaignHealth/1.0",
          Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
        },
      });
      clearTimeout(timer);
      lastStatus = response.status;

      if (response.status >= 300 && response.status < 400) {
        const location = response.headers.get("location");
        if (!location) {
          return {
            status: "warning",
            httpStatus: response.status,
            message: `Redirect (${response.status}) without Location header`,
          };
        }
        redirects += 1;
        if (redirects > MAX_REDIRECTS) {
          return {
            status: "critical",
            httpStatus: response.status,
            message: "Redirect loop detected (too many redirects)",
          };
        }
        current = new URL(location, current).toString();
        continue;
      }

      if (response.status >= 500) {
        return {
          status: "critical",
          httpStatus: response.status,
          message: `Destination returned ${response.status}`,
        };
      }

      if (response.status === 404 || response.status === 410) {
        return {
          status: "critical",
          httpStatus: response.status,
          message: `Destination returned ${response.status}`,
        };
      }

      if (response.status >= 400) {
        return {
          status: "warning",
          httpStatus: response.status,
          message: `Destination returned ${response.status}`,
        };
      }

      if (url.protocol === "https:") {
        // Reaching here over https means TLS handshake succeeded for this hop.
      }

      return {
        status: "healthy",
        httpStatus: response.status,
        message: `Destination OK (${response.status})`,
      };
    } catch (e) {
      clearTimeout(timer);
      const msg = e instanceof Error ? e.message : "Request failed";
      if (msg.toLowerCase().includes("abort")) {
        return {
          status: "critical",
          httpStatus: lastStatus,
          message: "Destination timed out",
        };
      }
      if (
        /certificate|ssl|tls|cert/i.test(msg) ||
        /unable to verify/i.test(msg)
      ) {
        return {
          status: "critical",
          httpStatus: null,
          message: "SSL/TLS certificate problem",
        };
      }
      return {
        status: "critical",
        httpStatus: null,
        message: `Could not reach destination: ${msg}`,
      };
    }
  }

  return {
    status: "critical",
    httpStatus: lastStatus,
    message: "Redirect loop detected",
  };
}

export function evaluateCampaignRules(campaign: Campaign, opts: {
  scansThisWeek: number;
  scansLastWeek: number;
}): HealthCheckResult | null {
  if (campaign.status === "expired") {
    return {
      status: "warning",
      httpStatus: null,
      message: "Campaign is marked expired",
    };
  }

  if (campaign.status === "live" && campaign.launched_at) {
    const launchedAgoMs = Date.now() - new Date(campaign.launched_at).getTime();
    const hours = launchedAgoMs / (1000 * 60 * 60);
    if (campaign.total_scans === 0 && hours >= 24) {
      return {
        status: "warning",
        httpStatus: null,
        message: "Zero scans more than 24h after launch",
      };
    }
  }

  if (
    opts.scansLastWeek >= 10 &&
    opts.scansThisWeek < opts.scansLastWeek * 0.6
  ) {
    const drop = Math.round(
      ((opts.scansLastWeek - opts.scansThisWeek) / opts.scansLastWeek) * 100,
    );
    return {
      status: "warning",
      httpStatus: null,
      message: `Scan volume down ${drop}% week over week`,
    };
  }

  if (campaign.status === "live" && campaign.last_scanned_at) {
    const days =
      (Date.now() - new Date(campaign.last_scanned_at).getTime()) /
      (1000 * 60 * 60 * 24);
    if (days >= 14 && campaign.total_scans > 0) {
      return {
        status: "warning",
        httpStatus: null,
        message: `Inactive for ${Math.floor(days)} days`,
      };
    }
  }

  return null;
}

/** Merge destination check with campaign activity rules. Worst status wins. */
export function mergeHealth(
  destination: HealthCheckResult,
  rules: HealthCheckResult | null,
): HealthCheckResult {
  if (!rules) return destination;
  const rank: Record<HealthStatus, number> = {
    unknown: 0,
    healthy: 1,
    warning: 2,
    critical: 3,
  };
  if (rank[rules.status] > rank[destination.status]) {
    return rules;
  }
  if (destination.status === "healthy" && rules.status === "warning") {
    return rules;
  }
  return destination;
}
