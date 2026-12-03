import { describe, expect, it } from "vitest";
import {
  budget,
  complete,
  draft,
  fresh,
  score,
  submit,
  validate,
  type Draft,
  type Game,
} from "../src/domain/game";
import { reportSections } from "../src/domain/report";
import { Document, Packer, Paragraph } from "docx";
function answers(): Draft[] {
  const a = Array.from({ length: 7 }, draft);
  Object.assign(a[0], { found: true, landscape: "人文景觀" });
  a[1].order = [0, 1, 2, 3];
  a[2].observed = ["木樑", "窗", "桌椅"];
  a[2].notes = { 木樑: "木樑很粗" };
  a[3].questions = [0, 1, 2];
  a[3].memory = ["回憶", "資料"];
  a[4].classes = ["改變", "保留", "待查證", "待查證"];
  Object.assign(a[5], {
    facilities: [
      { id: 1, type: 0, x: 0.2, y: 0.6 },
      { id: 2, type: 1, x: 0.5, y: 0.7 },
      { id: 3, type: 2, x: 0.7, y: 0.7 },
    ],
    reason: "balance",
  });
  a[6].judge = ["錯", "錯", "對", "錯", "錯", "對"];
  a[6].errType = [
    "景觀分類錯了",
    "年代順序錯了",
    "",
    "沒有查證就下結論",
    "把猜的說成看到的",
    "",
  ];
  return a;
}
function completed(): Game {
  let g = fresh();
  g.drafts = answers();
  for (let i = 0; i < 7; i++) g = submit(g, i);
  return g;
}
describe("six-station learning progression", () => {
  it("earns exactly 100 points and one result per station", () => {
    const g = completed();
    expect(g.results.map((r) => r?.bestScore)).toEqual([
      20, 20, 20, 20, 20, 20, 20,
    ]);
    expect(g.results.reduce((s, r) => s + (r?.bestScore ?? 0), 0)).toBe(140);
    expect(validate(g)).toEqual(g);
  });
  it("blocks locked and incomplete submissions", () => {
    const g = fresh();
    expect(submit(g, 0)).toBe(g);
    g.drafts = answers();
    expect(submit(g, 3)).toBe(g);
    expect(g.results.every((r) => r === null)).toBe(true);
  });
  it("records the first score once and improves best without accumulating", () => {
    let g = fresh();
    g.drafts = answers();
    g.drafts[0].landscape = "自然景觀";
    g = submit(g, 0);
    expect(g.results[0]).toEqual({ firstScore: 10, bestScore: 10 });
    g.drafts[0].landscape = "人文景觀";
    g = submit(g, 0);
    g = submit(g, 0);
    expect(g.results[0]).toEqual({ firstScore: 10, bestScore: 20 });
    g.drafts[0].landscape = "自然景觀";
    g = submit(g, 0);
    expect(g.results[0]).toEqual({ firstScore: 10, bestScore: 20 });
    expect(g.results.filter(Boolean)).toHaveLength(1);
  });
  it("unlocks after a completed task even when its score is low", () => {
    let g = fresh();
    g.drafts = answers();
    g.drafts[0].landscape = "自然景觀";
    g = submit(g, 0);
    g.drafts[1].order = [3, 2, 1, 0];
    g = submit(g, 1);
    expect(g.results[1]).toEqual({ firstScore: 0, bestScore: 0 });
    g = submit(g, 2);
    expect(g.results[2]?.bestScore).toBe(20);
  });
  it("counts ordered adjacent event pairs and not absolute positions", () => {
    const d = draft();
    d.order = [3, 0, 1, 2];
    expect(score(1, d)).toBe(10);
    d.order = [3, 2, 1, 0];
    expect(score(1, d)).toBe(0);
    d.order = [0, 1, 2, 3];
    expect(score(1, d)).toBe(20);
  });
  it("requires the three building observations before submission", () => {
    const d = draft();
    d.observed = ["窗", "屋頂", "木樑"];
    expect(complete(2, d)).toBe(false);
    d.observed.push("桌椅");
    expect(complete(2, d)).toBe(true);
    expect(score(2, d)).toBe(15);
    d.notes = { 窗: "窗戶很大" };
    expect(score(2, d)).toBe(20);
  });
  it("treats uncertain wood age and current operator as unverified", () => {
    const d = draft();
    d.classes = ["改變", "保留", "待查證", "待查證"];
    expect(score(4, d)).toBe(20);
    d.classes[2] = "保留";
    d.classes[3] = "保留";
    expect(score(4, d)).toBe(10);
  });
  it("uses shared facility costs and a ten-token budget", () => {
    const d = answers()[5];
    expect(budget(d.facilities)).toBe(5);
    expect(score(5, d)).toBe(20);
    d.facilities.push(
      ...Array.from({ length: 4 }, (_, i) => ({
        id: i + 4,
        type: 0,
        x: 0.5,
        y: 0.5,
      })),
    );
    expect(budget(d.facilities)).toBe(13);
    expect(score(5, d)).toBe(15);
    expect(() =>
      validate({ ...fresh(), drafts: [...answers().slice(0, 5), d, draft()] }),
    ).toThrow(/預算|格式/);
  });
});
describe("portable save validation", () => {
  it("returns a detached snapshot", () => {
    const g = completed();
    const copy = validate(g);
    copy.nickname = "另一位";
    copy.drafts[0].found = false;
    expect(g.nickname).not.toBe(copy.nickname);
    expect(g.drafts[0].found).toBe(true);
  });
  it.each([null, [], {}, "text", { version: 2 }])(
    "rejects an unsupported outer document: %j",
    (v) => expect(() => validate(v)).toThrow(),
  );
  it("rejects oversized, out of range, nonfinite or duplicate values", () => {
    const mutations = [
      (g: Game) => {
        g.nickname = "長".repeat(41);
      },
      (g: Game) => {
        g.drafts[0].order = [0, 0, 1, 2];
      },
      (g: Game) => {
        g.drafts[3].questions = [0, 0, 1];
      },
      (g: Game) => {
        g.drafts[5].facilities = [{ id: 1, type: 0, x: NaN, y: 0.3 }];
      },
      (g: Game) => {
        g.drafts[5].facilities = [{ id: 1, type: Infinity, x: 0.2, y: 0.3 }];
      },
      (g: Game) => {
        g.drafts[5].facilities = [
          { id: 1, type: 0, x: 0.2, y: 0.3 },
          { id: 1, type: 1, x: 0.3, y: 0.3 },
        ];
      },
      (g: Game) => {
        g.drafts[0].notes = { bad: "x".repeat(10001) };
      },
    ];
    for (const change of mutations) {
      const g = fresh();
      change(g);
      expect(() => validate(g)).toThrow();
    }
  });
  it("rejects scores beyond maxima and nonsequential unlocks", () => {
    const g = fresh();
    g.results[0] = { firstScore: 20, bestScore: 21 };
    expect(() => validate(g)).toThrow();
    g.results[0] = null;
    g.results[1] = { firstScore: 0, bestScore: 0 };
    expect(() => validate(g)).toThrow();
  });
  it("rejects false-shaped results rather than silently accepting them", () => {
    const g = fresh();
    (g.results as unknown[])[0] = false;
    expect(() => validate(g)).toThrow();
  });
});

