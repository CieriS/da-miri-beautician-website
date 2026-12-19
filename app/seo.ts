/**
 * Pure builders for the metadata routes (`robots.txt`, `sitemap.xml`).
 * Kept apart from the route files so they can be unit-tested with any base URL.
 */
import type { MetadataRoute } from "next";

/** Joins a base URL and a path without doubling or dropping the slash. */
export function absoluteUrl(baseUrl: string, path = "/"): string {
  return new URL(path, baseUrl.endsWith("/") ? baseUrl : `${baseUrl}/`).toString();
}

export function buildRobots(baseUrl: string): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/" },
    sitemap: absoluteUrl(baseUrl, "/sitemap.xml"),
    host: new URL(baseUrl).origin,
  };
}

/** One-page site: the home is the only indexable URL. */
export function buildSitemap(baseUrl: string, lastModified: Date): MetadataRoute.Sitemap {
  return [
    { url: absoluteUrl(baseUrl, "/"), lastModified, changeFrequency: "monthly", priority: 1 },
  ];
}
