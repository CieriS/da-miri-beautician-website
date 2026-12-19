import { describe, expect, test } from "bun:test";
import { absoluteUrl, buildRobots, buildSitemap } from "./seo";

describe("absoluteUrl", () => {
  test("joins with or without trailing slash", () => {
    expect(absoluteUrl("https://example.test", "/sitemap.xml")).toBe("https://example.test/sitemap.xml");
    expect(absoluteUrl("https://example.test/", "/sitemap.xml")).toBe("https://example.test/sitemap.xml");
  });
  test("defaults to the root", () => {
    expect(absoluteUrl("https://example.test")).toBe("https://example.test/");
  });
  test("rejects an invalid base", () => {
    expect(() => absoluteUrl("not a url")).toThrow();
  });
});

describe("buildRobots", () => {
  test("allows everything and points to the sitemap", () => {
    expect(buildRobots("https://example.test/")).toEqual({
      rules: { userAgent: "*", allow: "/" },
      sitemap: "https://example.test/sitemap.xml",
      host: "https://example.test",
    });
  });
});

describe("buildSitemap", () => {
  test("lists only the home page with the given date", () => {
    const date = new Date("2026-01-02T00:00:00Z");
    const entries = buildSitemap("https://example.test", date);
    expect(entries).toHaveLength(1);
    expect(entries[0]).toMatchObject({ url: "https://example.test/", lastModified: date, priority: 1 });
  });
});
