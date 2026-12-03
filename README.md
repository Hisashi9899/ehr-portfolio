# Rehab EHR — 回復期リハビリテーション病棟 デモ用電子カルテ

看護師10年の現場経験とエンジニアリングで、**朝の情報収集エンジン**と**看護記録の自動化エンジン**を搭載した、
回復期リハビリテーション病棟向け電子カルテの参照実装（合成データのみ）。

> これは「一例」です。全ての施設に最適な電子カルテは存在しない。
> 現場を見て、その施設の形に作るのが Neutron の伴走型オーダーメイドです。

- リポジトリ: https://github.com/Hisashi9899/ehr-portfolio
- デモ（公開）: https://ehr-portfolio-neutron7.vercel.app/

## 構成

```
ehr-portfolio/
├── apps/
│   ├── web/       # Next.js 14 + TypeScript + Prisma（UI / BFF / 認証 / CRUD）
│   └── engine/    # FastAPI + Python（事実抽出 / ルール / スケジュール / 記録下書き）
├── docs/          # 設計・仕様
├── infra/         # Caddy など本番向け
└── docker-compose.yml
```

## エンジン（Python）の責務

- 複数媒体の情報を統合し、**出典つき**で患者の朝の状況を要約
- 注意フラグと優先順位（ルールベース・説明可能）
- 今日のスケジュール生成と衝突検出
- 看護記録（SOAP）の下書き（根拠つき・不足項目つき）
- 評価（合成ケースで欠落・捏造・衝突を採点）

LLM は文章化のみに使い、**事前生成で実行時コストをゼロ**にする方針。現在は決定論的な
テンプレート要約（`adapters/summarizer.py`）で動作し、LLM は後から差し替え可能。

## 起動

```bash
# Web（ローカル確認・SQLite。DBサーバ不要）
cd apps/web
npm install
npx prisma db push && npm run db:seed   # DATABASE_URL=file:./prisma/dev.db（.env.local に設定済み）
npm run build && npm run start -- -p 3000

# エンジン（Python・参照実装 / オフライン評価）
cd apps/engine
python3 -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt          # 実行に必要な依存
# テストも回す場合:
pip install -r requirements-dev.txt      # 実行依存 + pytest
pytest -q
uvicorn app.main:app --reload --port 8000
```

## デプロイ（Vercel + Neon）

Web は Next.js 単体で動く（エンジンは TypeScript 版 `lib/engine-core.ts` が正）。

1. **本番は Postgres**：`prisma/schema.prisma` の `provider` を `sqlite` → `postgresql` に戻す
2. GitHub に push し、Vercel で `apps/web` を import（Root Directory を `apps/web` に）
3. Neon で Postgres を作成し、接続文字列を Vercel の環境変数 `DATABASE_URL` に
4. `npx prisma db push && npm run db:seed`（ローカルから DATABASE_URL を指定して1回）
5. ビルド時に `prisma generate && next build`（`vercel.json` / `postinstall`）
6. `/login` でロール選択（看護師 / PT / 管理者）

> ローカル確認用に SQLite にしています（`times` と `content` は文字列に簡略化）。
> 本番の Postgres では `String[]` / `Json` に戻せます。

## ロールと監査

- `/login` でロール選択（Cookie `demo_role`）
- 記録の署名は `/api/sign` が `AuditLog` と `Note`（版付き）を書き込む
- `/audit` で監査ログ一覧を表示
- 認証はデモ用の簡易実装。本番では NextAuth 等に置き換える

## 評価

```bash
cd apps/web && npm run eval   # ルール・スケジュール重複・要約忠実性（31ケース）
```

## 注意

- 合成データのみ。実在の患者・施設は含まない
- 医療機器プログラムには該当しない。診断・投与・請求の判断は行わない
