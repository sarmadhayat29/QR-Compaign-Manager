export const APP_NAME = process.env.NEXT_PUBLIC_APP_NAME ?? "Pulse";
export const APP_TAGLINE =
  "The QR Campaign Manager built for marketing agencies";

export const PLAN_LIMITS = {
  free: {
    clients: 1,
    campaigns: 5,
    members: 1,
    aiSummariesPerMonth: 3,
    analyticsRetentionDays: 30,
  },
  pro: {
    clients: 10,
    campaigns: 100,
    members: 5,
    aiSummariesPerMonth: Infinity,
    analyticsRetentionDays: 365,
  },
  business: {
    clients: 25,
    campaigns: 300,
    members: 10,
    aiSummariesPerMonth: Infinity,
    analyticsRetentionDays: 365,
  },
  agency: {
    clients: 100,
    campaigns: 2000,
    members: 25,
    aiSummariesPerMonth: Infinity,
    analyticsRetentionDays: 730,
  },
  founding: {
    clients: 25,
    campaigns: 300,
    members: 10,
    aiSummariesPerMonth: Infinity,
    analyticsRetentionDays: 365,
  },
} as const;

export const MEMBER_ROLE_LABELS: Record<string, string> = {
  admin: "Admin",
  account_manager: "Account Manager",
  designer: "Designer",
};

export const CAMPAIGN_STATUS_LABELS: Record<string, string> = {
  draft: "Draft",
  live: "Live",
  paused: "Paused",
  expired: "Expired",
};
