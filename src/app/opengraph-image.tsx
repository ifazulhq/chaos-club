import { ImageResponse } from "next/og";

import { GAMES } from "@/config/games";
import { SITE_TAGLINE, SITE_URL } from "@/config/site";

export const alt = `CHAOS CLUB — ${SITE_TAGLINE}`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const GAME_ACCENTS: Record<string, string> = {
  wyr: "#ff5fa2",
  mlt: "#ffb020",
  gtf: "#9270ff",
  trivia: "#35e0e0",
};

export default function OpengraphImage() {
  const host = new URL(SITE_URL).host;

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "64px 72px",
          backgroundColor: "#11111b",
          backgroundImage:
            "radial-gradient(900px 500px at 85% -10%, rgba(146,112,255,0.35), transparent 65%)",
          color: "#f4f2ec",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
          <div
            style={{
              width: 14,
              height: 14,
              borderRadius: 9999,
              backgroundColor: "#c4f16b",
            }}
          />
          <div
            style={{
              fontSize: 24,
              letterSpacing: 6,
              textTransform: "uppercase",
              color: "#a9a6b8",
            }}
          >
            Party games for your group chat
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          <div style={{ display: "flex", alignItems: "baseline", gap: 28 }}>
            <div style={{ fontSize: 108, fontWeight: 800, letterSpacing: -2 }}>CHAOS</div>
            <div style={{ fontSize: 108, fontWeight: 800, letterSpacing: -2, color: "#c4f16b" }}>
              CLUB
            </div>
          </div>
          <div style={{ fontSize: 34, color: "#d8d5e4" }}>{SITE_TAGLINE}</div>
        </div>

        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ display: "flex", gap: 14 }}>
            {GAMES.map((game) => (
              <div
                key={game.slug}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 10,
                  padding: "12px 20px",
                  borderRadius: 9999,
                  border: "1px solid rgba(244,242,236,0.18)",
                  backgroundColor: "rgba(244,242,236,0.06)",
                }}
              >
                <div
                  style={{
                    width: 10,
                    height: 10,
                    borderRadius: 9999,
                    backgroundColor: GAME_ACCENTS[game.art],
                  }}
                />
                <div style={{ fontSize: 22 }}>{game.shortName}</div>
              </div>
            ))}
          </div>
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              alignItems: "flex-end",
              gap: 6,
            }}
          >
            <div style={{ fontSize: 40, fontWeight: 700, letterSpacing: 8, color: "#c4f16b" }}>
              CH4OS7
            </div>
            <div style={{ fontSize: 20, color: "#a9a6b8" }}>{`${host}/join`}</div>
          </div>
        </div>
      </div>
    ),
    size,
  );
}