import { readFile } from "node:fs/promises";
import { join } from "node:path";

import { ImageResponse } from "next/og";
import { connection } from "next/server";

import { SITE_URL } from "@/config/site";
import { getAvatar } from "@/config/avatars";
import { getGame } from "@/games/registry";
import { formatRecapDate, formatRecapDuration, recapHeadline } from "@/lib/recaps/format";
import { getMatchRecap } from "@/lib/recaps/service";
import type { MatchRecap } from "@/lib/recaps/types";

export const alt = "CHAOS CLUB match recap — winner, top scores and final standings";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const displayFont = readFile(
  join(process.cwd(), "assets/fonts/BricolageGrotesque-ExtraBold.ttf"),
);
const bodyFont = readFile(join(process.cwd(), "assets/fonts/BricolageGrotesque-Medium.ttf"));

const INK = "#f4f2ec";
const MUTED = "#a9a6b8";
const SOFT = "#d8d5e4";
const LIME = "#c4f16b";
const NIGHT = "#11111b";

const FRAME_STYLE = {
  width: "100%",
  height: "100%",
  display: "flex",
  flexDirection: "column",
  justifyContent: "space-between",
  padding: "52px 56px",
  backgroundColor: NIGHT,
  backgroundImage:
    "radial-gradient(900px 500px at 85% -10%, rgba(146,112,255,0.38), transparent 65%)",
  color: INK,
  fontFamily: "Bricolage Grotesque",
  fontWeight: 500,
} as const;

type OgImageProps = {
  params: Promise<{ code: string }>;
};

function readCode(value: string) {
  const code = value.trim().toUpperCase();
  return /^[A-Z0-9]{6}$/.test(code) ? code : null;
}

function initials(name: string) {
  return name
    .split(" ")
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

function Header({ label, accent }: { label: string | null; accent?: string }) {
  return (
    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
        <div style={{ width: 14, height: 14, borderRadius: 9999, backgroundColor: LIME }} />
        <div style={{ fontSize: 22, letterSpacing: 5, textTransform: "uppercase", color: MUTED }}>
          CHAOS CLUB · MATCH RECAP
        </div>
      </div>
      {label && (
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 10,
            padding: "10px 18px",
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
              backgroundColor: accent ?? LIME,
            }}
          />
          <div style={{ fontSize: 21, fontWeight: 800 }}>{label}</div>
        </div>
      )}
    </div>
  );
}

function FallbackCard({ code }: { code: string | null }) {
  const host = new URL(SITE_URL).host;
  return (
    <div style={FRAME_STYLE}>
      <Header label={null} />
      <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
        <div style={{ fontSize: 72, fontWeight: 800, letterSpacing: -1.5, lineHeight: 1.05 }}>
          The recap unlocks when the match ends.
        </div>
        <div style={{ fontSize: 28, color: SOFT }}>
          {code
            ? `Room ${code} · open CHAOS CLUB to follow the standings live.`
            : "Finished matches get a shareable card with standings and top scores."}
        </div>
      </div>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <div style={{ display: "flex", alignItems: "baseline", gap: 14 }}>
          <div style={{ fontSize: 44, fontWeight: 800, letterSpacing: -1 }}>CHAOS</div>
          <div style={{ fontSize: 44, fontWeight: 800, letterSpacing: -1, color: LIME }}>CLUB</div>
        </div>
        <div style={{ fontSize: 22, color: MUTED }}>{`${host}/join`}</div>
      </div>
    </div>
  );
}

