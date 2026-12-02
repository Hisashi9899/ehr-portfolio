"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function SignNote({ patientId, role, content }: { patientId: string; role: string; content: unknown }) {
  const router = useRouter();
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);

  async function sign() {
    setBusy(true);
    await fetch("/api/sign", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ patientId, role, content }),
    });
    setDone(true);
    setBusy(false);
    router.refresh();
  }

  return (
    <div className="mt-4">
      {done ? (
        <p className="inline-flex items-center gap-2 rounded-lg bg-ok-soft px-3 py-2 text-sm font-semibold text-ok">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4">
            <path d="M20 6 9 17l-5-5" />
          </svg>
          署名済み（監査ログに記録しました）
        </p>
      ) : (
        <button
          onClick={sign}
          disabled={busy}
          className="rounded-lg bg-brand px-4 py-2 text-sm font-bold text-white shadow-sm transition hover:bg-brand-strong disabled:opacity-50"
        >
          記録を確認して署名する
        </button>
      )}
    </div>
  );
}
