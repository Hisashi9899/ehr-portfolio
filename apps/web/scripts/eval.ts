// 評価スクリプト: ルール・スケジュール・要約の品質を合成ケースで測る。
//   npx tsx scripts/eval.ts
//
// Suite A: ブリーフィングの注意フラグ（適合率・再現率）
// Suite B: スケジュールの重複（衝突）検出
// Suite C: 要約の忠実性（捏造・欠落の検出）
import { buildBriefing, buildSchedule, type PatientContext } from "../lib/engine-core";
import { templateSummarizer, summarize } from "../lib/llm";
import { PATIENTS } from "../lib/fixtures";

type Case = { name: string; ctx: PatientContext; expected: string[] };

// クリーンなベース（フラグが出ない状態）。変化だけを与えて評価する。
const clean = (): PatientContext => ({
  ...structuredClone(PATIENTS[3]),
  events: [],
  orders: [],
  mar: [],
  vitals: [{ time: "06:00", hr: 70, sbp: 128, temp: 36.6, spo2: 98, pain: 0 }],
  rehab: { recorded_at: "2027-01-05 07:00", today_slots: [], today_done: false, missed_recent: false },
  discharge: { target_date: "2027-02-01", home_visit: "done", meetings: [] },
  tests: [],
  note_flags: [],
});

const mk = (name: string, patch: Partial<PatientContext>, expected: string[]): Case => ({
  name,
  ctx: { ...clean(), ...patch },
  expected,
});

const ord = (
  name: string,
  times: string[],
  extra: Partial<PatientContext["orders"][number]> = {},
): PatientContext["orders"][number] => ({
  name,
  dose: "",
  times,
  route: "po",
  new: false,
  changed: false,
  stopped: false,
  high_risk: false,
  ordered_at: "2027-01-04 09:00",
  ...extra,
});

// ============================================================================
// Suite A: 注意フラグ
// ============================================================================
const EXTRA: Case[] = [
  mk("新規与薬", { orders: [ord("抗生剤", ["09:00"], { route: "iv", new: true })] }, ["MED_CHANGE"]),
  mk("与薬中止", { orders: [ord("利尿薬", ["08:00"], { stopped: true })] }, ["MED_CHANGE"]),
  mk("SpO2低下", { vitals: [{ time: "06:00", hr: 70, sbp: 128, temp: 36.6, spo2: 88, pain: 0 }] }, ["ABNORMAL_VITAL"]),
  mk("発熱", { vitals: [{ time: "06:00", hr: 70, sbp: 128, temp: 38.5, spo2: 98, pain: 0 }] }, ["ABNORMAL_VITAL"]),
  mk("低血圧", { vitals: [{ time: "06:00", hr: 70, sbp: 85, temp: 36.6, spo2: 98, pain: 0 }] }, ["ABNORMAL_VITAL"]),
  mk("転倒事象のみ", { events: [{ source: "申し送り", time: "夜間", author: "看護師", text: "ベッドから立ち上がり転倒しそうになった。", category: "fall_related" }] }, ["FALL_RISK"]),
  mk("家族連絡のみ", { events: [{ source: "カルテ", time: "昨日", author: "看護師", text: "家族から退院時期の問い合わせ。", category: "family" }] }, ["FAMILY"]),
  mk("拒否のみ", { events: [{ source: "リハパス", time: "昨日", author: "PT", text: "リハ拒否。", category: "refusal" }] }, ["REFUSAL"]),
  mk("退院調整済み（フラグなし）", {}, []),
  mk("症状のみ（フラグなし）", { events: [{ source: "カルテ", time: "朝", author: "看護師", text: "軽度のふらつき。", category: "symptom" }] }, []),
  mk("新規ハイリスク薬", { orders: [ord("インスリン", ["07:30"], { route: "sc", new: true, high_risk: true })] }, ["MED_CHANGE", "HIGH_RISK_MED"]),
  mk("与薬変更", { orders: [ord("降圧薬", ["08:00"], { changed: true })] }, ["MED_CHANGE"]),
  mk("頻脈", { vitals: [{ time: "06:00", hr: 132, sbp: 128, temp: 36.6, spo2: 98, pain: 0 }] }, ["ABNORMAL_VITAL"]),
  mk("疼痛のみ", { vitals: [{ time: "06:00", hr: 70, sbp: 128, temp: 36.6, spo2: 98, pain: 5 }] }, ["PAIN"]),
  mk("リハ欠席のみ", { rehab: { recorded_at: "2027-01-05 07:00", today_slots: [], today_done: false, missed_recent: true } }, ["MISSED_REHAB"]),
  mk("転倒＋ハイリスク薬", {
    orders: [ord("睡眠薬（ゾルピデム）", ["21:00"], { high_risk: true })],
    events: [{ source: "申し送り", time: "夜間", author: "看護師", text: "トイレ歩行でふらつき。", category: "fall_related" }],
  }, ["HIGH_RISK_MED", "FALL_RISK"]),
];

