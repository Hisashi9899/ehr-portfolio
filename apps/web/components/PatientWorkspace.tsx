"use client";

import { useState } from "react";
import type { PatientContext } from "@/lib/fixtures";
import type { Citation } from "@/lib/engine-core";
import { StabilityBadge, SeverityDot } from "./badges";
import CitationText from "./CitationText";
import SignNote from "./SignNote";

type Flag = { code: string; severity: string; text: string; citations: Citation[] };
type Question = { urgency: string; sbar: { S: string; B: string; A: string; R: string }; citations: Citation[] };
type Briefing = { stability: string; summary: string; facts: { text: string; citations: Citation[] }[]; flags: Flag[]; questions: Question[] };
type TimelineItem = { start: string; end: string; task: string; owner: string; fixed: boolean; note: string };
type Conflict = { text: string; items: [string, string][]; priority: string };
type Schedule = { timeline: TimelineItem[]; conflicts: Conflict[] };
type SoapLine = { text: string; citations: Citation[] };
type Draft = { soap: { S: SoapLine[]; O: SoapLine[]; A: SoapLine[]; P: SoapLine[] }; gaps: string[] };
type NoteRow = { id: string; signedBy: string | null; createdAt: string; versions: number };

type TabKey = "briefing" | "record" | "schedule" | "vitals" | "mar" | "handover";

const TABS: { key: TabKey; label: string }[] = [
  { key: "briefing", label: "朝のブリーフィング" },
  { key: "record", label: "看護記録" },
  { key: "schedule", label: "今日の予定" },
  { key: "vitals", label: "バイタル" },
  { key: "mar", label: "与薬・オーダー" },
  { key: "handover", label: "申し送り" },
];

const URGENCY: Record<string, string> = { red: "今すぐ", amber: "回診時", green: "次回" };

function vitalAbnormal(v: { hr: number; sbp: number; temp: number; spo2: number; pain: number }): string[] {
  const out: string[] = [];
  if (v.hr > 120 || v.hr < 50) out.push("hr");
  if (v.sbp > 180 || v.sbp < 90) out.push("sbp");
  if (v.temp >= 38) out.push("temp");
  if (v.spo2 < 92) out.push("spo2");
  if (v.pain >= 4) out.push("pain");
  return out;
}

function AutomationNote({ children }: { children: React.ReactNode }) {
  return (
    <div className="mb-4 flex items-start gap-2.5 rounded-lg border border-brand/20 bg-brand-soft/60 px-4 py-3 text-sm text-brand-deep">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="mt-0.5 h-4 w-4 shrink-0">
        <path d="M13 2 3 14h9l-1 8 10-12h-9l1-8z" />
      </svg>
      <span>{children}</span>
    </div>
  );
}

