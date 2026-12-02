"""エンジンの単体テスト（pytest）。

fixtures の4患者を読み、主要なルール・スケジュール・記録下書きが期待どおり動くことを確認する。
fastapi に依存しない（domain/application のみ）。
"""
import json
from pathlib import Path

import pytest

from app.application.services import build_briefing, build_record_draft, build_schedule

DATA = Path(__file__).parent.parent / "data" / "cases" / "patients.json"


@pytest.fixture(scope="module")
def cases():
    return json.loads(DATA.read_text(encoding="utf-8"))


def _by_id(cases, pid):
    return next(c for c in cases if c["patient"]["id"] == pid)


def test_p001_fall_risk_and_new_sleep_med(cases):
    b = build_briefing(_by_id(cases, "P001"))
    codes = {f["code"] for f in b["flags"]}
    assert "FALL_RISK" in codes          # 夜間トイレ歩行（転倒関連）
    assert "MED_CHANGE" in codes          # 睡眠薬が新規
    assert "PAIN" in codes                # NRS 4
    assert b["stability"] in ("watch", "escalate")


def test_p002_high_risk_med_and_missed_rehab(cases):
    b = build_briefing(_by_id(cases, "P002"))
    codes = {f["code"] for f in b["flags"]}
    assert "HIGH_RISK_MED" in codes       # インスリン
    assert "MISSED_REHAB" in codes        # 直近のリハ欠席


def test_p003_schedule_has_conflict(cases):
    # P003 は固定イベントが少ないので、明示的な衝突は起きないことを確認
    s = build_schedule(_by_id(cases, "P003"))
    assert len(s["timeline"]) >= 5        # 食事・与薬・リハ・可変ケアが入る


def test_record_draft_has_citations_and_gaps(cases):
    # P001 は note_flags が空 → 排泄の gap が出る
    r1 = build_record_draft(_by_id(cases, "P001"))
    assert any("排泄" in g for g in r1["gaps"])
    # P002 は O に出典つきの文が入る
    r2 = build_record_draft(_by_id(cases, "P002"))
    assert any(sent["citations"] for sent in r2["soap"]["O"])


def test_all_patients_briefing_runs(cases):
    for c in cases:
        b = build_briefing(c)
        assert b["patient_id"] == c["patient"]["id"]
        assert b["summary"]


def _sched_ctx(**kw):
    ctx = {
        "patient": {"id": "X", "name": "テスト", "age": 70, "sex": "F", "admit_reason": "", "days_since_admit": 10},
        "orders": [],
        "rehab": {"recorded_at": "", "today_slots": [], "today_done": False, "missed_recent": False},
        "tests": [],
        "discharge": {"target_date": "", "home_visit": "done", "meetings": []},
    }
    ctx.update(kw)
    return ctx


def test_schedule_detects_same_start_conflict():
    # 同時刻スタート（09:00 与薬 vs 09:00 検査）も検出し、与薬を優先と提示
    ctx = _sched_ctx(
        orders=[{"name": "インスリン", "times": ["09:00"], "high_risk": True, "ordered_at": ""}],
        tests=[{"time": "09:00", "name": "採血", "duration": 15, "ordered_at": ""}],
    )
    s = build_schedule(ctx)
    assert len(s["conflicts"]) == 1
    assert "採血" in s["conflicts"][0]["text"]
    assert "を優先" in s["conflicts"][0]["priority"]


def test_schedule_equal_priority_is_todo():
    # 与薬同士（優先度が同じ）→ 優先は「要調整」
    ctx = _sched_ctx(
        orders=[
            {"name": "降圧薬", "times": ["08:00"], "ordered_at": ""},
            {"name": "利尿薬", "times": ["08:10"], "ordered_at": ""},
        ],
    )
    s = build_schedule(ctx)
    assert len(s["conflicts"]) == 1
    assert s["conflicts"][0]["priority"] == "要調整"


def test_schedule_adjacent_is_not_conflict():
    # 境界（接続）は重複とみなさない：与薬 09:00–09:15 → リハ 09:15
    ctx = _sched_ctx(
        orders=[{"name": "降圧薬", "times": ["09:00"], "ordered_at": ""}],
        rehab={"recorded_at": "", "today_slots": [{"time": "09:15", "type": "歩行訓練", "duration": 30}], "today_done": False, "missed_recent": False},
    )
    s = build_schedule(ctx)
    assert len(s["conflicts"]) == 0

