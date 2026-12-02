// 共有バッジ・ドット（サーバ/クライアント両方で使用可）

export const STABILITY = {
  stable: { label: "安定", cls: "bg-ok-soft text-ok" },
  watch: { label: "要注意", cls: "bg-warn-soft text-warn" },
  escalate: { label: "要報告", cls: "bg-danger-soft text-danger" },
} as const;

export function StabilityBadge({ s }: { s: string }) {
  const v = STABILITY[s as keyof typeof STABILITY] ?? STABILITY.stable;
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${v.cls}`}>
      <span className="h-1.5 w-1.5 rounded-full bg-current" />
      {v.label}
    </span>
  );
}

export function SeverityDot({ severity }: { severity: string }) {
  const c = severity === "high" ? "bg-danger" : severity === "medium" ? "bg-warn" : "bg-ok";
  return <span className={`mt-0.5 h-2 w-2 shrink-0 rounded-full ${c}`} />;
}
