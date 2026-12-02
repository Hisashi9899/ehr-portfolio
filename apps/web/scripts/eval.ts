// 評価スクリプト: ルールの再現率・適合率を合成ケースで測る。
//   npx tsx scripts/eval.ts
import { buildBriefing, type PatientContext } from "../lib/engine-core";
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

const EXTRA: Case[] = [
  mk("新規与薬", { orders: [{ name: "抗生剤", dose: "1g", times: ["09:00"], route: "iv", new: true, changed: false, stopped: false, high_risk: false, ordered_at: "2027-01-04 09:00" }] }, ["MED_CHANGE"]),
  mk("与薬中止", { orders: [{ name: "利尿薬", dose: "20mg", times: ["08:00"], route: "po", new: false, changed: false, stopped: true, high_risk: false, ordered_at: "2027-01-04 09:00" }] }, ["MED_CHANGE"]),
  mk("SpO2低下", { vitals: [{ time: "06:00", hr: 70, sbp: 128, temp: 36.6, spo2: 88, pain: 0 }] }, ["ABNORMAL_VITAL"]),
  mk("発熱", { vitals: [{ time: "06:00", hr: 70, sbp: 128, temp: 38.5, spo2: 98, pain: 0 }] }, ["ABNORMAL_VITAL"]),
  mk("低血圧", { vitals: [{ time: "06:00", hr: 70, sbp: 85, temp: 36.6, spo2: 98, pain: 0 }] }, ["ABNORMAL_VITAL"]),
  mk("転倒事象のみ", { events: [{ source: "申し送り", time: "夜間", author: "看護師", text: "ベッドから立ち上がり転倒しそうになった。", category: "fall_related" }] }, ["FALL_RISK"]),
  mk("家族連絡のみ", { events: [{ source: "カルテ", time: "昨日", author: "看護師", text: "家族から退院時期の問い合わせ。", category: "family" }] }, ["FAMILY"]),
  mk("拒否のみ", { events: [{ source: "リハパス", time: "昨日", author: "PT", text: "リハ拒否。", category: "refusal" }] }, ["REFUSAL"]),
  mk("退院調整済み（フラグなし）", {}, []),
  mk("症状のみ（フラグなし）", { events: [{ source: "カルテ", time: "朝", author: "看護師", text: "軽度のふらつき。", category: "symptom" }] }, []),
  mk("新規ハイリスク薬", { orders: [{ name: "インスリン", dose: "4単位", times: ["07:30"], route: "sc", new: true, changed: false, stopped: false, high_risk: true, ordered_at: "2027-01-04 09:00" }] }, ["MED_CHANGE", "HIGH_RISK_MED"]),
  mk("与薬変更", { orders: [{ name: "降圧薬", dose: "5mg", times: ["08:00"], route: "po", new: false, changed: true, stopped: false, high_risk: false, ordered_at: "2027-01-04 09:00" }] }, ["MED_CHANGE"]),
  mk("頻脈", { vitals: [{ time: "06:00", hr: 132, sbp: 128, temp: 36.6, spo2: 98, pain: 0 }] }, ["ABNORMAL_VITAL"]),
  mk("疼痛のみ", { vitals: [{ time: "06:00", hr: 70, sbp: 128, temp: 36.6, spo2: 98, pain: 5 }] }, ["PAIN"]),
  mk("リハ欠席のみ", { rehab: { recorded_at: "2027-01-05 07:00", today_slots: [], today_done: false, missed_recent: true } }, ["MISSED_REHAB"]),
  mk("転倒＋ハイリスク薬", {
    orders: [{ name: "睡眠薬（ゾルピデム）", dose: "5mg", times: ["21:00"], route: "po", new: false, changed: false, stopped: false, high_risk: true, ordered_at: "2027-01-04 09:00" }],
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

const ALL: Case[] = [...FIXTURE_CASES, ...EXTRA];

function metrics(c: Case) {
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

let sumP = 0, sumR = 0, fails = 0;
console.log("case\tP\tR\tmiss\textra");
for (const c of ALL) {
  const m = metrics(c);
  sumP += m.precision; sumR += m.recall;
  if (m.fp || m.fn) fails++;
  console.log(`${c.name}\t${m.precision.toFixed(2)}\t${m.recall.toFixed(2)}\t${m.fn}\t${m.fp}`);
}
console.log(`\ncases: ${ALL.length}, failed: ${fails}, avg precision: ${(sumP / ALL.length).toFixed(2)}, avg recall: ${(sumR / ALL.length).toFixed(2)}`);
if (fails > 0) process.exit(1);
