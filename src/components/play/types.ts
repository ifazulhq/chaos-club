import type { RoomSnapshot } from "@/lib/rooms/types";

export type AnswerHandler = (payload: Record<string, unknown>) => Promise<boolean>;
export type GuessHandler = (optionId: string, authorGuestId: string) => Promise<boolean>;
export type TextGuessHandler = (guess: string) => Promise<boolean>;

export type RoundViewProps = {
  snapshot: RoomSnapshot;
};

export type AnswerViewProps = RoundViewProps & {
  onAnswer: AnswerHandler;
};

export type RevealViewProps = RoundViewProps & {
  phase: "reveal" | "scoring";
};
