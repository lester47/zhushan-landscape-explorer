import { detectiveCards, errorTypes } from "./content";
export const VERSION = 1;
export const titles = [
  "地圖定位",
  "時光隧道",
  "建築觀察",
  "人物訪談",
  "今昔比較",
  "未來設計",
  "挑錯偵探",
];
export const badges = [
  "定位小達人",
  "時光整理師",
  "建築觀察家",
  "訪談小記者",
  "景觀偵探",
  "家鄉設計師",
  "挑錯小偵探",
];
export const evidence = [
  "地圖證據卡",
  "歷史時間軸",
  "建築觀察照片",
  "訪談紀錄",
  "今昔比較紀錄",
  "未來規劃圖",
  "挑錯報告",
];
/** 每關滿分20分，七關共140分。 */
export const CAPS = [20, 20, 20, 20, 20, 20, 20];
export const TOTAL = CAPS.reduce((s, c) => s + c, 0);
export const LEVELS = CAPS.length;
export const MAIN_LEVELS = 6;
export const costs = [2, 1, 2, 1];
export type Facility = { id: number; type: number; x: number; y: number };
export type Draft = {
  captures: { assetId: string; hotspot: string; scene: string }[];
  annotations: { era: number; x: number; y: number; text: string }[];
  found: boolean;
  landscape: string;
  order: number[];
  observed: string[];
  scene: string;
  questions: number[];
  memory: string[];
  judge: string[];
  errType: string[];
  fix: string[];
  person: number;
  classes: string[];
  observation: string;
  inference: string;
  proof: string;
  reasonLinks: string[];
  interview: string;
  notes: Record<string, string>;
  facilities: Facility[];
  reason: string;
  proposal: string;
};
export type Result = { firstScore: number; bestScore: number };
export type Game = {
  version: 1;
  nickname: string;
  results: (Result | null)[];
  drafts: Draft[];
  sound: boolean;
  wish?: string;
};
export function draft(): Draft {
  return {
    captures: [],
    annotations: [],
    found: false,
    landscape: "",
    order: [2, 0, 3, 1],
    observed: [],
    scene: "正面",
    questions: [],
    memory: ["", ""],
    judge: ["", "", "", "", "", ""],
    errType: ["", "", "", "", "", ""],
    fix: ["", "", "", "", "", ""],
    person: 0,
    classes: ["", "", "", ""],
    observation: "",
    inference: "",
    proof: "",
    reasonLinks: ["", "", "", ""],
    interview: "",
    notes: {},
    facilities: [],
    reason: "",
    proposal: "",
  };
}
export function fresh(): Game {
  return {
    version: 1,
    nickname: "小小探險家",
    results: Array(LEVELS).fill(null),
    drafts: Array.from({ length: LEVELS }, draft),
    sound: false,
    wish: "",
  };
}
export function budget(f: Facility[]) {
  return f.reduce((s, v) => s + costs[v.type], 0);
}
export function complete(i: number, d: Draft) {
  return [
    d.found && !!d.landscape,
    d.order.length === 4 && new Set(d.order).size === 4,
    ["木樑", "窗", "桌椅"].every((x) => d.observed.includes(x)),
    d.questions.length === 3 && (d.memory ?? []).every(Boolean),
    d.classes.every(Boolean),
    d.facilities.length > 0 && !!d.reason,
    (d.judge ?? []).length === 6 &&
      d.judge.every(Boolean) &&
      d.judge.every((j, k) => j !== "錯" || !!(d.errType ?? [])[k]),
  ][i];
}
export function score(i: number, d: Draft) {
  switch (i) {
    case 0:
      return (d.found ? 10 : 0) + (d.landscape === "人文景觀" ? 10 : 0);
    case 1:
      // 相鄰順序對一組5分，四張全對再加5分
      return (
        d.order
          .slice(0, 3)
          .reduce((s, v, j) => s + (d.order[j + 1] === v + 1 ? 5 : 0), 0) +
        (d.order.every((v, j) => v === j) ? 5 : 0)
      );
    case 2:
      // 三個線索各5分，寫下至少一則觀察筆記再加5分
      return (
        ["木樑", "窗", "桌椅"].reduce(
          (s, v) => s + (d.observed.includes(v) ? 5 : 0),
          0,
        ) + (Object.values(d.notes).some((v) => v.trim()) ? 5 : 0)
      );
    case 3:
      // 好問題各4分；「回憶或資料」判斷各4分
      return (
        d.questions.filter((v) => v < 3).length * 4 +
        ["回憶", "資料"].reduce(
          (s, v, k) => s + ((d.memory ?? [])[k] === v ? 4 : 0),
          0,
        )
      );
    case 4:
      return ["改變", "保留", "待查證", "待查證"].reduce(
        (s, v, j) => s + (d.classes[j] === v ? 5 : 0),
        0,
      );
    case 5:
      return (
        (d.facilities.every(
          (f) => Number.isInteger(f.type) && f.type >= 0 && f.type < 4,
        ) && budget(d.facilities) <= 10
          ? 5
          : 0) +
        (d.facilities.some((f) => f.type === 0) &&
        d.facilities.some((f) => f.type === 1)
          ? 5
          : 0) +
        (d.reason === "balance" ? 5 : 0) +
        (d.facilities.some((f) => f.type === 2 || f.type === 3) ? 5 : 0)
      );
    case 6:
      return detectiveCards.reduce((s, c, k) => {
        const j = (d.judge ?? [])[k];
        if (j !== (c.wrong ? "錯" : "對")) return s;
        return s + 2 + (c.wrong && (d.errType ?? [])[k] === c.type ? 2 : 0);
      }, 0);
    default:
      return 0;
  }
}
export function submit(g: Game, i: number): Game {
  if (!complete(i, g.drafts[i]) || (i > 0 && !g.results[i - 1])) return g;
  const value = score(i, g.drafts[i]);
  return {
    ...g,
    results: g.results.map((r, j) =>
      j === i
        ? {
            firstScore: r?.firstScore ?? value,
            bestScore: Math.max(r?.bestScore ?? 0, value),
          }
        : r,
    ),
  };
}
export function validate(value: unknown): Game {
  if (!value || typeof value !== "object")
    throw Error("檔案必須是調查手冊 JSON");
  const g = value as Game;
  if (g.version !== VERSION)
    throw Error("資料版本不相容，請保留原檔作為備份。");
  if (
    typeof g.nickname !== "string" ||
    g.nickname.length > 40 ||
    typeof g.sound !== "boolean" ||
    !Array.isArray(g.results) ||
    ![MAIN_LEVELS, LEVELS].includes(g.results.length) ||
    !Array.isArray(g.drafts) ||
    g.drafts.length !== g.results.length
  )
    throw Error("手冊格式不正確");
  // 舊存檔只有六關：補上第七關
  while (g.results.length < LEVELS) g.results.push(null);
  while (g.drafts.length < LEVELS) g.drafts.push(draft());
  if (g.wish === undefined) g.wish = "";
  if (typeof g.wish !== "string" || g.wish.length > 10000)
    throw Error("手冊格式不正確");
  g.drafts.forEach((d) => {
    if (d && typeof d === "object" && d.memory === undefined)
      d.memory = ["", ""];
    if (d && typeof d === "object")
      for (const k of ["judge", "errType", "fix"] as const)
        if (d[k] === undefined) d[k] = ["", "", "", "", "", ""];
  });
  const caps = CAPS;
  g.results.forEach((r, i) => {
    if (
      r !== null &&
      (typeof r !== "object" ||
        !Number.isInteger(r.firstScore) ||
        !Number.isInteger(r.bestScore) ||
        r.firstScore < 0 ||
        r.bestScore < r.firstScore ||
        r.bestScore > caps[i] ||
        (i > 0 && !g.results[i - 1]))
    )
      throw Error("分數或解鎖紀錄不正確");
  });
  g.drafts.forEach((d) => {
    if (
      !d ||
      !Array.isArray(d.captures) ||
      !d.captures.every(
        (c) =>
          c &&
          typeof c.assetId === "string" &&
          typeof c.hotspot === "string" &&
          typeof c.scene === "string",
      ) ||
      !Array.isArray(d.annotations) ||
      d.annotations.length > 50 ||
      !d.annotations.every(
        (a) =>
          a &&
          Number.isInteger(a.era) &&
          a.era >= 0 &&
          a.era <= 1 &&
          Number.isFinite(a.x) &&
          a.x >= 0 &&
          a.x <= 1 &&
          Number.isFinite(a.y) &&
          a.y >= 0 &&
          a.y <= 1 &&
          typeof a.text === "string" &&
          a.text.length <= 500,
      ) ||
      typeof d.found !== "boolean" ||
      ![
        "landscape",
        "scene",
        "observation",
        "inference",
        "proof",
        "interview",
        "reason",
        "proposal",
      ].every(
        (k) =>
          typeof d[k as keyof Draft] === "string" &&
          (d[k as keyof Draft] as string).length <= 10000,
      ) ||
      !Array.isArray(d.order) ||
      d.order.length !== 4 ||
      new Set(d.order).size !== 4 ||
      !d.order.every((n) => Number.isInteger(n) && n >= 0 && n <= 3) ||
      !Array.isArray(d.observed) ||
      !d.observed.every((s) => typeof s === "string") ||
      !Array.isArray(d.questions) ||
      d.questions.length > 3 ||
      new Set(d.questions).size !== d.questions.length ||
      !d.questions.every((n) => Number.isInteger(n) && n >= 0 && n < 6) ||
      !Array.isArray(d.memory) ||
      d.memory.length !== 2 ||
      !d.memory.every((s) => ["", "回憶", "資料"].includes(s)) ||
      ![d.judge, d.errType, d.fix].every(
        (a) =>
          Array.isArray(a) &&
          a.length === 6 &&
          a.every((s) => typeof s === "string" && s.length <= 2000),
      ) ||
      !d.judge.every((s) => ["", "錯", "對"].includes(s)) ||
      !d.errType.every((s) => s === "" || errorTypes.includes(s)) ||
      !Number.isInteger(d.person) ||
      d.person < 0 ||
      d.person > 2 ||
      !Array.isArray(d.classes) ||
      d.classes.length !== 4 ||
      !d.classes.every((s) => ["", "改變", "保留", "待查證"].includes(s)) ||
      !Array.isArray(d.reasonLinks) ||
      d.reasonLinks.length !== 4 ||
      !d.reasonLinks.every((s) => typeof s === "string") ||
      !d.notes ||
      Array.isArray(d.notes) ||
      typeof d.notes !== "object" ||
      !Object.values(d.notes).every(
        (s) => typeof s === "string" && s.length <= 10000,
      ) ||
      !Array.isArray(d.facilities) ||
      d.facilities.length > 10 ||
      !d.facilities.every(
        (f) =>
          Number.isInteger(f.id) &&
          Number.isInteger(f.type) &&
          f.type >= 0 &&
          f.type <= 3 &&
          Number.isFinite(f.x) &&
          f.x >= 0 &&
          f.x <= 1 &&
          Number.isFinite(f.y) &&
          f.y >= 0 &&
          f.y <= 1,
      ) ||
      new Set(d.facilities.map((f) => f.id)).size !== d.facilities.length ||
      budget(d.facilities) > 10
    )
      throw Error("關卡資料格式不正確或配置超出預算");
  });
  return JSON.parse(JSON.stringify(g));
}
export const KEY = "zhushan-explorer-v1";
export function load(): { game: Game; warning: string } {
  try {
    const raw = localStorage.getItem(KEY);
    return { game: raw ? validate(JSON.parse(raw)) : fresh(), warning: "" };
  } catch {
    return {
      game: fresh(),
      warning: "舊存檔無法讀取。原始資料仍保留，請先下載備份，再儲存新進度。",
    };
  }
}
export function download(
  name: string,
  content: string,
  type = "application/json",
) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([content], { type }));
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
/** 把 from 位置的卡片拿起來，插到 to 位置。 */
export function moveCard(order: number[], from: number, to: number) {
  const a = [...order];
  const [card] = a.splice(from, 1);
  a.splice(to, 0, card);
  return a;
}
