"""注意フラグと優先順位のルール（決定論的・説明可能）。

閾値や基準は facility_config で上書きできる。ここはデフォルト。
LLM は使わない。安全にかかわる判定はすべてルールで行う。
"""
from __future__ import annotations

from .facts import Citation, Flag

# ハイリスク薬（例示）。実際は施設の採用薬に合わせて設定する。
HIGH_RISK_MED = ("インスリン", "ワルファリン", "ヘパリン", "DOAC", "オピオイド", "向精神薬", "睡眠薬", "抗凝固")

DEFAULTS = {
    "sbp_high": 180,
    "sbp_low": 90,
    "hr_high": 120,
    "hr_low": 50,
    "spo2_low": 92,
    "temp_high": 38.0,
    "pain_threshold": 4,
    "rehab_miss_threshold": 1,  # 直近N日で欠席したら指摘
}


def _cite(source: str, recorded_at: str, author: str, snippet: str) -> Citation:
    return Citation(source=source, recorded_at=recorded_at, author=author, snippet=snippet)


def assess(ctx: dict) -> list[Flag]:
    """患者コンテキストからフラグを生成する。"""
    cfg = {**DEFAULTS, **(ctx.get("config") or {})}
    flags: list[Flag] = []

    # バイタル
    latest = (ctx.get("vitals") or [])[-1] if ctx.get("vitals") else None
    if latest:
        c = _cite("バイタル", latest.get("time", ""), "看護師", f"HR {latest.get('hr')} / SBP {latest.get('sbp')}")
        hr = latest.get("hr")
        sbp = latest.get("sbp")
        spo2 = latest.get("spo2")
        temp = latest.get("temp")
        if (hr is not None and (hr > cfg["hr_high"] or hr < cfg["hr_low"])) or \
           (sbp is not None and (sbp > cfg["sbp_high"] or sbp < cfg["sbp_low"])) or \
           (spo2 is not None and spo2 < cfg["spo2_low"]) or \
           (temp is not None and temp >= cfg["temp_high"]):
            flags.append(Flag("ABNORMAL_VITAL", "high",
                              "バイタルの逸脱（急変リスクを確認）", [c]))
        pain = latest.get("pain")
        if pain is not None and pain >= cfg["pain_threshold"]:
            flags.append(Flag("PAIN", "medium", f"疼痛あり（NRS {pain}）", [c]))

    # 与薬の変更
    for o in ctx.get("orders") or []:
        if o.get("new") or o.get("changed") or o.get("stopped"):
            c = _cite("オーダー", o.get("ordered_at", ""), "医師", f"{o.get('name')} {o.get('dose') or ''}")
            flags.append(Flag("MED_CHANGE", "medium",
                              f"与薬の変更: {o.get('name')}", [c]))
        if o.get("high_risk") or any(k in (o.get("name") or "") for k in HIGH_RISK_MED):
            c = _cite("オーダー", o.get("ordered_at", ""), "医師", o.get("name", ""))
            flags.append(Flag("HIGH_RISK_MED", "medium",
                              f"ハイリスク薬: {o.get('name')}", [c]))

    # 事象（申し送り・カルテ・リハパス由来）
    for e in ctx.get("events") or []:
        cat = e.get("category", "")
        c = _cite(e.get("source", "申し送り"), e.get("time", ""), e.get("author", ""), e.get("text", ""))
        if cat == "fall_related":
            flags.append(Flag("FALL_RISK", "high", e.get("text", "転倒関連事象"), [c]))
        elif cat == "refusal":
            flags.append(Flag("REFUSAL", "medium", e.get("text", "拒否"), [c]))
        elif cat == "family":
            flags.append(Flag("FAMILY", "low", e.get("text", "家族連絡"), [c]))

    # リハ
    rehab = ctx.get("rehab") or {}
    if rehab.get("missed_recent"):
        c = _cite("リハパス", rehab.get("recorded_at", ""), "PT", "直近のリハ欠席")
        flags.append(Flag("MISSED_REHAB", "medium", "直近のリハ欠席あり", [c]))

    # 退院
    discharge = ctx.get("discharge") or {}
    if discharge.get("home_visit") == "pending" and discharge.get("target_date"):
        c = _cite("退院支援", discharge.get("recorded_at", ""), "看護師", "自宅訪問未調整")
        flags.append(Flag("DISCHARGE_URGENCY", "medium",
                          f"退院目標 {discharge.get('target_date')} に対し自宅訪問が未調整", [c]))

    return flags
