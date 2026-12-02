import { NextResponse } from "next/server";
import { buildBriefing } from "@/lib/engine-core";

export async function POST(req: Request) {
  const ctx = await req.json();
  return NextResponse.json(buildBriefing(ctx));
}
