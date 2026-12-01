import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/env";

/** Public, indexable pages only. Account, admin and auth pages are excluded. */
export default function sitemap(): MetadataRoute.Sitemap {
  const routes: Array<{ path: string; priority: number }> = [
    { path: "", priority: 1 },
    { path: "/services", priority: 0.9 },
    { path: "/booking", priority: 0.8 },
    { path: "/membership", priority: 0.7 },
    { path: "/ai-studio", priority: 0.6 },
    { path: "/our-story", priority: 0.6 },
  ];
  return routes.map((r) => ({ url: `${SITE_URL}${r.path}`, changeFrequency: "weekly", priority: r.priority }));
}
