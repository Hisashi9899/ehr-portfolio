"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

const ROLES = [
  { role: "看護師", desc: "記録の確認・署名ができます" },
  { role: "PT", desc: "リハ情報の確認ができます" },
  { role: "管理者", desc: "全操作と監査ログを確認できます" },
] as const;

export default function LoginPage() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function login(role: string) {
    setBusy(true);
    await fetch("/api/login", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ role }) });
    router.push("/");
    router.refresh();
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-canvas px-5">
      <div className="w-full max-w-md rounded-2xl border border-line bg-surface p-8 shadow-card">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand text-lg font-black text-white">R</div>
          <div>
            <div className="text-base font-bold text-ink">Rehab EHR</div>
            <div className="text-xs text-muted">回復期リハビリテーション病棟 · デモ</div>
          </div>
        </div>

        <h1 className="mt-6 text-lg font-bold text-ink">デモログイン</h1>
        <p className="mt-1 text-sm text-muted">ロールを選んで入室してください（合成データ・認証はデモ用の簡易実装です）。</p>

        <div className="mt-6 space-y-2.5">
          {ROLES.map(({ role, desc }) => (
            <button
              key={role}
              disabled={busy}
              onClick={() => login(role)}
              className="flex w-full items-center justify-between rounded-xl border border-line bg-surface px-4 py-3 text-left transition hover:border-brand hover:bg-brand-soft/40 disabled:opacity-50"
            >
              <span>
                <span className="block text-sm font-bold text-ink">{role}</span>
                <span className="block text-xs text-muted">{desc}</span>
              </span>
              <span className="text-brand">→</span>
            </button>
          ))}
        </div>

        <p className="mt-6 text-center text-[11px] text-faint">合成データのみ。実在の患者・施設は含みません。</p>
      </div>
    </main>
  );
}
