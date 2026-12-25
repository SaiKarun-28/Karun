import { NextResponse } from "next/server";
import { router } from "@/app/api/chat/route";

export const runtime = "nodejs";

export async function GET() {
  const configured = router.hasAnyConfigured();
  return NextResponse.json({
    status: configured ? "ok" : "degraded",
    timestamp: new Date().toISOString(),
  });
}
