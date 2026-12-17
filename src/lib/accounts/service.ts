import "server-only";

import { createHmac, randomInt } from "node:crypto";
import { z } from "zod";

import {
  RECOVERY_KEY_ALPHABET,
  RECOVERY_KEY_LENGTH,
  normalizeRecoveryKey,
} from "@/lib/accounts/key";
import {
  accountStateSchema,
  claimResultSchema,
  guestHistorySchema,
  recoveredAccountSchema,
  rotateResultSchema,
  type AccountState,
  type GuestHistory,
  type RecoveredAccount,
} from "@/lib/accounts/types";
import { hasSupabaseServerEnv } from "@/lib/env";
import { RoomApiError, roomErrorFrom } from "@/lib/rooms/errors";
import { supabaseAdmin } from "@/lib/supabase/server";

function ensureBackend() {
  if (!hasSupabaseServerEnv()) {
    throw new RoomApiError(
      503,
      "ROOMS_NOT_CONFIGURED",
      "Rooms aren't live yet. The game server isn't connected.",
    );
  }
}

function recoveryPepper() {
  const pepper = process.env.ACCOUNT_RECOVERY_PEPPER;
  if (!pepper || pepper.length < 32) {
    throw new RoomApiError(
      503,
      "ACCOUNTS_NOT_CONFIGURED",
      "Recovery keys aren't switched on yet.",
    );
  }
  return pepper;
}

function parse<T>(schema: z.ZodType<T>, data: unknown): T {
  const parsed = schema.safeParse(data);
  if (!parsed.success) {
    throw new RoomApiError(
      500,
      "INVALID_SERVER_RESPONSE",
      "The account server returned an unexpected response.",
    );
  }
  return parsed.data;
}

export function generateRecoveryKey() {
  let key = "";
  for (let index = 0; index < RECOVERY_KEY_LENGTH; index += 1) {
    key += RECOVERY_KEY_ALPHABET[randomInt(RECOVERY_KEY_ALPHABET.length)];
  }
  return key;
}

// Only the peppered digest is stored, so a database leak cannot be replayed as
// a recovery key and two environments sharing the project still agree.
export function recoveryLookup(key: string) {
  const normalized = normalizeRecoveryKey(key);
  if (!normalized) {
    throw new RoomApiError(
      422,
      "INVALID_RECOVERY_KEY",
      "Recovery keys are 16 letters or numbers.",
    );
  }
  return createHmac("sha256", recoveryPepper()).update(normalized).digest("hex");
}

export async function getAccountState(guestId: string): Promise<AccountState> {
  ensureBackend();
  const { data, error } = await supabaseAdmin().rpc("get_account", { p_guest: guestId });
  if (error) throw roomErrorFrom(error);
  return parse(accountStateSchema, data);
}

export async function claimAccount(guestId: string) {
  ensureBackend();
  const recoveryKey = generateRecoveryKey();
  const { data, error } = await supabaseAdmin().rpc("create_account", {
    p_guest: guestId,
    p_lookup: recoveryLookup(recoveryKey),
  });
  if (error) throw roomErrorFrom(error);

  const result = parse(claimResultSchema, data);
  return { recoveryKey, createdAt: result.createdAt };
}

export async function rotateAccountKey(guestId: string) {
  ensureBackend();
  const recoveryKey = generateRecoveryKey();
  const { data, error } = await supabaseAdmin().rpc("rotate_account_key", {
    p_guest: guestId,
    p_lookup: recoveryLookup(recoveryKey),
  });
  if (error) throw roomErrorFrom(error);

  const result = parse(rotateResultSchema, data);
  return { recoveryKey, rotatedAt: result.rotatedAt };
}

export async function findAccountByKey(key: string): Promise<RecoveredAccount | null> {
  ensureBackend();
  const { data, error } = await supabaseAdmin().rpc("find_account_by_key", {
    p_lookup: recoveryLookup(key),
  });
  if (error) throw roomErrorFrom(error);
  if (data === null) return null;
  return parse(recoveredAccountSchema, data);
}

export async function getGuestHistory(guestId: string, limit = 10): Promise<GuestHistory> {
  ensureBackend();
  const { data, error } = await supabaseAdmin().rpc("get_guest_history", {
    p_guest: guestId,
    p_limit: limit,
  });
  if (error) throw roomErrorFrom(error);
  return parse(guestHistorySchema, data);
}