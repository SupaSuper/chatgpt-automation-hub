import { NextResponse } from "next/server";
import { runDueTasks } from "@/lib/automation/runner";
export const runtime = "nodejs";
export const maxDuration = 60;
export async function GET(request: Request) {
  const expected = process.env.CRON_SECRET; const auth = request.headers.get("authorization");
  if (!expected) return NextResponse.json({ error: "CRON_SECRET is not configured." }, { status: 500 });
  if (auth !== `Bearer ${expected}`) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  try { return NextResponse.json(await runDueTasks(5)); } catch (error) { return NextResponse.json({ error: error instanceof Error ? error.message : String(error) }, { status: 500 }); }
}
