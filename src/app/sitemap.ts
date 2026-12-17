import type { MetadataRoute } from "next";

import { GAMES } from "@/games/registry";
import { SITE_URL } from "@/config/site";

export default function sitemap(): MetadataRoute.Sitemap {
  const staticRoutes = ["", "/arcade", "/games", "/create-room", "/join", "/how-to-play"];

  return [
    ...staticRoutes.map((route) => ({
      url: `${SITE_URL}${route}`,
      changeFrequency: "weekly" as const,
      priority: route === "" ? 1 : 0.8,
    })),
    ...GAMES.map((game) => ({
      url: `${SITE_URL}/games/${game.slug}`,
      changeFrequency: "monthly" as const,
      priority: 0.6,
    })),
  ];
}