import Link from "next/link";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function Home() {
  const patients = await prisma.patient.findMany({ orderBy: { id: "asc" } });

  return (
    <main className="mx-auto max-w-3xl px-5 py-10">
      <header className="mb-8">
        <p className="text-xs uppercase tracking-[0.24em] text-accent">Recovery Rehabilitation Ward</p>
        <h1 className="mt-2 text-2xl font-bold">患者一覧</h1>
        <p className="mt-2 text-sm text-muted">
          デモ用の合成データです。実在の患者・施設は含みません。
        </p>
      </header>

      <div className="grid gap-3">
        {patients.map((p) => (
          <Link
            key={p.id}
            href={`/patients/${p.id}`}
            className="rounded-xl border border-white/10 bg-panel p-5 transition hover:border-accent/50"
          >
            <div className="flex items-baseline justify-between">
              <span className="font-bold">{p.name}</span>
              <span className="text-xs text-muted">
                {p.age}歳 / {p.sex === "F" ? "女性" : "男性"}
              </span>
            </div>
            <p className="mt-1 text-sm text-muted">
              {p.admitReason} ・ 入院 {p.daysSinceAdmit} 日目
            </p>
          </Link>
        ))}
      </div>
    </main>
  );
}
