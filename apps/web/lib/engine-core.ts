// エンジン・コア（TypeScript版）。
// Python（apps/engine）と同一の契約。無料Vercelで動かすため、ここを正とする。
// ルールは決定論的。要約は TemplateSummarizer（LLMは lib/llm.ts で差し替え可能）。

export type Citation = {
  source: string;
  recorded_at: string;
  author: string;
  snippet: string;
};

export type Flag = {
  code: string;
  severity: "high" | "medium" | "low";
  text: string;
  citations: Citation[];
};

export type PatientContext = {
  patient: { id: string; name: string; age: number; sex: string; admit_reason: string; days_since_admit: number };
  today: string;
  vitals: { time: string; hr: number; sbp: number; temp: number; spo2: number; pain: number }[];
  orders: { name: string; dose: string; times: string[]; route: string; new: boolean; changed: boolean; stopped: boolean; high_risk: boolean; ordered_at: string }[];
  mar: { med: string; due: string; given: boolean; by: string; time: string }[];
  events: { source: string; time: string; author: string; text: string; category: string }[];
  rehab: { recorded_at: string; today_slots: { time: string; type: string; duration: number }[]; today_done: boolean; missed_recent: boolean };
  discharge: { target_date: string; home_visit: string; meetings: { time: string; name: string; recorded_at: string }[] };
  tests: { time: string; name: string; duration: number; ordered_at: string }[];
  note_flags: string[];
};

const HIGH_RISK_MED = ["インスリン", "ワルファリン", "ヘパリン", "DOAC", "オピオイド", "向精神薬", "睡眠薬", "抗凝固"];

const DEFAULTS = {
  sbp_high: 180, sbp_low: 90, hr_high: 120, hr_low: 50,
  spo2_low: 92, temp_high: 38.0, pain_threshold: 4,
};

function cite(source: string, recorded_at: string, author: string, snippet: string): Citation {
  return { source, recorded_at, author, snippet };
}

export function assess(ctx: PatientContext): Flag[] {
  const flags: Flag[] = [];
  const latest = ctx.vitals.length ? ctx.vitals[ctx.vitals.length - 1] : undefined;

  if (latest) {
    const c = cite("バイタル", latest.time, "看護師", `HR ${latest.hr} / SBP ${latest.sbp}`);
    const abnormal =
      latest.hr > DEFAULTS.hr_high || latest.hr < DEFAULTS.hr_low ||
      latest.sbp > DEFAULTS.sbp_high || latest.sbp < DEFAULTS.sbp_low ||
      latest.spo2 < DEFAULTS.spo2_low || latest.temp >= DEFAULTS.temp_high;
    if (abnormal) flags.push({ code: "ABNORMAL_VITAL", severity: "high", text: "バイタルの逸脱（急変リスクを確認）", citations: [c] });
    if (latest.pain >= DEFAULTS.pain_threshold) flags.push({ code: "PAIN", severity: "medium", text: `疼痛あり（NRS ${latest.pain}）`, citations: [c] });
  }

  for (const o of ctx.orders) {
    if (o.new || o.changed || o.stopped) {
      flags.push({ code: "MED_CHANGE", severity: "medium", text: `与薬の変更: ${o.name}`, citations: [cite("オーダー", o.ordered_at, "医師", `${o.name} ${o.dose || ""}`)] });
    }
    if (o.high_risk || HIGH_RISK_MED.some((k) => (o.name || "").includes(k))) {
      flags.push({ code: "HIGH_RISK_MED", severity: "medium", text: `ハイリスク薬: ${o.name}`, citations: [cite("オーダー", o.ordered_at, "医師", o.name)] });
    }
  }

  for (const e of ctx.events) {
    const c = cite(e.source, e.time, e.author, e.text);
    if (e.category === "fall_related") flags.push({ code: "FALL_RISK", severity: "high", text: e.text, citations: [c] });
    else if (e.category === "refusal") flags.push({ code: "REFUSAL", severity: "medium", text: e.text, citations: [c] });
    else if (e.category === "family") flags.push({ code: "FAMILY", severity: "low", text: e.text, citations: [c] });
  }

  if (ctx.rehab.missed_recent) {
    flags.push({ code: "MISSED_REHAB", severity: "medium", text: "直近のリハ欠席あり", citations: [cite("リハパス", ctx.rehab.recorded_at, "PT", "直近のリハ欠席")] });
  }

  if (ctx.discharge.home_visit === "pending" && ctx.discharge.target_date) {
    flags.push({ code: "DISCHARGE_URGENCY", severity: "medium", text: `退院目標 ${ctx.discharge.target_date} に対し自宅訪問が未調整`, citations: [cite("退院支援", "", "看護師", "自宅訪問未調整")] });
  }

  return flags;
}

