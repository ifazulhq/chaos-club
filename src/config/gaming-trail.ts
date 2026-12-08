export type TrailTone = "violet" | "coral" | "lime";

export type GamingTrailImage = {
  id: string;
  index: string;
  src: string;
  alt: string;
  title: string;
  tag: string;
  tone: TrailTone;
  width: number;
  height: number;
};

export const GAMING_TRAIL_IMAGES: readonly GamingTrailImage[] = [
  {
    id: "controller",
    index: "01",
    src: "/gaming-trail/controller.jpg",
    alt: "Matte-black wireless gaming controller lit with violet and lime rim light",
    title: "Pro Controller",
    tag: "Gamepad",
    tone: "violet",
    width: 864,
    height: 1152,
  },
  {
    id: "arcade-deck",
    index: "02",
    src: "/gaming-trail/arcade-deck.jpg",
    alt: "Illuminated arcade joystick and glowing coral and violet push buttons",
    title: "Arcade Deck",
    tag: "Cabinet",
    tone: "coral",
    width: 864,
    height: 1152,
  },
  {
    id: "couch-party",
    index: "03",
    src: "/gaming-trail/couch-party.jpg",
    alt: "Friends holding wireless gamepads during a late-night multiplayer match",
    title: "Squad Night",
    tag: "Couch Co-op",
    tone: "lime",
    width: 864,
    height: 1152,
  },
  {
    id: "headset",
    index: "04",
    src: "/gaming-trail/headset.jpg",
    alt: "Esports gaming headset on an obsidian stand with subtle neon ring light",
    title: "Squad Comms",
    tag: "Audio",
    tone: "violet",
    width: 864,
    height: 1152,
  },
  {
    id: "keyboard",
    index: "05",
    src: "/gaming-trail/keyboard.jpg",
    alt: "Compact mechanical gaming keyboard with violet and coral switch underglow",
    title: "Tactile Keys",
    tag: "Precision",
    tone: "coral",
    width: 864,
    height: 1152,
  },
  {
    id: "party-buzzer",
    index: "06",
    src: "/gaming-trail/party-buzzer.jpg",
    alt: "Glowing trivia buzzer button beside translucent smoky gaming dice",
    title: "Trivia Buzzer",
    tag: "Rapid Fire",
    tone: "lime",
    width: 864,
    height: 1152,
  },
  {
    id: "battlestation",
    index: "07",
    src: "/gaming-trail/battlestation.jpg",
    alt: "Minimalist dark gaming setup with curved monitor showing neon wave art",
    title: "Battle Station",
    tag: "Arena",
    tone: "violet",
    width: 864,
    height: 1152,
  },
] as const;
