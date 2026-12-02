// 合成データ（デモ用）。実在の人物・施設は含まない。
// エンジン（Python）の data/cases/patients.json と同一内容。将来的に一元化する。

export type PatientContext = {
  patient: { id: string; name: string; age: number; sex: string; admit_reason: string; days_since_admit: number };
  today: string;
  vitals: { time: string; hr: number; sbp: number; temp: number; spo2: number; pain: number }[];
  orders: { name: string; dose: string; times: string[]; route: string; new: boolean; changed: boolean; stopped: boolean; high_risk: boolean; ordered_at: string }[];
  mar: { med: string; due: string; given: boolean; by: string; time: string }[];
  events: { source: string; time: string; author: string; text: string; category: string }[];
  rehab: {
    recorded_at: string;
    today_slots: { time: string; type: string; duration: number }[];
    today_done: boolean;
    missed_recent: boolean;
  };
  discharge: { target_date: string; home_visit: string; meetings: { time: string; name: string; recorded_at: string }[] };
  tests: { time: string; name: string; duration: number; ordered_at: string }[];
  note_flags: string[];
};

export const PATIENTS: PatientContext[] = [
  {
    patient: { id: "P001", name: "田中ハル（仮名）", age: 82, sex: "F", admit_reason: "左大腿骨頸部骨折術後", days_since_admit: 14 },
    today: "2027-01-05",
    vitals: [{ time: "06:00", hr: 76, sbp: 138, temp: 36.7, spo2: 97, pain: 4 }],
    orders: [
      { name: "アセトアミノフェン", dose: "500mg", times: ["08:00", "14:00", "20:00"], route: "po", new: false, changed: false, stopped: false, high_risk: false, ordered_at: "2027-01-03 09:00" },
      { name: "睡眠薬（ゾルピデム）", dose: "5mg", times: ["21:00"], route: "po", new: true, changed: false, stopped: false, high_risk: true, ordered_at: "2027-01-04 10:00" },
    ],
    mar: [{ med: "アセトアミノフェン 500mg", due: "08:00", given: true, by: "看護師", time: "08:10" }],
    events: [
      { source: "申し送り", time: "夜間", author: "夜勤看護師", text: "トイレ歩行2回、ナースコールあり。転倒なし。", category: "fall_related" },
      { source: "カルテ", time: "昨夜", author: "看護師", text: "夜間不眠の訴え。", category: "complaint" },
    ],
    rehab: { recorded_at: "2027-01-05 07:00", today_slots: [{ time: "09:30", type: "歩行訓練", duration: 30 }], today_done: false, missed_recent: false },
    discharge: { target_date: "2027-01-20", home_visit: "pending", meetings: [{ time: "15:00", name: "家族面談（在宅復帰）", recorded_at: "2027-01-04 11:00" }] },
    tests: [],
    note_flags: [],
  },
  {
    patient: { id: "P002", name: "佐藤健（仮名）", age: 74, sex: "M", admit_reason: "脳梗塞（右片麻痺）", days_since_admit: 21 },
    today: "2027-01-05",
    vitals: [{ time: "06:30", hr: 88, sbp: 150, temp: 36.5, spo2: 96, pain: 0 }],
    orders: [{ name: "インスリン", dose: "4単位", times: ["07:15"], route: "sc", new: false, changed: false, stopped: false, high_risk: true, ordered_at: "2027-01-02 08:00" }],
    mar: [{ med: "インスリン 4単位", due: "07:15", given: false, by: "", time: "" }],
    events: [
      { source: "申し送り", time: "朝", author: "看護師", text: "朝食7割摂取。むせ込み1回。", category: "symptom" },
      { source: "リハパス", time: "昨日", author: "PT", text: "倦怠感ありリハ欠席。", category: "refusal" },
    ],
    rehab: { recorded_at: "2027-01-05 07:00", today_slots: [{ time: "10:00", type: "嚥下評価", duration: 30 }], today_done: false, missed_recent: true },
    discharge: { target_date: "2027-01-28", home_visit: "pending", meetings: [] },
    tests: [{ time: "11:00", name: "胸部CT", duration: 60, ordered_at: "2027-01-04 14:00" }],
    note_flags: ["排泄"],
  },
  {
    patient: { id: "P003", name: "山本トシ（仮名）", age: 88, sex: "F", admit_reason: "肺炎後廃用症候群", days_since_admit: 30 },
    today: "2027-01-05",
    vitals: [{ time: "06:00", hr: 92, sbp: 120, temp: 37.1, spo2: 94, pain: 0 }],
    orders: [{ name: "栄養補助飲料", dose: "1本", times: ["10:00", "15:00"], route: "po", new: true, changed: false, stopped: false, high_risk: false, ordered_at: "2027-01-04 13:00" }],
    mar: [],
    events: [
      { source: "カルテ", time: "直近3日", author: "看護師", text: "食事5割が続く。体重1週間で -1.2kg。", category: "symptom" },
      { source: "申し送り", time: "夜間", author: "夜勤看護師", text: "仙骨部発赤あり。", category: "skin" },
    ],
    rehab: { recorded_at: "2027-01-05 07:00", today_slots: [{ time: "13:30", type: "車椅子乗車訓練", duration: 20 }], today_done: false, missed_recent: false },
    discharge: { target_date: "2027-02-10", home_visit: "pending", meetings: [] },
    tests: [],
    note_flags: [],
  },
  {
    patient: { id: "P004", name: "鈴木カズ（仮名）", age: 68, sex: "M", admit_reason: "くも膜下出血術後", days_since_admit: 18 },
    today: "2027-01-05",
    vitals: [{ time: "06:00", hr: 70, sbp: 128, temp: 36.6, spo2: 98, pain: 0 }],
    orders: [],
    mar: [],
    events: [
      { source: "リハパス", time: "昨日", author: "PT", text: "リハ中に易疲労。注意・記憶の低下。", category: "symptom" },
      { source: "カルテ", time: "昨日", author: "看護師", text: "面会時に「家に帰れるのか」と不安の発言。", category: "family" },
    ],
    rehab: { recorded_at: "2027-01-05 07:00", today_slots: [{ time: "11:00", type: "ADL訓練", duration: 30 }], today_done: false, missed_recent: false },
    discharge: { target_date: "2027-02-01", home_visit: "pending", meetings: [{ time: "16:00", name: "家族面談（退院先）", recorded_at: "2027-01-04 15:00" }] },
    tests: [],
    note_flags: [],
  },
];
