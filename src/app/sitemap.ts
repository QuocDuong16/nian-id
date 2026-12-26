import type { MetadataRoute } from "next";
import { locales } from "@/lib/locales";
import { getPortfolio } from "@/server/repositories/portfolio";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const origin = process.env.APP_URL ?? "http://localhost:3000";
  const portfolios = await Promise.all(locales.map((locale) => getPortfolio(locale)));
  return portfolios.flatMap((portfolio) => [
    { url: `${origin}/${portfolio.locale}`, lastModified: portfolio.generatedAt, priority: 1 },
    {
      url: `${origin}/${portfolio.locale}/privacy`,
      lastModified: portfolio.generatedAt,
      priority: 0.3,
    },
    ...portfolio.projects.map((project) => ({
      url: `${origin}/${portfolio.locale}/work/${project.slug}`,
      lastModified: portfolio.generatedAt,
      priority: 0.8,
    })),
  ]);
}
