import { connection } from "next/server";

import { supabaseAdmin } from "@/lib/supabase/server";

let lastPing = 0;
let lastOk = true;
let inFlight: Promise<boolean> | null = null;

async function ping(): Promise<boolean> {
  try {
    const { error } = await supabaseAdmin()
      .from("game_rules")
      .select("game_slug")
      .limit(1);
    return !error;
  } catch {
    return false;
  }
}

export async function GET() {
  await connection();
  const now = Date.now();
  if (now - lastPing < 1500) return Response.json({ ok: lastOk });

  inFlight ??= ping().finally(() => {
    inFlight = null;
  });
  lastOk = await inFlight;
  lastPing = Date.now();

  return Response.json({ ok: lastOk });
}