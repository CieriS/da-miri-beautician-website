import type { MetadataRoute } from "next";
import { site } from "@/lib/content";
import { buildSitemap } from "./seo";

export default function sitemap(): MetadataRoute.Sitemap {
  // Built once at build time: the date of the last deploy.
  return buildSitemap(site.url, new Date());
}
