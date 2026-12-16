export const GAME_SLUGS = [
  "would-you-rather",
  "most-likely-to",
  "guess-the-friend",
  "rapid-fire-trivia",
] as const;

export type GameSlug = (typeof GAME_SLUGS)[number];

export type GameTone = "violet" | "coral" | "lime";
export type GameArt = "wyr" | "mlt" | "gtf" | "trivia";

export type Game = {
  slug: GameSlug;
  index: string;
  name: string;
  shortName: string;
  tagline: string;
  description: string;
  tone: GameTone;
  art: GameArt;
  /** Per-game saturated accent token (drives card / room / results). */
  accent: string;
  players: string;
  minPlayers: number;
  maxPlayers: number;
  duration: string;
  rules: readonly string[];
  meta: string;
  span: "wide" | "narrow";
};

export const GAMES: readonly Game[] = [
  {
    slug: "would-you-rather",
    index: "01",
    name: "Would You Rather?",
    shortName: "Would You Rather",
    tagline: "Impossible choices. Zero mercy.",
    description:
      "Two cursed options. One group vote. Pick a side, predict the room and find out which of your friends is a certified menace.",
    tone: "violet",
    art: "wyr",
    accent: "var(--color-game-wyr)",
    players: "3–8 players",
    minPlayers: 3,
    maxPlayers: 8,
    duration: "~8 min",
    meta: "Voting",
    rules: [
      "Every player locks in one choice per round — no take-backs.",
      "The room reveals both totals and the full vote split.",
      "Predict the majority to bank bonus points.",
    ],
    span: "wide",
  },
  {
    slug: "most-likely-to",
    index: "02",
    name: "Most Likely To",
    shortName: "Most Likely To",
    tagline: "Point the finger. Dodge the spotlight.",
    description:
      "Someone in the group is most likely to become famous, forget their own birthday or survive a zombie apocalypse. Vote for them.",
    tone: "coral",
    art: "mlt",
    accent: "var(--color-game-mlt)",
    players: "4–8 players",
    minPlayers: 4,
    maxPlayers: 8,
    duration: "~7 min",
    meta: "Social",
    rules: [
      "Vote for another player — self-votes are rejected.",
      "Votes stay hidden until the round closes.",
      "The most-voted player takes the points. Ties are shared.",
    ],
    span: "narrow",
  },
  {
    slug: "guess-the-friend",
    index: "03",
    name: "Guess the Friend",
    shortName: "Guess the Friend",
    tagline: "Anonymous answers. Suspicious friends.",
    description:
      "Everyone answers the same question. Answers are shuffled and anonymised. Guess the author before the room exposes them.",
    tone: "coral",
    art: "gtf",
    accent: "var(--color-game-gtf)",
    players: "3–8 players",
    minPlayers: 3,
    maxPlayers: 8,
    duration: "~10 min",
    meta: "Deduction",
    rules: [
      "Answers stay sealed until the submission window closes.",
      "Authorship is hidden and order is randomised.",
      "Correct guesses score. Your own answer is never offered.",
    ],
    span: "narrow",
  },
  {
    slug: "rapid-fire-trivia",
    index: "04",
    name: "Rapid Fire Trivia",
    shortName: "Rapid Fire",
    tagline: "Think fast. Type faster.",
    description:
      "Timed questions, server-checked answers and a speed bonus that rewards the fastest brain in the group chat.",
    tone: "lime",
    art: "trivia",
    accent: "var(--color-game-trivia)",
    players: "2–8 players",
    minPlayers: 2,
    maxPlayers: 8,
    duration: "~6 min",
    meta: "Speed",
    rules: [
      "Answers are validated against the server-side question bank.",
      "Correct answers score. Faster answers score more.",
      "Deadlines are server-enforced — no pause-button cheats.",
    ],
    span: "wide",
  },
] as const;

export function getGame(slug: string) {
  return GAMES.find((game) => game.slug === slug);
}
