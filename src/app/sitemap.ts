import type { MetadataRoute } from "next";
import { PRODUCTS } from "@/data/products";
import { SITE_URL } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  const pages = ["", "/products", "/faq"].map((path) => ({ url: `${SITE_URL}${path}`, priority: path === "" ? 1 : 0.8 }));
  const products = PRODUCTS.map((p) => ({ url: `${SITE_URL}/products/${p.slug}`, priority: 0.6 }));
  return [...pages, ...products];
}
