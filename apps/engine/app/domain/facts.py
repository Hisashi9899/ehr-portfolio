"""ドメインモデル: 事実と来歴。

原則:
- すべての情報は `source_events` を出典として持ち、生成された文は `citations` で参照する。
- 根拠のない文は生成しない（テンプレート要約でも出典を必ず付ける）。
"""
from __future__ import annotations

from dataclasses import dataclass, field
from typing import Any


@dataclass(frozen=True)
class Citation:
    source: str       # 媒体名（オーダー / 申し送り / リハパス / カルテ / バイタル / 与薬）
    recorded_at: str  # 記録時刻
    author: str       # 記録者（ロール）
    snippet: str      # 元の記述の抜粋


@dataclass
class Fact:
    """統合された事実の1件。必ず出典を持つ。"""
    kind: str          # vital / med / event / rehab / discharge / test ...
    text: str          # 表示用の事実文
    at: str            # 事象時刻
    citations: list[Citation] = field(default_factory=list)


@dataclass
class Flag:
    code: str          # FALL_RISK / PAIN / MED_CHANGE / MISSED_REHAB / DISCHARGE_URGENCY / ABNORMAL_VITAL ...
    severity: str      # high / medium / low
    text: str
    citations: list[Citation] = field(default_factory=list)


@dataclass
class Question:
    urgency: str       # red / amber / green
    sbar: dict[str, str]
    citations: list[Citation] = field(default_factory=list)


@dataclass
class ScheduleItem:
    start: str
    end: str
    task: str
    owner: str         # 看護師 / PT / 助手 ...
    note: str = ""
    fixed: bool = True  # 固定予定か可変ケアか
    priority: int = 0   # 大きいほど優先（KIND_PRIORITY 参照）
    citations: list[Citation] = field(default_factory=list)


@dataclass
class Conflict:
    text: str
    items: list[tuple[str, str]]  # (start, task)
    priority: str = ""            # 優先すべき方（例: "与薬を優先"）。同等なら "要調整"
