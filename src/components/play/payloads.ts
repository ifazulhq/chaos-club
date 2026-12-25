import { z } from "zod";

import { drawStrokeSchema, type DrawStroke, type RoomSnapshot } from "@/lib/rooms/types";

type Payload = Record<string, unknown>;

function asString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0 ? value : null;
}

function roundPayload(round: RoomSnapshot["round"]): Payload | null {
  return round ? round.publicPayload : null;
}

export function wouldYouRatherPrompt(round: RoomSnapshot["round"]) {
  const payload = roundPayload(round);
  if (!payload) return null;
  const optionA = asString(payload.optionA);
  const optionB = asString(payload.optionB);
  return optionA && optionB ? { optionA, optionB } : null;
}

export function hotTakesPrompt(round: RoomSnapshot["round"]) {
  const payload = roundPayload(round);
  if (!payload) return null;
  const prompt = asString(payload.prompt);
  const optionA = asString(payload.optionA);
  const optionB = asString(payload.optionB);
  return prompt && optionA && optionB ? { prompt, optionA, optionB } : null;
}

export function mostLikelyPrompt(round: RoomSnapshot["round"]) {
  const payload = roundPayload(round);
  const prompt = payload ? asString(payload.prompt) : null;
  return prompt ? { prompt } : null;
}

export function guessTheFriendPrompt(round: RoomSnapshot["round"]) {
  const payload = roundPayload(round);
  const prompt = payload ? asString(payload.prompt) : null;
  return prompt ? { prompt } : null;
}

export function triviaQuestion(round: RoomSnapshot["round"]) {
  const payload = roundPayload(round);
  if (!payload) return null;

  const question = asString(payload.question);
  const choices = Array.isArray(payload.choices)
    ? payload.choices.filter((choice): choice is string => typeof choice === "string")
    : [];
  const correctIndex =
    typeof payload.correctIndex === "number" ? payload.correctIndex : null;

  return question && choices.length >= 2 ? { question, choices, correctIndex } : null;
}

export function drawPrompt(round: RoomSnapshot["round"]) {
  const payload = roundPayload(round);
  if (!payload) return null;

  const category = asString(payload.category);
  const wordLength = typeof payload.wordLength === "number" ? payload.wordLength : null;
  const word = asString(payload.word);
  if (!category || wordLength === null) return null;

  return { category, wordLength, word };
}

export function submissionStrokes(submission: RoomSnapshot["submission"]): DrawStroke[] | null {
  if (!submission) return null;
  const parsed = z.array(drawStrokeSchema).safeParse(submission.payload.strokes);
  return parsed.success && parsed.data.length > 0 ? parsed.data : null;
}

export function submissionChoice(submission: RoomSnapshot["submission"]) {
  return submission ? asString(submission.payload.choice) : null;
}

export function submissionTarget(submission: RoomSnapshot["submission"]) {
  return submission ? asString(submission.payload.targetGuestId) : null;
}

export function submissionText(submission: RoomSnapshot["submission"]) {
  return submission ? asString(submission.payload.text) : null;
}

export function submissionChoiceIndex(submission: RoomSnapshot["submission"]) {
  const value = submission?.payload.choiceIndex;
  return typeof value === "number" ? value : null;
}

export function tallyCounts(tally: RoomSnapshot["tally"]) {
  if (!tally) return {} as Record<string, number>;
  return Object.fromEntries(
    Object.entries(tally).filter((entry): entry is [string, number] => typeof entry[1] === "number"),
  );
}
