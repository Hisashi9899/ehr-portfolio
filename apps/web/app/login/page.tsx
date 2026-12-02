"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

const ROLES = ["看護師", "PT", "管理者"] as const;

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
    <main className="mx-auto flex min-h-screen max-w-sm flex-col items-center justify-center px-5">
      <h1 className="text-xl font-bold">デモログイン</h1>
      <p className="mt-2 text-center text-sm text-muted">ロールを選んでください（合成データ・認証はデモ用）</p>
      <div className="mt-8 grid w-full gap-3">
        {ROLES.map((r) => (
          <button key={r} disabled={busy} onClick={() => login(r)}
            className="rounded-lg border border-accent/40 bg-panel py-3 font-bold transition hover:border-accent">
            {r} として入る
          </button>
        ))}
      </div>
    </main>
  );
}
