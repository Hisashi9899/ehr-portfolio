"""要約アダプタ。

決定論的なテンプレート要約を提供する。LLM はこのインターフェースを満たす実装を後から差し替える。
実行時コストをゼロにしたいため、デモではこちらを使う。
"""
from __future__ import annotations

from typing import Protocol


class Summarizer(Protocol):
    def summarize(self, ctx: dict, facts: list[str], flags: list[str]) -> str:
        ...


class TemplateSummarizer:
    """出典付きの事実を短くつなぐ。根拠を保ったまま。"""

    def summarize(self, ctx: dict, facts: list[str], flags: list[str]) -> str:
        parts: list[str] = []
        if facts:
            parts.append("・".join(facts[:4]))
        if flags:
            parts.append("注意: " + "、".join(flags[:3]))
        return " / ".join(parts) if parts else "特記事項なし。"


class LLMSummarizer:
    """LLM による文章化（後で実装・事前生成してキャッシュ）。"""

    def __init__(self, model: str = "gemini-flash"):
        self.model = model

    def summarize(self, ctx: dict, facts: list[str], flags: list[str]) -> str:
        raise NotImplementedError("デモでは TemplateSummarizer を使用する")
