import type { MetadataRoute } from "next";
import { prisma } from "@/lib/prisma";

// Render per request so the sitemap reflects the live catalog (and the build needs no database).
export const dynamic = "force-dynamic";

function baseUrl() {
  return process.env.NEXTAUTH_URL ?? "http://localhost:3000";
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const site = baseUrl();

  const staticRoutes: MetadataRoute.Sitemap = [
    { url: `${site}/`, changeFrequency: "weekly", priority: 1 },
    { url: `${site}/exercises`, changeFrequency: "daily", priority: 0.9 },
    { url: `${site}/login`, changeFrequency: "yearly", priority: 0.2 },
    { url: `${site}/register`, changeFrequency: "yearly", priority: 0.3 },
  ];

  const exercises = await prisma.exercise.findMany({
    where: { status: "PUBLISHED" },
    select: { slug: true, updatedAt: true },
  });

  const exerciseRoutes: MetadataRoute.Sitemap = exercises.map((exercise) => ({
    url: `${site}/exercises/${exercise.slug}`,
    lastModified: exercise.updatedAt,
    changeFrequency: "monthly",
    priority: 0.7,
  }));

  return [...staticRoutes, ...exerciseRoutes];
}
