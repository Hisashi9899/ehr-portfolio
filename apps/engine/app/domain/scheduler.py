"""今日のスケジュール編成（ルールベース・決定論的）。

固定イベント（与薬・食事・リハ枠・検査・面会）を先に置き、
可変ケア（バイタル・清潔・処置）を制約に従って挿入する。
組めない場合は Conflict として返し、理由を隠さない。
"""
from __future__ import annotations

from .facts import Citation, Conflict, ScheduleItem

# 固定タイムテーブル（施設設定で上書き可能）
MEAL_TIMES = {"朝食": "07:30", "昼食": "12:00", "夕食": "18:00"}


def _to_min(t: str) -> int:
    h, m = t.split(":")
    return int(h) * 60 + int(m)


def _fmt(minutes: int) -> str:
    return f"{minutes // 60:02d}:{minutes % 60:02d}"


def _cite(source: str, recorded_at: str, author: str, snippet: str) -> Citation:
    return Citation(source=source, recorded_at=recorded_at, author=author, snippet=snippet)


def build_schedule(ctx: dict) -> dict:
    """与薬・食事・リハ・検査・面会を配置し、可変ケアを挟む。"""
    items: list[ScheduleItem] = []
    conflicts: list[Conflict] = []

    # 固定: 与薬
    for o in ctx.get("orders") or []:
        for t in o.get("times") or []:
            items.append(ScheduleItem(
                start=t, end=_fmt(_to_min(t) + 15), task=f"{o.get('name')}（与薬）",
                owner="看護師",
                citations=[_cite("オーダー", o.get("ordered_at", ""), "医師", o.get("name", ""))],
            ))

    # 固定: 食事
    for name, t in MEAL_TIMES.items():
        items.append(ScheduleItem(start=t, end=_fmt(_to_min(t) + 30), task=name, owner="看護師"))

    # 固定: リハ
    for slot in (ctx.get("rehab") or {}).get("today_slots") or []:
        items.append(ScheduleItem(
            start=slot["time"], end=_fmt(_to_min(slot["time"]) + int(slot.get("duration", 30))),
            task=f"リハ（{slot.get('type', '')}）", owner="PT",
            citations=[_cite("リハパス", ctx.get("rehab", {}).get("recorded_at", ""), "PT", slot.get("type", ""))],
        ))

    # 固定: 検査・処置
    for t in ctx.get("tests") or []:
        items.append(ScheduleItem(
            start=t["time"], end=_fmt(_to_min(t["time"]) + int(t.get("duration", 60))),
            task=t.get("name", "検査"), owner="看護師",
            citations=[_cite("オーダー", t.get("ordered_at", ""), "医師", t.get("name", ""))],
        ))

    # 固定: 面会・面談
    for m in (ctx.get("discharge") or {}).get("meetings") or []:
        items.append(ScheduleItem(
            start=m["time"], end=_fmt(_to_min(m["time"]) + 60),
            task=m.get("name", "面談"), owner="看護師",
            citations=[_cite("退院支援", m.get("recorded_at", ""), "看護師", m.get("name", ""))],
        ))

    # 可変ケア（固定の前後を避けて挿入）
    care_tasks = [("バイタル測定", "看護師", 10), ("清潔ケア", "看護師", 20)]
    for name, owner, dur in care_tasks:
        placed = False
        for candidate in range(_to_min("08:00"), _to_min("20:00"), 15):
            end = candidate + dur
            if any(not (end <= _to_min(i.start) or candidate >= _to_min(i.end)) for i in items):
                continue
            items.append(ScheduleItem(start=_fmt(candidate), end=_fmt(end), task=name, owner=owner, fixed=False))
            placed = True
            break
        if not placed:
            conflicts.append(Conflict(text=f"{name} を配置できませんでした", items=[]))

    # 衝突検出（固定同士）
    fixed = sorted([i for i in items if i.fixed], key=lambda i: _to_min(i.start))
    for a, b in zip(fixed, fixed[1:]):
        if _to_min(a.start) < _to_min(b.start) and _to_min(b.start) < _to_min(a.end):
            conflicts.append(Conflict(
                text=f"{a.task}（{a.start}〜）と {b.task}（{b.start}〜）が重複",
                items=[(a.start, a.task), (b.start, b.task)],
            ))

    return {
        "timeline": sorted(
            [{"start": i.start, "end": i.end, "task": i.task, "owner": i.owner,
              "fixed": i.fixed, "note": i.note} for i in items],
            key=lambda i: (_to_min(i["start"]), i["task"]),
        ),
        "conflicts": [{"text": c.text, "items": c.items} for c in conflicts],
    }
