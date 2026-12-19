import type { MetadataRoute } from "next";
import { site } from "@/lib/content";
import { buildRobots } from "./seo";

export default function robots(): MetadataRoute.Robots {
  return buildRobots(site.url);
}
