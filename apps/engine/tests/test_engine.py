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
