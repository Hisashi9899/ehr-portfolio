import { NextResponse } from "next/server";

const ROLES = ["看護師", "PT", "管理者"] as const;

export async function POST(req: Request) {
  const { role } = await req.json();
  if (!ROLES.includes(role)) {
    return NextResponse.json({ error: "invalid role" }, { status: 400 });
  }
  const res = NextResponse.json({ ok: true, role });
  res.cookies.set("demo_role", role, { httpOnly: true, sameSite: "lax", path: "/" });
  return res;
}