export default function PatientWorkspace({
  patient,
  briefing,
  schedule,
  draft,
  notes,
  role,
}: {
  patient: PatientContext;
  briefing: Briefing;
  schedule: Schedule;
  draft: Draft;
  notes: NoteRow[];
  role: string | null;
}) {
  const [tab, setTab] = useState<TabKey>("briefing");
  const p = patient.patient;

  return (
    <div>
      {/* 患者ヘッダー */}
      <div className="mb-5 rounded-xl border border-line bg-surface p-5 shadow-card">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-xl font-bold text-ink">{p.name}</h1>
              <span className="tabular rounded bg-canvas px-2 py-0.5 text-xs font-semibold text-muted">{p.id}</span>
            </div>
            <p className="mt-1.5 text-sm text-muted">
              {p.age}歳 · {p.sex === "F" ? "女性" : "男性"}
              <span className="mx-2 text-line">|</span>
              {p.admit_reason}
              <span className="mx-2 text-line">|</span>
              入院 {p.days_since_admit} 日目
            </p>
          </div>
          <div className="flex items-center gap-2">
            <StabilityBadge s={briefing.stability} />
            <span className="rounded-full border border-line px-2.5 py-0.5 text-[11px] font-semibold text-muted">合成データ</span>
          </div>
        </div>
      </div>

      {/* タブ */}
      <div className="mb-4 flex gap-1 overflow-x-auto border-b border-line">
        {TABS.map((t) => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            className={`whitespace-nowrap border-b-2 px-3 py-2.5 text-sm font-semibold transition ${
              tab === t.key
                ? "border-brand text-brand-strong"
                : "border-transparent text-muted hover:text-ink"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* ---- 朝のブリーフィング ---- */}
      {tab === "briefing" && (
        <div>
          <AutomationNote>
            朝の情報収集を自動化 — オーダー・申し送り・リハパス・カルテから自動で収集し、根拠つきで要約しています。最終確認は人が行います。
          </AutomationNote>

          <div className="rounded-xl border border-line bg-surface p-5 shadow-card">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold uppercase tracking-wider text-brand-strong">Morning Brief</h2>
              <StabilityBadge s={briefing.stability} />
            </div>
            <p className="mt-3 text-base leading-relaxed text-ink">{briefing.summary}</p>
          </div>

          {briefing.flags.length > 0 && (
            <div className="mt-4 rounded-xl border border-line bg-surface p-5 shadow-card">
              <h3 className="text-sm font-bold text-ink">注意フラグ</h3>
              <ul className="mt-3 space-y-2.5">
                {briefing.flags.map((f) => (
                  <li key={f.code} className="flex items-start gap-2.5 text-sm">
                    <SeverityDot severity={f.severity} />
                    <div>
                      <span className="font-semibold text-ink">{f.text}</span>
                      {f.citations.length > 0 && (
                        <span className="text-muted">
                          {" "}（<CitationText source={f.citations[0].source} snippet={f.citations[0].snippet} />）
                        </span>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {briefing.questions.length > 0 && (
            <div className="mt-4 rounded-xl border border-line bg-surface p-5 shadow-card">
              <h3 className="text-sm font-bold text-ink">Dr に聞くこと</h3>
              <ul className="mt-3 space-y-2 text-sm">
                {briefing.questions.map((q, i) => (
                  <li key={i} className="flex items-start gap-2.5">
                    <span className="mt-0.5 shrink-0 rounded bg-canvas px-2 py-0.5 text-[11px] font-semibold text-muted">
                      {URGENCY[q.urgency] ?? q.urgency}
                    </span>
                    <span>{q.sbar.S}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}

      {/* ---- 看護記録 ---- */}
      {tab === "record" && (
        <div>
          <AutomationNote>
            看護記録（SOAP）の下書きを自動生成しています。必ず人が内容を確認し、署名して確定します（書き換えは自動では行いません）。
          </AutomationNote>

          <div className="rounded-xl border border-line bg-surface p-5 shadow-card">
            <h2 className="text-sm font-bold uppercase tracking-wider text-brand-strong">Record Draft</h2>
            <div className="mt-4">
              {(["S", "O", "A", "P"] as const).map((k) => (
                <div key={k} className="mb-4 last:mb-0">
                  <div className="mb-1.5 flex items-center gap-2">
                    <span className="flex h-6 w-6 items-center justify-center rounded bg-brand-soft text-xs font-black text-brand-strong">{k}</span>
                    <span className="text-xs font-semibold text-muted">
                      {k === "S" ? "主観的データ" : k === "O" ? "客観的データ" : k === "A" ? "アセスメント" : "計画"}
                    </span>
                  </div>
                  {draft.soap[k].length === 0 ? (
                    <p className="text-sm text-faint">（記載なし）</p>
                  ) : (
                    draft.soap[k].map((s, i) => (
                      <p key={i} className="mb-1 text-sm leading-relaxed text-ink">
                        {s.text}
                        {s.citations.length ? (
                          <span className="text-muted">（<CitationText source={s.citations[0].source} snippet={s.citations[0].snippet} />）</span>
                        ) : null}
                      </p>
                    ))
                  )}
                </div>
              ))}
            </div>

            {draft.gaps.length > 0 && (
              <div className="mt-4 flex items-start gap-2 rounded-lg bg-warn-soft px-3 py-2.5 text-xs font-medium text-warn">
                <span className="font-bold">不足項目:</span>
                <span>{draft.gaps.join("、")}</span>
              </div>
            )}

            {role && role !== "PT" ? (
              <SignNote patientId={p.id} role={role} content={draft} />
            ) : (
              !role && (
                <p className="mt-4 text-xs text-muted">
                  <a href="/login" className="font-semibold text-brand-strong underline underline-offset-2">ログイン</a>すると署名できます。
                </p>
              )
            )}
          </div>

          {notes.length > 0 && (
            <div className="mt-4 rounded-xl border border-line bg-surface p-5 shadow-card">
              <h3 className="text-sm font-bold text-ink">署名済み記録</h3>
              <ul className="mt-3 divide-y divide-line">
                {notes.map((n) => (
                  <li key={n.id} className="flex items-center gap-3 py-2.5 text-sm">
                    <span className="tabular w-40 shrink-0 text-muted">{new Date(n.createdAt).toLocaleString("ja-JP")}</span>
                    <span className="font-semibold text-ink">{n.signedBy ?? "—"}</span>
                    <span className="ml-auto text-xs text-muted">版 {n.versions}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}

      {/* ---- 今日の予定 ---- */}
      {tab === "schedule" && (
        <div className="rounded-xl border border-line bg-surface shadow-card">
          <div className="border-b border-line p-5 pb-4">
            <h2 className="text-sm font-bold uppercase tracking-wider text-brand-strong">Today</h2>
          </div>
          <table className="w-full text-sm">
            <tbody className="divide-y divide-line">
              {schedule.timeline.map((t, i) => (
                <tr key={i}>
                  <td className="tabular w-40 px-5 py-2.5 text-muted">{t.start}–{t.end}</td>
                  <td className={`px-5 py-2.5 ${t.fixed ? "text-ink" : "text-muted"}`}>{t.task}</td>
                  <td className="px-5 py-2.5 text-right text-xs text-muted">{t.owner}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {schedule.conflicts.length > 0 && (
            <div className="space-y-2 border-t border-line p-5">
              {schedule.conflicts.map((c, i) => (
                <div key={i} className="flex items-start gap-2.5 rounded-lg bg-danger-soft px-3 py-2.5 text-xs font-medium text-danger">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="mt-0.5 h-4 w-4 shrink-0">
                    <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3z" />
                    <line x1="12" y1="9" x2="12" y2="13" />
                    <line x1="12" y1="17" x2="12.01" y2="17" />
                  </svg>
                  <span>{c.text}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ---- バイタル ---- */}
      {tab === "vitals" && (
        <div className="overflow-hidden rounded-xl border border-line bg-surface shadow-card">
          <div className="border-b border-line p-5 pb-4">
            <h2 className="text-sm font-bold uppercase tracking-wider text-brand-strong">Vitals</h2>
          </div>
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-line bg-canvas text-left text-xs text-muted">
                <th className="px-5 py-2.5 font-semibold">時刻</th>
                <th className="px-5 py-2.5 font-semibold">体温（℃）</th>
                <th className="px-5 py-2.5 font-semibold">血圧（mmHg）</th>
                <th className="px-5 py-2.5 font-semibold">脈拍（/分）</th>
                <th className="px-5 py-2.5 font-semibold">SpO₂（%）</th>
                <th className="px-5 py-2.5 font-semibold">疼痛（NRS）</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {patient.vitals.map((v, i) => {
                const ab = vitalAbnormal(v);
                const cell = (key: string) => (ab.includes(key) ? "font-bold text-danger" : "tabular text-ink");
                return (
                  <tr key={i}>
                    <td className="tabular px-5 py-3 text-muted">{v.time}</td>
                    <td className={`px-5 py-3 ${cell("temp")}`}>{v.temp.toFixed(1)}</td>
                    <td className={`px-5 py-3 ${cell("sbp")}`}>{v.sbp}</td>
                    <td className={`px-5 py-3 ${cell("hr")}`}>{v.hr}</td>
                    <td className={`px-5 py-3 ${cell("spo2")}`}>{v.spo2}</td>
                    <td className={`px-5 py-3 ${cell("pain")}`}>{v.pain}</td>
                  </tr>
                );
              })}
              {patient.vitals.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-5 py-10 text-center text-sm text-muted">バイタルの記録がありません。</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* ---- 与薬・オーダー ---- */}
      {tab === "mar" && (
        <div className="space-y-4">
          <div className="overflow-hidden rounded-xl border border-line bg-surface shadow-card">
            <div className="border-b border-line p-5 pb-4">
              <h2 className="text-sm font-bold uppercase tracking-wider text-brand-strong">Orders（オーダー）</h2>
            </div>
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-line bg-canvas text-left text-xs text-muted">
                  <th className="px-5 py-2.5 font-semibold">薬剤</th>
                  <th className="px-5 py-2.5 font-semibold">用量</th>
                  <th className="px-5 py-2.5 font-semibold">時刻</th>
                  <th className="px-5 py-2.5 font-semibold">経路</th>
                  <th className="px-5 py-2.5 font-semibold">状態</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {patient.orders.map((o, i) => (
                  <tr key={i}>
                    <td className="px-5 py-3 font-medium text-ink">{o.name}</td>
                    <td className="tabular px-5 py-3 text-muted">{o.dose || "—"}</td>
                    <td className="tabular px-5 py-3 text-muted">{o.times.join(" / ")}</td>
                    <td className="px-5 py-3 text-muted">{o.route}</td>
                    <td className="px-5 py-3">
                      <div className="flex flex-wrap gap-1">
                        {o.new && <span className="rounded bg-brand-soft px-1.5 py-0.5 text-[11px] font-bold text-brand-strong">新規</span>}
                        {o.changed && <span className="rounded bg-warn-soft px-1.5 py-0.5 text-[11px] font-bold text-warn">変更</span>}
                        {o.stopped && <span className="rounded bg-danger-soft px-1.5 py-0.5 text-[11px] font-bold text-danger">中止</span>}
                        {o.high_risk && <span className="rounded bg-danger-soft px-1.5 py-0.5 text-[11px] font-bold text-danger">ハイリスク</span>}
                        {!o.new && !o.changed && !o.stopped && <span className="text-faint">—</span>}
                      </div>
                    </td>
                  </tr>
                ))}
                {patient.orders.length === 0 && (
                  <tr>
                    <td colSpan={5} className="px-5 py-8 text-center text-sm text-muted">オーダーはありません。</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          <div className="overflow-hidden rounded-xl border border-line bg-surface shadow-card">
            <div className="border-b border-line p-5 pb-4">
              <h2 className="text-sm font-bold uppercase tracking-wider text-brand-strong">MAR（与薬実施）</h2>
            </div>
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-line bg-canvas text-left text-xs text-muted">
                  <th className="px-5 py-2.5 font-semibold">薬剤</th>
                  <th className="px-5 py-2.5 font-semibold">予定</th>
                  <th className="px-5 py-2.5 font-semibold">実施</th>
                  <th className="px-5 py-2.5 font-semibold">実施者</th>
                  <th className="px-5 py-2.5 font-semibold">時刻</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {patient.mar.map((m, i) => (
                  <tr key={i}>
                    <td className="px-5 py-3 font-medium text-ink">{m.med}</td>
                    <td className="tabular px-5 py-3 text-muted">{m.due}</td>
                    <td className="px-5 py-3">
                      {m.given ? (
                        <span className="rounded-full bg-ok-soft px-2 py-0.5 text-[11px] font-bold text-ok">実施済み</span>
                      ) : (
                        <span className="rounded-full bg-warn-soft px-2 py-0.5 text-[11px] font-bold text-warn">未実施</span>
                      )}
                    </td>
                    <td className="px-5 py-3 text-muted">{m.by || "—"}</td>
                    <td className="tabular px-5 py-3 text-muted">{m.time || "—"}</td>
                  </tr>
                ))}
                {patient.mar.length === 0 && (
                  <tr>
                    <td colSpan={5} className="px-5 py-8 text-center text-sm text-muted">与薬実施記録はありません。</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ---- 申し送り ---- */}
      {tab === "handover" && (
        <div className="overflow-hidden rounded-xl border border-line bg-surface shadow-card">
          <div className="border-b border-line p-5 pb-4">
            <h2 className="text-sm font-bold uppercase tracking-wider text-brand-strong">申し送り・イベント</h2>
          </div>
          <ul className="divide-y divide-line">
            {patient.events.map((e, i) => (
              <li key={i} className="flex items-start gap-3 px-5 py-3.5">
                <span className="mt-0.5 shrink-0 rounded bg-canvas px-2 py-0.5 text-[11px] font-semibold text-muted">{e.source}</span>
                <div className="min-w-0">
                  <p className="text-sm text-ink">{e.text}</p>
                  <p className="mt-0.5 text-xs text-muted">{e.time} · {e.author}</p>
                </div>
              </li>
            ))}
            {patient.events.length === 0 && (
              <li className="px-5 py-8 text-center text-sm text-muted">申し送りはありません。</li>
            )}
          </ul>
        </div>
      )}
    </div>
  );
}
