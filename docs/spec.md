# 仕様（第1スライス）

## 対象
回復期リハビリテーション病棟向け電子カルテの**参照実装（デモ）**。合成データのみ。

## エンジン（Python / FastAPI）

エンドポイント（すべて POST、入力は患者コンテキスト JSON）：

- `/v1/briefing` — 朝の要約・安定度・注意フラグ・Dr質問（根拠つき）
- `/v1/schedule` — 今日のタイムラインと衝突
- `/v1/record-draft` — SOAP 下書きと不足項目
- `/v1/health` — 死活

## ルール（決定論的）

- バイタル逸脱・疼痛・与薬変更・ハイリスク薬
- 転倒関連・拒否・家族・リハ欠席・退院調整
- 閾値は `facility_config` で上書き可能（現状は DEFAULTS）

## 要約
`TemplateSummarizer`（決定論的）で動作。LLM は `Summarizer` インターフェースで後から差し替え、事前生成でキャッシュする方針。

## Web（Next.js / TypeScript）

- 患者一覧（Prisma）
- 患者詳細（Morning Brief / Today / Record Draft）
- エンジンはサーバーサイドで HTTP 呼び出し。失敗時はフォールバック表示

## データ

- Prisma schema: Patient / Event / Vital / Order / MAR
- シード: `lib/fixtures.ts`（エンジンの `data/cases/patients.json` と同内容。後で一元化）

## 次にやること（未実装）

- 認証・ロール（看護師 / PT / 管理者）と監査ログ
- 出典の詳細表示（クリックで元の記述へ）
- 評価20例（欠落・捏造・衝突の採点）
- デモ動画・事例ページ