function RecapCard({ recap }: { recap: MatchRecap }) {
  const host = new URL(SITE_URL).host;
  const game = getGame(recap.gameSlug);
  const gameName = game?.name ?? "CHAOS CLUB";
  const accent = game?.accentHex ?? "#9270ff";
  const headline = recapHeadline(recap);
  const headlineSize = headline.length > 40 ? 56 : headline.length > 28 ? 66 : 78;
  const meta = [
    gameName,
    `${recap.roundsPlayed} ${recap.roundsPlayed === 1 ? "round" : "rounds"}`,
    formatRecapDuration(recap.durationMs),
    formatRecapDate(recap.finishedAt),
  ]
    .filter((part): part is string => Boolean(part))
    .join(" · ");
  const podium = recap.standings.slice(0, 3);
  const extraPlayers = recap.standings.length - podium.length;

  return (
    <div style={FRAME_STYLE}>
      <Header label={game?.shortName ?? gameName} accent={accent} />

      <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
        <div
          style={{
            fontSize: headlineSize,
            fontWeight: 800,
            letterSpacing: -2,
            lineHeight: 1.04,
            maxWidth: 1040,
          }}
        >
          {headline}
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
          <div style={{ width: 10, height: 10, borderRadius: 9999, backgroundColor: accent }} />
          <div style={{ fontSize: 26, color: SOFT }}>{meta}</div>
        </div>
        {recap.crew && (
          <div style={{ display: "flex" }}>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 12,
                padding: "8px 18px 8px 10px",
                borderRadius: 9999,
                border: "1px solid rgba(244,242,236,0.18)",
                backgroundColor: "rgba(244,242,236,0.06)",
              }}
            >
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  width: 32,
                  height: 32,
                  borderRadius: 9999,
                  backgroundImage: getAvatar(recap.crew.emblem).gradient,
                  color: NIGHT,
                  fontSize: 13,
                  fontWeight: 800,
                }}
              >
                {initials(recap.crew.name)}
              </div>
              <div style={{ fontSize: 20, fontWeight: 800 }}>
                {`CREW · ${recap.crew.name}`}
              </div>
            </div>
          </div>
        )}
      </div>

      <div
        style={{
          display: "flex",
          alignItems: "flex-end",
          justifyContent: "space-between",
          gap: 24,
        }}
      >
        <div style={{ display: "flex", alignItems: "stretch", gap: 12 }}>
          {podium.map((standing) => (
            <div
              key={standing.place}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 10,
                padding: "10px 12px",
                borderRadius: 20,
                border:
                  standing.place === 1
                    ? "1px solid rgba(196,241,107,0.55)"
                    : "1px solid rgba(244,242,236,0.16)",
                backgroundColor:
                  standing.place === 1
                    ? "rgba(196,241,107,0.10)"
                    : "rgba(244,242,236,0.06)",
              }}
            >
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  width: 36,
                  height: 36,
                  borderRadius: 9999,
                  backgroundImage: getAvatar(standing.avatar).gradient,
                  color: NIGHT,
                  fontSize: 15,
                  fontWeight: 800,
                }}
              >
                {initials(standing.nickname)}
              </div>
              <div style={{ display: "flex", flexDirection: "column", maxWidth: 155 }}>
                <div
                  style={{
                    fontSize: 20,
                    fontWeight: 800,
                    whiteSpace: "nowrap",
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                  }}
                >
                  {standing.nickname}
                </div>
                <div style={{ fontSize: 17, color: MUTED }}>
                  {`#${standing.place} · ${standing.score} pts`}
                </div>
              </div>
            </div>
          ))}
          {extraPlayers > 0 && (
            <div
              style={{
                display: "flex",
                alignItems: "center",
                padding: "10px 14px",
                borderRadius: 20,
                border: "1px dashed rgba(244,242,236,0.25)",
                color: MUTED,
                fontSize: 18,
              }}
            >
              {`+${extraPlayers} more`}
            </div>
          )}
        </div>

        <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 4 }}>
          <div style={{ fontSize: 17, letterSpacing: 4, color: MUTED }}>ROOM CODE</div>
          <div
            style={{
              fontSize: 42,
              fontWeight: 800,
              letterSpacing: 7,
              color: LIME,
              lineHeight: 1.1,
            }}
          >
            {recap.code}
          </div>
          <div style={{ fontSize: 16, color: MUTED }}>{host}</div>
        </div>
      </div>
    </div>
  );
}

export default async function OpengraphImage({ params }: OgImageProps) {
  await connection();

  const code = readCode((await params).code);
  let recap: MatchRecap | null = null;
  if (code) {
    try {
      recap = await getMatchRecap(code);
    } catch {
      recap = null;
    }
  }

  const [display, body] = await Promise.all([displayFont, bodyFont]);

  return new ImageResponse(recap ? <RecapCard recap={recap} /> : <FallbackCard code={code} />, {
    ...size,
    fonts: [
      { name: "Bricolage Grotesque", data: display, style: "normal", weight: 800 },
      { name: "Bricolage Grotesque", data: body, style: "normal", weight: 500 },
    ],
  });
}
