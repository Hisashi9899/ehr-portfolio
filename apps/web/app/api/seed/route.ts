import { NextResponse } from "next/server";
import { seedDatabase } from "@/lib/seed";

// デモ用のシード。初回デプロイ後に1回呼ぶ（合成データのみ）。
export async function POST() {
  const n = await seedDatabase();
  return NextResponse.json({ ok: true, patients: n });
}
