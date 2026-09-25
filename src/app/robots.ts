import type { MetadataRoute } from "next";

function baseUrl() {
  return process.env.NEXTAUTH_URL ?? "http://localhost:3000";
}

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: [
          "/api/",
          "/workouts",
          "/workout/",
          "/history",
          "/progress",
          "/profile",
          "/admin",
        ],
      },
    ],
    sitemap: `${baseUrl()}/sitemap.xml`,
  };
}
