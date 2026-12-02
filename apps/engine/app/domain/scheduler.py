"""今日のスケジュール編成（ルールベース・決定論的）。

固定イベント（与薬・食事・リハ枠・検査・面会）を先に置き、
可変ケア（バイタル・清潔・処置）を制約に従って挿入する。
組めない場合は Conflict として返し、理由を隠さない。
"""
from __future__ import annotations

import itertools

from .facts import Citation, Conflict, ScheduleItem

# 固定タイムテーブル（施設設定で上書き可能）
MEAL_TIMES = {"朝食": "07:30", "昼食": "12:00", "夕食": "18:00"}

# 現場の優先順位（大きいほど優先）。食事・与薬は動かせず、可変ケアが最も動かせる。
KIND_PRIORITY = {"meal": 100, "med": 90, "test": 70, "rehab": 60, "meeting": 50, "care": 10}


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
                priority=KIND_PRIORITY["med"] + (10 if o.get("high_risk") else 0),
                citations=[_cite("オーダー", o.get("ordered_at", ""), "医師", o.get("name", ""))],
            ))

    # 固定: 食事
    for name, t in MEAL_TIMES.items():
        items.append(ScheduleItem(start=t, end=_fmt(_to_min(t) + 30), task=name, owner="看護師", priority=KIND_PRIORITY["meal"]))

    # 固定: リハ
    for slot in (ctx.get("rehab") or {}).get("today_slots") or []:
        items.append(ScheduleItem(
            start=slot["time"], end=_fmt(_to_min(slot["time"]) + int(slot.get("duration", 30))),
            task=f"リハ（{slot.get('type', '')}）", owner="PT",
            priority=KIND_PRIORITY["rehab"],
            citations=[_cite("リハパス", ctx.get("rehab", {}).get("recorded_at", ""), "PT", slot.get("type", ""))],
        ))

    # 固定: 検査・処置
    for t in ctx.get("tests") or []:
        items.append(ScheduleItem(
            start=t["time"], end=_fmt(_to_min(t["time"]) + int(t.get("duration", 60))),
            task=t.get("name", "検査"), owner="看護師",
            priority=KIND_PRIORITY["test"],
            citations=[_cite("オーダー", t.get("ordered_at", ""), "医師", t.get("name", ""))],
        ))

    # 固定: 面会・面談
    for m in (ctx.get("discharge") or {}).get("meetings") or []:
        items.append(ScheduleItem(
            start=m["time"], end=_fmt(_to_min(m["time"]) + 60),
            task=m.get("name", "面談"), owner="看護師",
            priority=KIND_PRIORITY["meeting"],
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
            items.append(ScheduleItem(start=_fmt(candidate), end=_fmt(end), task=name, owner=owner, fixed=False, priority=KIND_PRIORITY["care"]))
            placed = True
            break
        if not placed:
            conflicts.append(Conflict(text=f"{name} を配置できませんでした", items=[]))

    # 衝突検出（固定同士の「全ペア」で重複を検出。同時刻スタートも検出）
    fixed = [i for i in items if i.fixed]
    for a, b in itertools.combinations(fixed, 2):
        a_s, a_e = _to_min(a.start), _to_min(a.end)
        b_s, b_e = _to_min(b.start), _to_min(b.end)
        if a_s < b_e and b_s < a_e:
            if a.priority == b.priority:
                priority = "要調整"
            elif a.priority > b.priority:
                priority = f"{a.task}を優先"
            else:
                priority = f"{b.task}を優先"
            conflicts.append(Conflict(
                text=f"{a.task}（{a.start}〜）と {b.task}（{b.start}〜）が重複（{priority}）",
                items=[(a.start, a.task), (b.start, b.task)],
                priority=priority,
            ))

    # 時刻順（同時刻は優先度順）に整列
    def _conf_key(c: Conflict):
        return (_to_min(c.items[0][0]) if c.items else 99 * 60 + 99, c.text)

    conflicts.sort(key=_conf_key)

    return {
        "timeline": sorted(
            [{"start": i.start, "end": i.end, "task": i.task, "owner": i.owner,
              "fixed": i.fixed, "note": i.note, "priority": i.priority} for i in items],
            key=lambda i: (_to_min(i["start"]), -i["priority"], i["task"]),
        ),
        "conflicts": [{"text": c.text, "items": c.items, "priority": c.priority} for c in conflicts],
    }
