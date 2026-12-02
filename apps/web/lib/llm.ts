// LLM 要約アダプタ。
// デモは決定論的なテンプレート要約を使う（無料・実行時コストゼロ）。
// 本番で LLM を使う場合は LLM_API_KEY / LLM_API_URL を設定し、
// 出力を事前生成してキャッシュする方針（実行時コストを抑える）。

export type Summarizer = {
  summarize: (facts: string[], flags: string[]) => string;
};

export const templateSummarizer: Summarizer = {
  summarize: (facts, flags) => {
    const parts: string[] = [];
    if (facts.length) parts.push(facts.slice(0, 4).join("・"));
    if (flags.length) parts.push(`注意: ${flags.slice(0, 3).join("、")}`);
    return parts.join(" / ") || "特記事項なし。";
  },
};

export async function summarize(facts: string[], flags: string[]): Promise<string> {
  const url = process.env.LLM_API_URL;
  const key = process.env.LLM_API_KEY;
  if (!url || !key) return templateSummarizer.summarize(facts, flags);

  try {
    const res = await fetch(url, {
      method: "POST",
      headers: { "content-type": "application/json", authorization: `Bearer ${key}` },
      body: JSON.stringify({
        model: process.env.LLM_MODEL ?? "gpt-4o-mini",
        messages: [
          { role: "system", content: "あなたは看護師向けの要約を書くアシスタントです。事実のみを根拠とともに簡潔にまとめ、捏造しないでください。" },
          { role: "user", content: `事実: ${facts.join(" / ")}\n注意: ${flags.join(" / ")}` },
        ],
      }),
    });
    if (!res.ok) return templateSummarizer.summarize(facts, flags);
    const data = await res.json();
    return data?.choices?.[0]?.message?.content ?? templateSummarizer.summarize(facts, flags);
  } catch {
    return templateSummarizer.summarize(facts, flags);
  }
}
