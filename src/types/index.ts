export type MemberRole = "admin" | "account_manager" | "designer";
export type CampaignStatus = "draft" | "live" | "paused" | "expired";
export type CampaignType = "dynamic" | "static";
export type HealthStatus = "healthy" | "warning" | "critical" | "unknown";
export type PlanTier = "free" | "pro" | "business" | "agency" | "founding";

export interface Agency {
  id: string;
  name: string;
  slug: string;
  plan: PlanTier;
  onboarding_completed: boolean;
  created_at: string;
  updated_at: string;
}

export interface AgencyMember {
  id: string;
  agency_id: string;
  user_id: string;
  role: MemberRole;
  display_name: string | null;
  created_at: string;
}

export interface Client {
  id: string;
  agency_id: string;
  name: string;
  slug: string;
  website: string | null;
  notes: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface Campaign {
  id: string;
  agency_id: string;
  client_id: string;
  folder_id: string | null;
  name: string;
  short_code: string;
  type: CampaignType;
  status: CampaignStatus;
  destination_url: string | null;
  utm_source: string | null;
  utm_medium: string | null;
  utm_campaign: string | null;
  utm_term: string | null;
  utm_content: string | null;
  static_content: string | null;
  fg_color: string;
  bg_color: string;
  health_status: HealthStatus;
  health_checked_at: string | null;
  health_message: string | null;
  total_scans: number;
  unique_scanners: number;
  last_scanned_at: string | null;
  launched_at: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface Scan {
  id: string;
  campaign_id: string;
  agency_id: string;
  scanned_at: string;
  visitor_hash: string | null;
  country: string | null;
  city: string | null;
  device_type: string | null;
  os: string | null;
  browser: string | null;
  user_agent: string | null;
  referrer: string | null;
  success: boolean;
  error_message: string | null;
}

export interface Report {
  id: string;
  agency_id: string;
  client_id: string | null;
  title: string;
  period_start: string;
  period_end: string;
  summary_markdown: string | null;
  recommendations_json: InsightRecommendation[];
  metrics_json: Record<string, unknown>;
  created_by: string | null;
  created_at: string;
}

export interface InsightRecommendation {
  id: string;
  severity: "info" | "warning" | "critical";
  title: string;
  detail: string;
  campaign_id?: string;
  action_label?: string;
}

export interface DashboardStats {
  totalClients: number;
  totalCampaigns: number;
  liveCampaigns: number;
  needsAttention: number;
  scansThisWeek: number;
  scansLastWeek: number;
  uniqueScannersThisWeek: number;
}
