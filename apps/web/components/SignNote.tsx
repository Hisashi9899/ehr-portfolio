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
        <p className="text-sm text-accent">署名済み（監査ログに記録しました）</p>
      ) : (
        <button onClick={sign} disabled={busy}
          className="rounded-md bg-accent px-4 py-2 text-sm font-bold text-black transition hover:brightness-110">
          記録を署名する
        </button>
      )}
    </div>
  );
}
