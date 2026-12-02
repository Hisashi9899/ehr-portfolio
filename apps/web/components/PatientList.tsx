"use client";

import { useState } from "react";
import Link from "next/link";
import { StabilityBadge } from "./badges";

export type PatientRow = {
  id: string;
  name: string;
  age: number;
  sex: string;
  reason: string;
  days: number;
  stability: string;
  flags: { code: string; severity: string; text: string }[];
};

export default function PatientList({ rows }: { rows: PatientRow[] }) {
  const [q, setQ] = useState("");
  const filtered = rows.filter((r) => `${r.id} ${r.name} ${r.reason}`.includes(q.trim()));

  return (
    <div>
      <div className="mb-5 flex items-end justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-ink">患者一覧</h1>
          <p className="mt-1 text-sm text-muted">回復期リハビリテーション病棟 · 本日の朝ブリーフィング対象（{rows.length}名）</p>
        </div>
        <div className="relative">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-faint">
            <circle cx="11" cy="11" r="8" />
            <path d="m21 21-4.3-4.3" />
          </svg>
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="氏名・ID・診断で検索"
            className="h-9 w-64 rounded-lg border border-line bg-surface pl-9 pr-3 text-sm text-ink placeholder:text-faint focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
          />
        </div>
      </div>

      <div className="overflow-hidden rounded-xl border border-line bg-surface shadow-card">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-line bg-canvas text-left text-xs text-muted">
              <th className="px-4 py-3 font-semibold">状態</th>
              <th className="px-4 py-3 font-semibold">ID</th>
              <th className="px-4 py-3 font-semibold">氏名</th>
              <th className="px-4 py-3 font-semibold">年齢 / 性別</th>
              <th className="px-4 py-3 font-semibold">入棟理由</th>
              <th className="px-4 py-3 font-semibold">入院日数</th>
              <th className="px-4 py-3 font-semibold">要報告</th>
              <th className="px-4 py-3" />
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {filtered.map((r) => (
              <tr key={r.id} className="transition hover:bg-canvas/60">
                <td className="px-4 py-3">
                  <StabilityBadge s={r.stability} />
                </td>
                <td className="tabular px-4 py-3 text-muted">{r.id}</td>
                <td className="px-4 py-3">
                  <Link href={`/patients/${r.id}`} className="font-semibold text-brand-strong hover:underline">
                    {r.name}
                  </Link>
                </td>
                <td className="tabular px-4 py-3 text-muted">
                  {r.age}歳 · {r.sex === "F" ? "女" : "男"}
                </td>
                <td className="px-4 py-3">{r.reason}</td>
                <td className="tabular px-4 py-3 text-muted">{r.days}日</td>
                <td className="max-w-[240px] px-4 py-3">
                  {r.flags.length ? (
                    <span className="flex items-center gap-2">
                      <span className="rounded-full bg-danger-soft px-1.5 py-0.5 text-[11px] font-bold text-danger tabular">
                        {r.flags.length}
                      </span>
                      <span className="truncate text-muted">{r.flags[0].text}</span>
                    </span>
                  ) : (
                    <span className="text-faint">特記なし</span>
                  )}
                </td>
                <td className="px-4 py-3 text-right">
                  <Link href={`/patients/${r.id}`} className="text-sm font-semibold text-brand hover:text-brand-strong">
                    開く →
                  </Link>
                </td>
              </tr>
            ))}
            {filtered.length === 0 && (
              <tr>
                <td colSpan={8} className="px-4 py-10 text-center text-sm text-muted">
                  該当する患者がいません。
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <p className="mt-3 text-xs text-muted">合成データです。実在の患者・施設は含みません。</p>
    </div>
  );
}
