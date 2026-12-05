import { cn } from "@/lib/utils";

const PALETTES = [
  "linear-gradient(140deg, #9270ff, #ff806b)",
  "linear-gradient(140deg, #ff806b, #c4f16b)",
  "linear-gradient(140deg, #c4f16b, #9270ff)",
  "linear-gradient(140deg, #5f8bff, #9270ff)",
  "linear-gradient(140deg, #ffbf69, #ff806b)",
] as const;

type AvatarProps = {
  name: string;
  index?: number;
  size?: "sm" | "md" | "lg";
  className?: string;
};

export function Avatar({ name, index = 0, size = "md", className }: AvatarProps) {
  const initials = name
    .split(" ")
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <span
      className={cn(
        "avatar",
        size === "sm" && "avatar-sm",
        size === "lg" && "avatar-lg",
        className,
      )}
      style={{ backgroundImage: PALETTES[index % PALETTES.length] }}
      aria-hidden="true"
    >
      {initials}
    </span>
  );
}
