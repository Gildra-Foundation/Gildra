import { NextResponse } from "next/server";
import { knownHealerLogs } from "@/lib/platform/rotation/healerLogs";

export const dynamic = "force-dynamic";

/** The healers' rotations this server has read from combat logs, in the shape of data/wow/rotation/healers.json. */
export function GET() {
  return NextResponse.json(knownHealerLogs(), { headers: { "Cache-Control": "public, max-age=60", "X-Robots-Tag": "noindex", "X-Content-Type-Options": "nosniff" } });
}
