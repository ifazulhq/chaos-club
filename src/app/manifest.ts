import type { MetadataRoute } from "next";

import { SITE_NAME, SITE_TAGLINE } from "@/config/site";
import { GAME_COUNT_WORD } from "@/games/registry";

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: `${SITE_NAME} — ${SITE_TAGLINE}`,
    short_name: SITE_NAME,
    description: `${GAME_COUNT_WORD} social party games for your group chat. Create a room, send the code and find out who actually deserves bragging rights.`,
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: "#11111b",
    theme_color: "#11111b",
    categories: ["games", "entertainment", "social"],
    icons: [
      {
        src: "/icons/icon-192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icons/icon-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icons/maskable-192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "maskable",
      },
      {
        src: "/icons/maskable-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}