export function stability(flags: Flag[]): "stable" | "watch" | "escalate" {
  if (flags.some((f) => f.severity === "high")) return "escalate";
  if (flags.some((f) => f.severity === "medium")) return "watch";
  return "stable";
}

export function buildBriefing(ctx: PatientContext) {
  const flags = assess(ctx);
  const facts: string[] = [];
  const latest = ctx.vitals.length ? ctx.vitals[ctx.vitals.length - 1] : undefined;
  if (latest) facts.push(`朝のバイタル HR ${latest.hr} / SBP ${latest.sbp} / SpO2 ${latest.spo2}`);
  for (const e of ctx.events.slice(0, 2)) facts.push(e.text);
  if (ctx.rehab.today_slots.length) facts.push("本日のリハ予定あり");

  const summary = [
    facts.slice(0, 4).join("・"),
    flags.length ? `注意: ${flags.slice(0, 3).map((f) => f.text).join("、")}` : "",
  ].filter(Boolean).join(" / ") || "特記事項なし。";

  return {
    patient_id: ctx.patient.id,
    stability: stability(flags),
    summary,
    facts: facts.map((text) => ({ text, citations: [] })),
    flags,
    questions: flags.map((f) => ({
      urgency: f.severity === "high" ? "red" : f.severity === "medium" ? "amber" : "green",
      sbar: { S: f.text, B: "朝のブリーフィングでの検出", A: "回診時に確認を推奨", R: "指示確認をお願いします" },
      citations: f.citations,
    })),
  };
}

const MEAL_TIMES: Record<string, string> = { 朝食: "07:30", 昼食: "12:00", 夕食: "18:00" };

function toMin(t: string) { const [h, m] = t.split(":").map(Number); return h * 60 + m; }
function fmt(min: number) { return `${String(Math.floor(min / 60)).padStart(2, "0")}:${String(min % 60).padStart(2, "0")}`; }

type ScheduleKind = "meal" | "med" | "rehab" | "test" | "meeting" | "care";

type ScheduleItem = {
  start: string;
  end: string;
  task: string;
  owner: string;
  fixed: boolean;
  note: string;
  kind: ScheduleKind;
  priority: number;
};

export type ScheduleConflict = {
  text: string;
  items: [string, string][];
  priority: string; // 優先すべき方（例: "与薬を優先"）。同等なら "要調整"
};

// 現場の優先順位（大きいほど優先）。食事・与薬は動かせず、可変ケアが最も動かせる。
const KIND_PRIORITY: Record<ScheduleKind, number> = {
  meal: 100,
  med: 90,
  test: 70,
  rehab: 60,
  meeting: 50,
  care: 10,
};

