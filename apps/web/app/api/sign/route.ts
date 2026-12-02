import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

// 記録の署名（デモ）。監査ログと版を残す。
export async function POST(req: Request) {
  const { patientId, role, content } = await req.json();
  const actor = role ?? "看護師";

  const note = await prisma.note.create({
    data: {
      patientId,
      author: actor,
      content,
      signedAt: new Date(),
      signedBy: actor,
      versions: { create: { content } },
    },
  });

  await prisma.auditLog.create({
    data: { actor, role: actor, action: "sign_record", patientId, detail: note.id },
  });

  return NextResponse.json({ ok: true, noteId: note.id });
}
