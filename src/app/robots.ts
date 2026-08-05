import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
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
    sitemap: `${appUrl.replace(/\/$/, "")}/sitemap.xml`,
  };
}