export function buildSchedule(ctx: PatientContext) {
  const items: ScheduleItem[] = [];
  const conflicts: ScheduleConflict[] = [];

  for (const o of ctx.orders) {
    for (const t of o.times) {
      items.push({
        start: t, end: fmt(toMin(t) + 15), task: `${o.name}（与薬）`, owner: "看護師", fixed: true, note: "",
        kind: "med", priority: KIND_PRIORITY.med + (o.high_risk ? 10 : 0),
      });
    }
  }
  for (const [name, t] of Object.entries(MEAL_TIMES)) {
    items.push({ start: t, end: fmt(toMin(t) + 30), task: name, owner: "看護師", fixed: true, note: "", kind: "meal", priority: KIND_PRIORITY.meal });
  }
  for (const slot of ctx.rehab.today_slots) {
    items.push({
      start: slot.time, end: fmt(toMin(slot.time) + slot.duration), task: `リハ（${slot.type}）`, owner: "PT", fixed: true, note: "",
      kind: "rehab", priority: KIND_PRIORITY.rehab,
    });
  }
  for (const t of ctx.tests) {
    items.push({
      start: t.time, end: fmt(toMin(t.time) + t.duration), task: t.name, owner: "看護師", fixed: true, note: "",
      kind: "test", priority: KIND_PRIORITY.test,
    });
  }
  for (const m of ctx.discharge.meetings) {
    items.push({
      start: m.time, end: fmt(toMin(m.time) + 60), task: m.name, owner: "看護師", fixed: true, note: "",
      kind: "meeting", priority: KIND_PRIORITY.meeting,
    });
  }

  for (const [name, owner, dur] of [["バイタル測定", "看護師", 10], ["清潔ケア", "看護師", 20]] as const) {
    let placed = false;
    for (let candidate = toMin("08:00"); candidate <= toMin("20:00"); candidate += 15) {
      const end = candidate + dur;
      const clash = items.some((i) => !(end <= toMin(i.start) || candidate >= toMin(i.end)));
      if (!clash) {
        items.push({ start: fmt(candidate), end: fmt(end), task: name, owner, fixed: false, note: "", kind: "care", priority: KIND_PRIORITY.care });
        placed = true;
        break;
      }
    }
    if (!placed) conflicts.push({ text: `${name} を配置できませんでした`, items: [], priority: "" });
  }

  // 固定項目の「全ペア」で重複を検出（同時刻スタートも検出）。優先順位つき。
  const fixed = items.filter((i) => i.fixed);
  for (let i = 0; i < fixed.length; i++) {
    for (let j = i + 1; j < fixed.length; j++) {
      const a = fixed[i], b = fixed[j];
      const aS = toMin(a.start), aE = toMin(a.end), bS = toMin(b.start), bE = toMin(b.end);
      if (aS < bE && bS < aE) {
        const priority =
          a.priority === b.priority ? "要調整"
          : a.priority > b.priority ? `${a.task}を優先`
          : `${b.task}を優先`;
        conflicts.push({
          text: `${a.task}（${a.start}〜）と ${b.task}（${b.start}〜）が重複（${priority}）`,
          items: [[a.start, a.task], [b.start, b.task]],
          priority,
        });
      }
    }
  }

  // 時刻順（同時刻は優先度順）に整列
  conflicts.sort((x, y) => {
    const tx = x.items.length ? toMin(x.items[0][0]) : 99 * 60 + 99;
    const ty = y.items.length ? toMin(y.items[0][0]) : 99 * 60 + 99;
    return tx - ty || x.text.localeCompare(y.text);
  });

  return {
    timeline: items.slice().sort((a, b) => toMin(a.start) - toMin(b.start) || b.priority - a.priority || a.task.localeCompare(b.task)),
    conflicts,
  };
}

export function buildRecordDraft(ctx: PatientContext) {
  const latest = ctx.vitals.length ? ctx.vitals[ctx.vitals.length - 1] : undefined;
  const soap: Record<"S" | "O" | "A" | "P", { text: string; citations: Citation[] }[]> = { S: [], O: [], A: [], P: [] };
  const gaps: string[] = [];

  if (latest && latest.pain != null) {
    soap.S.push({ text: `疼痛はNRS ${latest.pain} と訴えあり。`, citations: [cite("バイタル", latest.time, "看護師", `NRS ${latest.pain}`)] });
  }
  for (const e of ctx.events.filter((e) => e.category === "symptom" || e.category === "complaint").slice(0, 2)) {
    soap.S.push({ text: e.text, citations: [cite(e.source, e.time, e.author, e.text)] });
  }

  if (latest) {
    soap.O.push({ text: `バイタル安定（HR ${latest.hr}、SBP ${latest.sbp}、SpO2 ${latest.spo2}、BT ${latest.temp}）。`, citations: [cite("バイタル", latest.time, "看護師", `HR ${latest.hr} / SBP ${latest.sbp}`)] });
  }
  for (const m of ctx.mar) {
    soap.O.push({ text: `${m.med} ${m.due} ${m.given ? "実施" : "未実施"}。`, citations: [cite("与薬", m.time, m.by || "看護師", m.med)] });
  }
  if (ctx.rehab.today_done) soap.O.push({ text: "本日のリハ実施。", citations: [cite("リハパス", ctx.rehab.recorded_at, "PT", "リハ実施")] });
  else if (ctx.rehab.today_slots.length) soap.O.push({ text: "本日のリハは予定あり（未実施）。", citations: [cite("リハパス", ctx.rehab.recorded_at, "PT", "本日のリハ予定")] });

  for (const e of ctx.events.filter((e) => e.category === "fall_related")) {
    soap.A.push({ text: "転倒リスクに注意。", citations: [cite(e.source, e.time, e.author, e.text)] });
  }
  if (latest && latest.pain >= 4) soap.A.push({ text: "疼痛コントロール要確認。", citations: [cite("バイタル", latest.time, "看護師", `NRS ${latest.pain}`)] });
  if (!soap.A.length) soap.A.push({ text: "特記すべき変化なし。", citations: [] });

  soap.P.push({ text: "予定どおり観察・ケアを継続。", citations: [] });

  if (!ctx.mar.length) gaps.push("与薬実施記録が未入力");
  if (!ctx.vitals.length) gaps.push("バイタルが未入力");
  if (!ctx.note_flags.includes("排泄")) gaps.push("排泄（排便）の記載がありません");

  return { soap, gaps };
}
