import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { getRole } from "@/lib/roles";

export const dynamic = "force-dynamic";

export default async function AuditPage() {
  const logs = await prisma.auditLog.findMany({ orderBy: { createdAt: "desc" }, take: 100 });
  const role = getRole();

  return (
    <main className="mx-auto max-w-3xl px-5 py-10">
      <header className="mb-6">
        <p className="text-xs uppercase tracking-[0.24em] text-accent">Audit Log</p>
        <h1 className="mt-2 text-2xl font-bold">監査ログ</h1>
        <p className="mt-2 text-sm text-muted">
          {role === "管理者" ? "全操作を追記で記録しています。" : "管理者ロールで全操作を確認できます（デモでは全ロールに表示）。"}
        </p>
      </header>

      {logs.length === 0 ? (
        <p className="text-sm text-muted">まだ操作が記録されていません。患者ページで「記録を署名する」を押すと追加されます。</p>
      ) : (
        <ul className="divide-y divide-white/10 rounded-xl border border-white/10 bg-panel">
          {logs.map((l) => (
            <li key={l.id} className="flex items-center gap-3 px-4 py-3 text-sm">
              <span className="w-40 shrink-0 tabular-nums text-muted">
                {new Date(l.createdAt).toLocaleString("ja-JP")}
              </span>
              <span className="w-16 shrink-0 rounded bg-white/10 px-2 py-0.5 text-center text-[11px]">{l.role}</span>
              <span className="font-bold">{l.action}</span>
              {l.patientId && <span className="text-muted">{l.patientId}</span>}
              <span className="ml-auto text-xs text-muted">{l.detail ?? ""}</span>
            </li>
          ))}
        </ul>
      )}

      <p className="mt-6 text-xs text-muted">
        <Link href="/" className="underline underline-offset-4">← 患者一覧へ</Link>
      </p>
    </main>
  );
}