describe("student report and older saves", () => {
  it("accepts saves made before the memory question and the wish box", () => {
    const old = JSON.parse(JSON.stringify(completed()));
    delete old.wish;
    old.drafts.forEach((d: Record<string, unknown>) => delete d.memory);
    const g = validate(old);
    expect(g.wish).toBe("");
    expect(g.drafts[3].memory).toEqual(["", ""]);
  });
  it("rejects unknown memory answers", () => {
    const g = completed();
    (g.drafts[3].memory as string[]) = ["猜的", ""];
    expect(() => validate(g)).toThrow();
  });
  it("needs both memory answers before the interview can be submitted", () => {
    const d = answers()[3];
    d.memory = ["回憶", ""];
    expect(complete(3, d)).toBe(false);
  });
  it("writes every station, the student's words and plain-language answers", () => {
    const g = completed();
    g.drafts[4].observation = "我看到窗戶很大";
    g.drafts[5].proposal = "我希望保留木頭房子";
    const text = JSON.stringify(reportSections(g));
    expect(reportSections(g)).toHaveLength(7);
    for (const s of [
      "人文景觀",
      "菸草站蓋好了",
      "是回憶",
      "有資料可以查",
      "我看到窗戶很大",
      "我希望保留木頭房子",
      "待查證",
      "20 / 20",
    ])
      expect(text).toContain(s);
    expect(text).not.toContain("undefined");
  });
  it("docx library builds a Word package in this toolchain", async () => {
    const buf = await Packer.toBuffer(
      new Document({
        sections: [{ children: [new Paragraph("竹山")] }],
      }),
    );
    expect(buf.subarray(0, 2).toString()).toBe("PK");
  });
});

describe("history card sorting", () => {
  it("lifts a card out and inserts it at the drop position", async () => {
    const { moveCard } = await import("../src/domain/game");
    expect(moveCard([2, 0, 3, 1], 1, 0)).toEqual([0, 2, 3, 1]);
    expect(moveCard([0, 2, 3, 1], 3, 1)).toEqual([0, 1, 2, 3]);
    expect(moveCard([0, 1, 2, 3], 0, 3)).toEqual([1, 2, 3, 0]);
  });
});

describe("station 7 detective challenge", () => {
  it("scores judgement and error type separately, 20 at most", () => {
    const d = answers()[6];
    expect(score(6, d)).toBe(20);
    d.errType[0] = "年代順序錯了"; // 判斷對，類型錯
    d.judge[2] = "錯"; // 對的段落判成有錯
    d.errType[2] = "只顧保存或只顧生活";
    expect(score(6, d)).toBe(20 - 2 - 2);
  });
  it("needs every paragraph judged and an error type for each 有錯", () => {
    const d = answers()[6];
    d.errType[1] = "";
    expect(complete(6, d)).toBe(false);
    d.errType[1] = "年代順序錯了";
    d.judge[5] = "";
    expect(complete(6, d)).toBe(false);
  });
  it("gives every station 20 points for a 140 total", () => {
    const g = completed();
    expect(g.results.reduce((s, r) => s + r!.bestScore, 0)).toBe(140);
  });
  it("scores interview questions and memory judgements 4 points each", () => {
    const d = answers()[3];
    expect(score(3, d)).toBe(20);
    d.memory = ["資料", "資料"];
    expect(score(3, d)).toBe(16);
    d.questions = [0, 1, 4];
    expect(score(3, d)).toBe(12);
  });
  it("upgrades a six-station save to seven stations", () => {
    const old = JSON.parse(JSON.stringify(completed()));
    old.results = old.results.slice(0, 6);
    old.drafts = old.drafts.slice(0, 6);
    old.drafts.forEach((d: Record<string, unknown>) => {
      delete d.judge;
      delete d.errType;
      delete d.fix;
    });
    const g = validate(old);
    expect(g.results).toHaveLength(7);
    expect(g.results[6]).toBeNull();
    expect(g.drafts[6].judge).toEqual(["", "", "", "", "", ""]);
  });
  it("rejects unknown error types", () => {
    const g = completed();
    g.drafts[6].errType[0] = "亂寫";
    expect(() => validate(g)).toThrow();
  });
});