const FIXTURE_CASES: Case[] = PATIENTS.map((p) => ({
  name: p.patient.id,
  ctx: p,
  expected: {
    P001: ["PAIN", "MED_CHANGE", "HIGH_RISK_MED", "FALL_RISK", "DISCHARGE_URGENCY"],
    P002: ["HIGH_RISK_MED", "REFUSAL", "MISSED_REHAB", "DISCHARGE_URGENCY"],
    P003: ["MED_CHANGE", "DISCHARGE_URGENCY"],
    P004: ["FAMILY", "DISCHARGE_URGENCY"],
  }[p.patient.id] ?? [],
}));

function flagMetrics(c: Case) {
  const got = buildBriefing(c.ctx).flags.map((f) => f.code);
  const expected = new Set(c.expected);
  const gotSet = new Set(got);
  const tp = c.expected.filter((x) => gotSet.has(x)).length;
  const fp = got.filter((x) => !expected.has(x)).length;
  const fn = c.expected.filter((x) => !gotSet.has(x)).length;
  const precision = tp + fp === 0 ? 1 : tp / (tp + fp);
  const recall = tp + fn === 0 ? 1 : tp / (tp + fn);
  return { tp, fp, fn, precision, recall, got };
}

// ============================================================================
// Suite B: スケジュール重複検出
// ============================================================================
type SchedCase = { name: string; ctx: PatientContext; expectConflicts: number; expectText?: string; expectPriority?: string };

const sched = (name: string, ctx: PatientContext, expectConflicts: number, expectText?: string, expectPriority?: string): SchedCase => ({
  name, ctx, expectConflicts, expectText, expectPriority,
});

const SCHEDULE: SchedCase[] = [
  // 与薬（09:30–09:45）と検査（09:40–10:10）が重なる
  sched("与薬と検査が重複",
    { ...clean(), orders: [ord("抗生剤", ["09:30"], { route: "iv" })], tests: [{ time: "09:40", name: "胸部CT", duration: 30, ordered_at: "2027-01-04 14:00" }] },
    1, "胸部CT"),
  // リハ（13:00–13:30）と家族面談（13:10–）が重なる
  sched("リハと面談が重複",
    { ...clean(), rehab: { recorded_at: "2027-01-05 07:00", today_slots: [{ time: "13:00", type: "歩行訓練", duration: 30 }], today_done: false, missed_recent: false }, discharge: { target_date: "2027-02-01", home_visit: "done", meetings: [{ time: "13:10", name: "家族面談", recorded_at: "2027-01-04 11:00" }] } },
    1, "家族面談"),
  // 2つの与薬（08:00–08:15 と 08:10–08:25）が重なる。優先度が同じ→「要調整」
  sched("与薬同士が重複",
    { ...clean(), orders: [ord("降圧薬", ["08:00"]), ord("利尿薬", ["08:10"])] },
    1, "降圧薬", "要調整"),
  // 同時刻スタート（09:00 与薬 vs 09:00 検査）も検出し、与薬を優先と提示
  sched("同時刻スタートの重複",
    { ...clean(), orders: [ord("インスリン", ["09:00"], { route: "sc", high_risk: true })], tests: [{ time: "09:00", name: "採血", duration: 15, ordered_at: "2027-01-04 14:00" }] },
    1, "採血", "を優先"),
  // 境界（接続）は重複とみなさない：与薬 09:00–09:15 → リハ 09:15
  sched("境界は重複でない",
    { ...clean(), orders: [ord("降圧薬", ["09:00"])], rehab: { recorded_at: "2027-01-05 07:00", today_slots: [{ time: "09:15", type: "歩行訓練", duration: 30 }], today_done: false, missed_recent: false } },
    0),
  // 通常スケジュール（重複なし）かつ食事・可変ケアが配置される
  sched("重複なし（通常）",
    { ...clean(), orders: [ord("降圧薬", ["09:00"])], rehab: { recorded_at: "2027-01-05 07:00", today_slots: [{ time: "10:00", type: "歩行訓練", duration: 30 }], today_done: false, missed_recent: false }, tests: [{ time: "15:00", name: "採血", duration: 15, ordered_at: "2027-01-04 14:00" }] },
    0),
];

function scheduleMetrics(c: SchedCase) {
  const s = buildSchedule(c.ctx);
  const got = s.conflicts.length;
  const textOk = !c.expectText || s.conflicts.some((con) => con.text.includes(c.expectText!));
  const priorityOk = !c.expectPriority || s.conflicts.some((con) => con.priority.includes(c.expectPriority!));
  const hasMeals = ["朝食", "昼食", "夕食"].every((m) => s.timeline.some((i) => i.task === m));
  const hasCare = s.timeline.some((i) => i.task === "バイタル測定") && s.timeline.some((i) => i.task === "清潔ケア");
  const ok = got === c.expectConflicts && textOk && priorityOk && hasMeals && hasCare;
  return { got, expect: c.expectConflicts, textOk, priorityOk, hasMeals, hasCare, ok, conflicts: s.conflicts.map((x) => x.text) };
}

// ============================================================================
// Suite C: 要約の忠実性（捏造・欠落）
// ============================================================================
// 接続子・ラベル（要約に残る可能性のある、入力由来でない文字）
const CONNECTORS = new Set(["・", "、", "/", "／", " ", ":", "：", "。", ",", "，"]);

