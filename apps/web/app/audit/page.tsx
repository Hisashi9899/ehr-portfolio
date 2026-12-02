import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { getRole } from "@/lib/roles";

export const dynamic = "force-dynamic";

export default async function AuditPage() {
  const logs = await prisma.auditLog.findMany({ orderBy: { createdAt: "desc" }, take: 100 });
  const role = getRole();

  return (
    <div>
      <div className="mb-5">
        <h1 className="text-xl font-bold text-ink">監査ログ</h1>
        <p className="mt-1 text-sm text-muted">
          {role === "管理者"
            ? "全操作を追記型で記録しています。"
            : "署名などの操作が追記型で記録されます（デモでは全ロールに表示）。"}
        </p>
      </div>

      {logs.length === 0 ? (
        <div className="rounded-xl border border-line bg-surface p-10 text-center text-sm text-muted shadow-card">
          まだ操作が記録されていません。患者カルテで「記録を確認して署名する」を押すと追加されます。
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-line bg-surface shadow-card">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-line bg-canvas text-left text-xs text-muted">
                <th className="px-4 py-3 font-semibold">日時</th>
                <th className="px-4 py-3 font-semibold">ロール</th>
                <th className="px-4 py-3 font-semibold">操作</th>
                <th className="px-4 py-3 font-semibold">患者</th>
                <th className="px-4 py-3 font-semibold">詳細</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {logs.map((l) => (
                <tr key={l.id}>
                  <td className="tabular whitespace-nowrap px-4 py-3 text-muted">
                    {new Date(l.createdAt).toLocaleString("ja-JP")}
                  </td>
                  <td className="px-4 py-3">
                    <span className="rounded bg-canvas px-2 py-0.5 text-[11px] font-semibold text-muted">{l.role}</span>
                  </td>
                  <td className="px-4 py-3 font-semibold text-ink">{l.action}</td>
                  <td className="tabular px-4 py-3 text-muted">{l.patientId ?? "—"}</td>
                  <td className="tabular px-4 py-3 text-xs text-muted">{l.detail ?? ""}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <p className="mt-4 text-xs text-muted">
        <Link href="/" className="font-semibold text-brand-strong underline underline-offset-2">← 患者一覧へ</Link>
      </p>
    </div>
  );
}
