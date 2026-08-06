/**
 * MVP feature flags.
 *
 * The Campaign Manager (clients, dynamic campaigns, scan analytics, reports,
 * teams) remains in the codebase for a future phase, but is hidden from the
 * default MVP navigation. Enable it by setting `NEXT_PUBLIC_ENABLE_CAMPAIGNS=true`.
 *
 * `NEXT_PUBLIC_*` values are inlined at build time, so this works in both server
 * and client components.
 */
export const CAMPAIGN_MANAGER_ENABLED =
  process.env.NEXT_PUBLIC_ENABLE_CAMPAIGNS === "true";
