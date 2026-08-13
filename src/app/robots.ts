import type { MetadataRoute } from "next";
import { getPublicAppUrl } from "@/lib/env";

export default function robots(): MetadataRoute.Robots {
  const appUrl = getPublicAppUrl();
  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/login", "/signup"],
        disallow: [
          "/dashboard",
          "/clients",
          "/campaigns",
          "/reports",
          "/settings",
          "/onboarding",
          "/analytics",
          "/my-qr",
          "/favorites",
          "/recent",
          "/downloads",
          "/profile",
          "/api/",
          "/r/",
          "/share/",
          "/invite/",
        ],
      },
    ],
    sitemap: `${appUrl}/sitemap.xml`,
  };
}
