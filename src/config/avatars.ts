export type AvatarId = "violet" | "coral" | "lime" | "sky" | "amber";

export type AvatarOption = {
  id: AvatarId;
  label: string;
  gradient: string;
};

export const AVATARS = [
  { id: "violet", label: "Violet", gradient: "linear-gradient(140deg, #9270ff, #ff806b)" },
  { id: "coral", label: "Coral", gradient: "linear-gradient(140deg, #ff806b, #c4f16b)" },
  { id: "lime", label: "Lime", gradient: "linear-gradient(140deg, #c4f16b, #9270ff)" },
  { id: "sky", label: "Sky", gradient: "linear-gradient(140deg, #5f8bff, #9270ff)" },
  { id: "amber", label: "Amber", gradient: "linear-gradient(140deg, #ffbf69, #ff806b)" },
] as const satisfies readonly AvatarOption[];

export const AVATAR_IDS = AVATARS.map((avatar) => avatar.id) as [
  AvatarId,
  ...AvatarId[],
];

export function avatarIndex(id: AvatarId) {
  const index = AVATARS.findIndex((avatar) => avatar.id === id);
  return index === -1 ? 0 : index;
}

export function getAvatar(id: AvatarId) {
  return AVATARS.find((avatar) => avatar.id === id) ?? AVATARS[0];
}
