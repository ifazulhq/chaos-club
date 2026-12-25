type ErrorDefinition = {
  status: number;
  code: string;
  message: string;
};

const DEFINITIONS: Record<string, ErrorDefinition> = {
  ROOM_NOT_FOUND: { status: 404, code: "ROOM_NOT_FOUND", message: "That room code doesn't exist." },
  ROUND_NOT_FOUND: { status: 500, code: "ROUND_NOT_FOUND", message: "The current round could not be found." },
  ROOM_CLOSED: { status: 410, code: "ROOM_CLOSED", message: "That room has closed." },
  ROOM_ALREADY_STARTED: {
    status: 409,
    code: "ROOM_ALREADY_STARTED",
    message: "That game has already started.",
  },
  ROOM_FULL: { status: 409, code: "ROOM_FULL", message: "That room is full." },
  ROOM_EXPIRED: { status: 410, code: "ROOM_EXPIRED", message: "That room expired before anyone joined." },
  ROOM_NOT_WAITING: { status: 409, code: "ROOM_NOT_WAITING", message: "That room is already in progress." },
  ROOM_NOT_FINISHED: { status: 409, code: "ROOM_NOT_FINISHED", message: "A rematch is available once the match finishes." },
  MATCH_NOT_FINISHED: {
    status: 409,
    code: "MATCH_NOT_FINISHED",
    message: "That recap is only available once the match finishes.",
  },
  NOT_HOST: { status: 403, code: "NOT_HOST", message: "Only the host can do that." },
  NOT_MEMBER: { status: 403, code: "NOT_MEMBER", message: "You're not part of that room or crew." },
  NOT_ENOUGH_PLAYERS: {
    status: 409,
    code: "NOT_ENOUGH_PLAYERS",
    message: "The room needs more players before the game can start.",
  },
  SUBMISSIONS_CLOSED: { status: 409, code: "SUBMISSIONS_CLOSED", message: "Submissions are closed." },
  ROUND_CLOSED: { status: 409, code: "ROUND_CLOSED", message: "That round has closed." },
  GUESSES_CLOSED: { status: 409, code: "GUESSES_CLOSED", message: "Guesses are closed." },
  SELF_VOTE: { status: 422, code: "SELF_VOTE", message: "Vote for someone else." },
  NOT_DRAWER: { status: 403, code: "NOT_DRAWER", message: "Only this round's drawer can send the drawing." },
  DRAWER_CANNOT_GUESS: {
    status: 422,
    code: "DRAWER_CANNOT_GUESS",
    message: "You're drawing this round — let the others guess.",
  },
  INVALID_GUESS: {
    status: 422,
    code: "INVALID_GUESS",
    message: "Keep guesses between 1 and 40 characters.",
  },
  SELF_GUESS: { status: 422, code: "SELF_GUESS", message: "Pick someone else." },
  OWN_OPTION: { status: 422, code: "OWN_OPTION", message: "Your own answer isn't in the list." },
  INVALID_TARGET: { status: 422, code: "INVALID_TARGET", message: "That player isn't in the room." },
  INVALID_OPTION: { status: 422, code: "INVALID_OPTION", message: "That answer isn't in this round." },
  INVALID_PAYLOAD: { status: 422, code: "INVALID_PAYLOAD", message: "That answer isn't valid." },
  INVALID_NICKNAME: { status: 422, code: "INVALID_NICKNAME", message: "Use a nickname between 2 and 16 characters." },
  INVALID_AVATAR: { status: 422, code: "INVALID_AVATAR", message: "Pick one of the available avatars." },
  INVALID_CODE: {
    status: 422,
    code: "INVALID_CODE",
    message: "Room codes are exactly 6 letters or numbers.",
  },
  INVALID_PLAYER_LIMIT: { status: 422, code: "INVALID_PLAYER_LIMIT", message: "That player limit isn't valid for this game." },
  INVALID_GUEST: { status: 401, code: "INVALID_GUEST", message: "Set a nickname before joining a room." },
  GUEST_NOT_FOUND: { status: 401, code: "GUEST_NOT_FOUND", message: "Set a nickname before joining a room." },
  GAME_NOT_FOUND: { status: 400, code: "GAME_NOT_FOUND", message: "That game doesn't exist." },
  GAME_NOT_SUPPORTED: { status: 500, code: "GAME_NOT_SUPPORTED", message: "That game isn't supported by the room server." },
  ROOMS_NOT_CONFIGURED: {
    status: 503,
    code: "ROOMS_NOT_CONFIGURED",
    message: "Rooms aren't live yet. The game server isn't connected.",
  },
  ACCOUNTS_NOT_CONFIGURED: {
    status: 503,
    code: "ACCOUNTS_NOT_CONFIGURED",
    message: "Recovery keys aren't switched on yet.",
  },
  ACCOUNT_EXISTS: {
    status: 409,
    code: "ACCOUNT_EXISTS",
    message: "This guest already has a recovery key. Rotate it instead.",
  },
  ACCOUNT_NOT_FOUND: {
    status: 404,
    code: "ACCOUNT_NOT_FOUND",
    message: "That recovery key doesn't match an account.",
  },
  ACCOUNT_REQUIRED: {
    status: 403,
    code: "ACCOUNT_REQUIRED",
    message: "Save a recovery key before doing that.",
  },
  INVALID_RECOVERY_KEY: {
    status: 422,
    code: "INVALID_RECOVERY_KEY",
    message: "Recovery keys are 16 letters or numbers.",
  },
  CREW_NOT_FOUND: {
    status: 404,
    code: "CREW_NOT_FOUND",
    message: "That crew doesn't exist.",
  },
  CREW_FULL: {
    status: 409,
    code: "CREW_FULL",
    message: "That crew is full.",
  },
  NOT_OWNER: {
    status: 403,
    code: "NOT_OWNER",
    message: "Only the crew owner can do that.",
  },
  OWNER_CANNOT_LEAVE: {
    status: 409,
    code: "OWNER_CANNOT_LEAVE",
    message: "Owners can't leave their own crew. Disband it instead.",
  },
  INVALID_CREW_NAME: {
    status: 422,
    code: "INVALID_CREW_NAME",
    message: "Crew names are 3 to 24 characters.",
  },
  INVALID_EMBLEM: {
    status: 422,
    code: "INVALID_EMBLEM",
    message: "Pick one of the available emblems.",
  },
  INVALID_CREW_CODE: {
    status: 422,
    code: "INVALID_CREW_CODE",
    message: "Crew codes are 6 letters or numbers.",
  },
  INVALID_SCOPE: {
    status: 422,
    code: "INVALID_SCOPE",
    message: "That leaderboard scope doesn't exist.",
  },
};

