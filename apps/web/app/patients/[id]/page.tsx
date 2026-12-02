import Link from "next/link";
import { PATIENTS } from "@/lib/fixtures";
import { prisma } from "@/lib/prisma";
import { buildBriefing, buildRecordDraft, buildSchedule } from "@/lib/engine-core";
import { getRole } from "@/lib/roles";
import CitationText from "@/components/CitationText";
import SignNote from "@/components/SignNote";

export const dynamic = "force-dynamic";

const STABILITY_LABEL: Record<string, string> = { stable: "安定", watch: "要注意", escalate: "要報告" };
const URGENCY_LABEL: Record<string, string> = { red: "今すぐ", amber: "回診時", green: "次回" };

export default async function PatientPage({ params }: { params: { id: string } }) {
  const ctx = PATIENTS.find((p) => p.patient.id === params.id);
  if (!ctx) return <main className="p-10">患者が見つかりません。</main>;

  const role = getRole();
  const briefing = buildBriefing(ctx);
  const schedule = buildSchedule(ctx);
  const draft = buildRecordDraft(ctx);
  const notes = await prisma.note.findMany({ where: { patientId: ctx.patient.id }, orderBy: { createdAt: "desc" }, include: { versions: true } });

  return (
    <main className="mx-auto max-w-4xl px-5 py-10">
      <header className="mb-8 flex items-start justify-between">
        <div>
          <Link href="/" className="text-xs text-muted underline underline-offset-4">← 一覧へ</Link>
          <h1 className="mt-2 text-2xl font-bold">{ctx.patient.name}</h1>
          <p className="mt-1 text-sm text-muted">
            {ctx.patient.age}歳 / {ctx.patient.sex === "F" ? "女性" : "男性"} ・ {ctx.patient.admit_reason} ・ 入院 {ctx.patient.days_since_admit} 日目
          </p>
        </div>
        <div className="flex items-center gap-2">
          {role ? <span className="rounded-full border border-accent/40 px-3 py-1 text-[11px] text-accent">{role}</span>
            : <Link href="/login" className="rounded-full border border-white/15 px-3 py-1 text-[11px] text-muted">ログイン</Link>}
          <span className="rounded-full border border-white/10 px-3 py-1 text-[11px] text-muted">合成データ</span>
        </div>
      </header>

      <section className="rounded-xl border border-white/10 bg-panel p-6">
        <div className="flex items-baseline justify-between">
          <h2 className="text-sm font-bold uppercase tracking-widest text-accent">Morning Brief</h2>
          <span className="text-sm font-bold">{STABILITY_LABEL[briefing.stability]}</span>
        </div>
        <p className="mt-3 text-base leading-relaxed">{briefing.summary}</p>

        {briefing.flags.length > 0 && (
          <ul className="mt-4 space-y-2">
            {briefing.flags.map((f) => (
              <li key={f.code} className="flex items-start gap-2 text-sm">
                <span className={`mt-0.5 h-2 w-2 shrink-0 rounded-full ${f.severity === "high" ? "bg-rose" : f.severity === "medium" ? "bg-accent" : "bg-muted"}`} />
                <span>
                  <b>{f.text}</b>
                  {f.citations.length > 0 && (
                    <span className="text-muted">
                      （<CitationText source={f.citations[0].source} snippet={f.citations[0].snippet} />）
                    </span>
                  )}
                </span>
              </li>
            ))}
          </ul>
        )}

        {briefing.questions.length > 0 && (
          <div className="mt-5 border-t border-white/10 pt-4">
            <p className="text-xs text-muted">Dr に聞くこと</p>
            <ul className="mt-2 space-y-1.5 text-sm">
              {briefing.questions.map((q, i) => (
                <li key={i}>
                  <span className="mr-2 rounded bg-white/10 px-1.5 py-0.5 text-[11px]">{URGENCY_LABEL[q.urgency]}</span>
                  {q.sbar.S}
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>

      <div className="mt-6 grid gap-6 md:grid-cols-2">
        <section className="rounded-xl border border-white/10 bg-panel p-6">
          <h2 className="text-sm font-bold uppercase tracking-widest text-accent">Today</h2>
          <ul className="mt-3 space-y-1.5 text-sm">
            {schedule.timeline.map((t, i) => (
              <li key={i} className="flex gap-3">
                <span className="w-20 shrink-0 tabular-nums text-muted">{t.start}–{t.end}</span>
                <span className={t.fixed ? "" : "text-muted"}>{t.task}</span>
                <span className="ml-auto text-xs text-muted">{t.owner}</span>
              </li>
            ))}
          </ul>
          {schedule.conflicts.map((c, i) => (
            <p key={i} className="mt-3 rounded bg-rose/10 px-3 py-2 text-xs text-rose">⚠ {c.text}</p>
          ))}
        </section>

        <section className="rounded-xl border border-white/10 bg-panel p-6">
          <h2 className="text-sm font-bold uppercase tracking-widest text-accent">Record Draft</h2>
          {(["S", "O", "A", "P"] as const).map((k) => (
            <div key={k} className="mt-3">
              <p className="text-xs font-bold text-muted">{k}</p>
              {draft.soap[k].length === 0 ? (
                <p className="mt-1 text-sm text-muted">（記載なし）</p>
              ) : (
                draft.soap[k].map((s, i) => (
                  <p key={i} className="mt-1 text-sm leading-relaxed">
                    {s.text}
                    {s.citations.length ? <span className="text-xs text-muted">（<CitationText source={s.citations[0].source} snippet={s.citations[0].snippet} />）</span> : null}
                  </p>
                ))
              )}
            </div>
          ))}
          {draft.gaps.length > 0 && (
            <div className="mt-4 border-t border-white/10 pt-3 text-xs text-rose">不足項目: {draft.gaps.join("、")}</div>
          )}
          {role && role !== "PT" && <SignNote patientId={ctx.patient.id} role={role} content={draft} />}
        </section>
      </div>

      {notes.length > 0 && (
        <section className="mt-6 rounded-xl border border-white/10 bg-panel p-6">
          <h2 className="text-sm font-bold uppercase tracking-widest text-accent">署名済み記録</h2>
          <ul className="mt-3 space-y-2 text-sm">
            {notes.map((n) => (
              <li key={n.id} className="flex items-center gap-3">
                <span className="w-40 shrink-0 tabular-nums text-muted">{new Date(n.createdAt).toLocaleString("ja-JP")}</span>
                <span>{n.signedBy}</span>
                <span className="ml-auto text-xs text-muted">版 {n.versions.length}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </main>
  );
}
