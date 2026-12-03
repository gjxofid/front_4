import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";

export default function robots(): MetadataRoute.Robots {
  return {
    // personal, per-browser pages have nothing to index
    rules: { userAgent: "*", allow: "/", disallow: ["/cart", "/checkout", "/orders/", "/account", "/login"] },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
