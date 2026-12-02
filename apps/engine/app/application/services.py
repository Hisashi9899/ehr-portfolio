"""ユースケース: 朝のブリーフィング / スケジュール / 記録下書き。

ルール（ドメイン）を呼び、要約アダプタで文章化し、API が返す dict に整える。
"""
from __future__ import annotations

from ..adapters.summary import TemplateSummarizer
from ..domain import record, rules, scheduler
from ..domain.facts import Flag, Question


def _serialize_citations(citations) -> list[dict]:
    return [{"source": c.source, "recorded_at": c.recorded_at, "author": c.author, "snippet": c.snippet} for c in citations]


def _stability(flags: list[Flag]) -> str:
    if any(f.severity == "high" for f in flags):
        return "escalate"
    if any(f.severity == "medium" for f in flags):
        return "watch"
    return "stable"


def _questions(flags: list[Flag]) -> list[Question]:
    out: list[Question] = []
    for f in flags:
        urgency = {"high": "red", "medium": "amber", "low": "green"}.get(f.severity, "green")
        out.append(Question(
            urgency=urgency,
            sbar={"S": f.text, "B": "朝のブリーフィングでの検出", "A": "回診時に確認を推奨", "R": "指示確認をお願いします"},
            citations=f.citations,
        ))
    return out


def build_briefing(ctx: dict) -> dict:
    flags = rules.assess(ctx)

    # 出典つきの事実文
    facts: list[str] = []
    latest = (ctx.get("vitals") or [])[-1] if ctx.get("vitals") else None
    if latest:
        facts.append(f"朝のバイタル HR {latest.get('hr')} / SBP {latest.get('sbp')} / SpO2 {latest.get('spo2')}")
    for e in (ctx.get("events") or [])[:2]:
        facts.append(e.get("text", ""))
    rehab = ctx.get("rehab") or {}
    if rehab.get("today_slots"):
        facts.append("本日のリハ予定あり")

    summarizer = TemplateSummarizer()
    summary = summarizer.summarize(ctx, facts, [f.text for f in flags])

    questions = _questions(flags)

    return {
        "patient_id": ctx.get("patient", {}).get("id"),
        "stability": _stability(flags),
        "summary": summary,
        "facts": [{"text": t, "citations": []} for t in facts],
        "flags": [{"code": f.code, "severity": f.severity, "text": f.text, "citations": _serialize_citations(f.citations)} for f in flags],
        "questions": [{"urgency": q.urgency, "sbar": q.sbar, "citations": _serialize_citations(q.citations)} for q in questions],
    }


def build_schedule(ctx: dict) -> dict:
    return scheduler.build_schedule(ctx)


def build_record_draft(ctx: dict) -> dict:
    return record.build_record_draft(ctx)
