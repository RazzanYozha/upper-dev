import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/env";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: ["/account", "/admin", "/api/", "/login", "/register", "/forgot-password", "/reset-password", "/booking/success"] }],
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