// 入力（facts/flags）を除去した後に残る文字列のうち、接続子でない文字を捏造とみなす
function fabricationChars(summary: string, facts: string[], flags: string[]): string[] {
  let s = summary;
  for (const a of [...facts, ...flags, "注意:", "特記事項なし。"]) s = s.split(a).join("");
  return [...s].filter((ch) => !CONNECTORS.has(ch));
}

type SumCase = { name: string; facts: string[]; flags: string[] };

const SUMMARY: SumCase[] = [
  { name: "要約は入力に忠実", facts: ["朝のバイタル HR 76 / SBP 138", "トイレ歩行2回"], flags: ["疼痛あり（NRS 4）", "与薬の変更: 睡眠薬"] },
  { name: "空入力は特記事項なし", facts: [], flags: [] },
  { name: "フラグ5件は先頭3件に制限", facts: ["朝のバイタル HR 76"], flags: ["A", "B", "C", "D", "E"] },
  { name: "事実5件は先頭4件に制限", facts: ["事実1", "事実2", "事実3", "事実4", "事実5"], flags: [] },
];

function summaryMetrics(c: SumCase) {
  const out = templateSummarizer.summarize(c.facts, c.flags);
  const fab = fabricationChars(out, c.facts, c.flags);
  // 欠落チェック: 含めるべき先頭の事実/フラグが出力に含まれるか
  const inclFacts = c.facts.slice(0, 4);
  const inclFlags = c.flags.slice(0, 3);
  const missingFacts = inclFacts.filter((f) => !out.includes(f));
  const missingFlags = inclFlags.filter((f) => !out.includes(f));
  const emptyOk = c.facts.length === 0 && c.flags.length === 0 ? out === "特記事項なし。" : true;
  return { out, fab, missingFacts, missingFlags, emptyOk };
}

// ============================================================================
// 実行
// ============================================================================
async function main() {
  let totalCases = 0;
  let totalFails = 0;

  // --- Suite A ---
  console.log("=== Suite A: 注意フラグ（適合率・再現率） ===");
  const ALL: Case[] = [...FIXTURE_CASES, ...EXTRA];
  let sumP = 0, sumR = 0, aFails = 0;
  for (const c of ALL) {
    const m = flagMetrics(c);
    sumP += m.precision; sumR += m.recall;
    if (m.fp || m.fn) { aFails++; console.log(`  ${c.name}\tP=${m.precision.toFixed(2)} R=${m.recall.toFixed(2)} miss=${m.fn} extra=${m.fp} got=${m.got.join(",")}`); }
  }
  totalCases += ALL.length; totalFails += aFails;
  console.log(`  cases=${ALL.length} failed=${aFails} avgP=${(sumP / ALL.length).toFixed(2)} avgR=${(sumR / ALL.length).toFixed(2)}`);

  // --- Suite B ---
  console.log("\n=== Suite B: スケジュール重複検出 ===");
  let bFails = 0;
  for (const c of SCHEDULE) {
    const m = scheduleMetrics(c);
    if (!m.ok) {
      bFails++;
      console.log(`  ${c.name}\tNG conflicts=${m.got} (expect ${m.expect}) textOk=${m.textOk} priorityOk=${m.priorityOk} meals=${m.hasMeals} care=${m.hasCare} ${m.conflicts.join(" | ")}`);
    }
  }
  totalCases += SCHEDULE.length; totalFails += bFails;
  console.log(`  cases=${SCHEDULE.length} failed=${bFails}`);

  // --- Suite C ---
  console.log("\n=== Suite C: 要約の忠実性 ===");
  let cFails = 0;
  for (const c of SUMMARY) {
    const m = summaryMetrics(c);
    const ok = m.fab.length === 0 && m.missingFacts.length === 0 && m.missingFlags.length === 0 && m.emptyOk;
    if (!ok) {
      cFails++;
      console.log(`  ${c.name}\tNG fabricate=[${m.fab.join("")}] missingFacts=[${m.missingFacts.join(" / ")}] missingFlags=[${m.missingFlags.join(" / ")}] emptyOk=${m.emptyOk} out="${m.out}"`);
    }
  }
  totalCases += SUMMARY.length; totalFails += cFails;
  console.log(`  cases=${SUMMARY.length} failed=${cFails}`);

  // --- LLM フォールバック（環境変数なし→テンプレート要約） ---
  console.log("\n=== Suite C2: summarize() フォールバック ===");
  const fb = await summarize(["朝のバイタル HR 76"], ["疼痛あり（NRS 4）"]);
  const expectFb = templateSummarizer.summarize(["朝のバイタル HR 76"], ["疼痛あり（NRS 4）"]);
  const fbOk = fb === expectFb;
  totalCases += 1;
  if (!fbOk) { totalFails++; console.log(`  fallback\tNG got="${fb}"`); }
  console.log(`  cases=1 failed=${fbOk ? 0 : 1}`);

  console.log(`\nTOTAL cases=${totalCases} failed=${totalFails}`);
  if (totalFails > 0) process.exit(1);
}

main();
