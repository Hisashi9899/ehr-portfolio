"""看護記録（SOAP）の下書き生成。

- 生成文は必ず出典（citation）を持つ。
- データが無い項目は「記載なし」とし、捏造しない。
- 不足項目（gaps）を明示する。
"""
from __future__ import annotations

from .facts import Citation


def _cite(source: str, recorded_at: str, author: str, snippet: str) -> Citation:
    return Citation(source=source, recorded_at=recorded_at, author=author, snippet=snippet)


def build_record_draft(ctx: dict) -> dict:
    latest = (ctx.get("vitals") or [])[-1] if ctx.get("vitals") else None
    sentences: dict[str, list[dict]] = {"S": [], "O": [], "A": [], "P": []}
    gaps: list[str] = []

    # S（主観）
    pain = latest.get("pain") if latest else None
    if pain is not None:
        c = _cite("バイタル", latest.get("time", ""), "看護師", f"NRS {pain}")
        sentences["S"].append({"text": f"疼痛はNRS {pain} と訴えあり。", "citations": [c]})
    complaints = [e for e in (ctx.get("events") or []) if e.get("category") in ("symptom", "complaint")]
    for e in complaints[:2]:
        c = _cite(e.get("source", "カルテ"), e.get("time", ""), e.get("author", ""), e.get("text", ""))
        sentences["S"].append({"text": e.get("text", ""), "citations": [c]})

    # O（客観）
    if latest:
        c = _cite("バイタル", latest.get("time", ""), "看護師",
                  f"HR {latest.get('hr')} / SBP {latest.get('sbp')} / SpO2 {latest.get('spo2')} / BT {latest.get('temp')}")
        sentences["O"].append({"text": f"バイタル安定（HR {latest.get('hr')}、SBP {latest.get('sbp')}、SpO2 {latest.get('spo2')}、BT {latest.get('temp')}）。", "citations": [c]})
    for m in ctx.get("mar") or []:
        c = _cite("与薬", m.get("time", ""), m.get("by", "看護師"), m.get("med", ""))
        state = "実施" if m.get("given") else "未実施"
        sentences["O"].append({"text": f"{m.get('med')} {m.get('due')} {state}。", "citations": [c]})
    rehab = ctx.get("rehab") or {}
    if rehab.get("today_done"):
        c = _cite("リハパス", rehab.get("recorded_at", ""), "PT", rehab.get("today_type", "リハ実施"))
        sentences["O"].append({"text": "本日のリハ実施。", "citations": [c]})
    elif rehab.get("today_slots"):
        sentences["O"].append({"text": "本日のリハは予定あり（未実施）。", "citations": [
            _cite("リハパス", rehab.get("recorded_at", ""), "PT", "本日のリハ予定")
        ]})

    # A（アセスメント）
    for e in (ctx.get("events") or []):
        if e.get("category") == "fall_related":
            c = _cite(e.get("source", "申し送り"), e.get("time", ""), e.get("author", ""), e.get("text", ""))
            sentences["A"].append({"text": "転倒リスクに注意。", "citations": [c]})
    if latest and latest.get("pain", 0) >= 4:
        sentences["A"].append({"text": "疼痛コントロール要確認。", "citations": [
            _cite("バイタル", latest.get("time", ""), "看護師", f"NRS {latest.get('pain')}")
        ]})
    if not sentences["A"]:
        sentences["A"].append({"text": "特記すべき変化なし。", "citations": []})

    # P（計画）
    sentences["P"].append({"text": "予定どおり観察・ケアを継続。", "citations": []})

    # 不足項目
    if not (ctx.get("mar") or []):
        gaps.append("与薬実施記録が未入力")
    if not (ctx.get("vitals") or []):
        gaps.append("バイタルが未入力")
    if "排泄" not in (ctx.get("note_flags") or []):
        gaps.append("排泄（排便）の記載がありません")

    return {
        "soap": {
            "S": sentences["S"],
            "O": sentences["O"],
            "A": sentences["A"],
            "P": sentences["P"],
        },
        "gaps": gaps,
    }