const KEYS_BY_LENGTH = Object.keys(DEFINITIONS).sort((a, b) => b.length - a.length);

export class RoomApiError extends Error {
  status: number;
  code: string;
  headers?: Record<string, string>;

  constructor(status: number, code: string, message: string, headers?: Record<string, string>) {
    super(message);
    this.name = "RoomApiError";
    this.status = status;
    this.code = code;
    this.headers = headers;
  }
}

export function roomErrorFrom(error: unknown): RoomApiError {
  if (error instanceof RoomApiError) return error;

  const candidate = error as { message?: unknown; code?: unknown; details?: unknown };
  const message = typeof candidate?.message === "string" ? candidate.message : String(error);
  const code = typeof candidate?.code === "string" ? candidate.code : "";

  if (
    code === "PGRST202" ||
    code === "42P01" ||
    message.includes("Could not find the function") ||
    message.includes("environment is incomplete")
  ) {
    return new RoomApiError(
      503,
      "ROOMS_NOT_CONFIGURED",
      "Rooms aren't live yet. The game server isn't connected.",
    );
  }

  const key = KEYS_BY_LENGTH.find((candidateKey) => message.includes(candidateKey));
  if (key) {
    const definition = DEFINITIONS[key];
    return new RoomApiError(definition.status, definition.code, definition.message);
  }

  return new RoomApiError(
    500,
    "ROOM_SERVER_ERROR",
    "The room server hit an unexpected error. Try again.",
  );
}
