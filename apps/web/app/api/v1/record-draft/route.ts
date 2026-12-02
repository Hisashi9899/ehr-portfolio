import { NextResponse } from "next/server";
import { buildRecordDraft } from "@/lib/engine-core";

export async function POST(req: Request) {
  const ctx = await req.json();
  return NextResponse.json(buildRecordDraft(ctx));
}
