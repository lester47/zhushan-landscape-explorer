import type { Game } from "./game";
import { badges, budget, CAPS, costs, evidence, titles, TOTAL } from "./game";
import {
  claims,
  detectiveCards,
  events,
  facilityNames,
  memoryCards,
  questions,
} from "./content";

const caps = CAPS;
const reasons: Record<string, string> = {
  balance: "老房子要照顧好、讓大家認識歷史，也要留地方給居民活動和休息",
  shops: "多開幾家店，讓更多遊客來竹山消費",
  closed: "全部用來展示歷史，居民的活動到別的地方辦",
};

export type ReportSection = { heading: string; lines: string[] };

/** 把研究紀錄整理成文件段落；Word 與測試共用。 */
export function reportSections(g: Game): ReportSection[] {
  const d = g.drafts;
  const blank = (s: string) => (s.trim() ? s.trim() : "（沒有寫）");
  const level = (i: number, lines: string[]): ReportSection => ({
    heading: `任務 ${i + 1}：${titles[i]}  ${
      g.results[i]
        ? `🏅 ${badges[i]}・${g.results[i]!.bestScore} / ${caps[i]} 分`
        : "（還沒完成）"
    }`,
    lines,
  });
  return [
    level(0, [
      `找到菸草站的位置：${d[0].found ? "找到了（祖師街32號）" : "還沒找到"}`,
      `它是哪一種景觀：${d[0].landscape || "還沒選"}`,
    ]),
    level(1, [
      "我排出的順序：",
      ...d[1].order.map((n, p) => `${p + 1}. ${events[n].split("｜")[1]}`),
      `正確答案：${events.join(" → ")}`,
    ]),
    level(2, [
      `我找到的建築線索：${d[2].observed.join("、") || "還沒找到"}`,
      ...Object.entries(d[2].notes)
        .filter(([, v]) => v.trim())
        .map(([k, v]) => `${k}：${v.trim()}`),
    ]),
    level(3, [
      "我選的訪談問題：",
      ...d[3].questions.map((n) => `・${questions[n]}`),
      ...memoryCards.map(
        (c, n) =>
          `${c.who}${c.text} → 我覺得：${
            { 回憶: "是回憶", 資料: "有資料可以查" }[
              (d[3].memory ?? [])[n] as "回憶" | "資料"
            ] ?? "還沒選"
          }`,
      ),
      `訪談筆記：${blank(d[3].interview)}`,
    ]),
    level(4, [
      ...claims.map((c, n) => `「${c}」→ ${d[4].classes[n] || "還沒分類"}`),
      `我的觀察：${blank(d[4].observation)}`,
      `我的推論：${blank(d[4].inference)}`,
      `支持的證據／仍需查證：${blank(d[4].proof)}`,
      ...d[4].annotations.map((a, j) => `圖上標記 ${j + 1}：${a.text}`),
    ]),
    level(5, [
      `我用了 ${budget(d[5].facilities)} / 10 枚代幣：${
        d[5].facilities
          .map((f) => `${facilityNames[f.type]}（${costs[f.type]}枚）`)
          .join("、") || "還沒放設施"
      }`,
      `我這樣安排的理由：${reasons[d[5].reason] ?? "還沒選"}`,
      `給家鄉的提案：${blank(d[5].proposal)}`,
    ]),
    level(
      6,
      detectiveCards.map((c, k) => {
        const j = d[6]?.judge?.[k] ?? "";
        const said =
          j === "錯"
            ? `我覺得有錯：${d[6].errType?.[k] || "還沒選錯在哪"}`
            : j === "對"
              ? "我覺得沒問題"
              : "還沒判斷";
        const fix = d[6]?.fix?.[k]?.trim();
        return `${k + 1}. 阿明寫「${c.text}」→ ${said}${
          fix ? `；正確應該是：${fix}` : ""
        }`;
      }),
    ),
  ];
}

export async function downloadWord(g: Game) {
  const {
    Document,
    HeadingLevel,
    Packer,
    Paragraph,
    Table,
    TableCell,
    TableRow,
    TextRun,
    WidthType,
  } = await import("docx");
  const total = g.results.reduce((s, r) => s + (r?.bestScore ?? 0), 0);
  const font = "Microsoft JhengHei";
  const p = (text: string, bold = false) =>
    new Paragraph({
      spacing: { after: 120 },
      children: [new TextRun({ text, bold, size: 26, font })],
    });
  const h = (
    text: string,
    level: (typeof HeadingLevel)[keyof typeof HeadingLevel],
  ) =>
    new Paragraph({
      heading: level,
      spacing: { before: 240, after: 120 },
      children: [new TextRun({ text, font, bold: true })],
    });
  const cell = (text: string, bold = false) =>
    new TableCell({
      children: [p(text, bold)],
      width: { size: 33, type: WidthType.PERCENTAGE },
    });
  const today = new Date().toLocaleDateString("zh-TW");
  const doc = new Document({
    creator: "竹山・地方研究所",
    title: `${g.nickname}的竹山菸草站研究成果`,
    styles: { default: { document: { run: { font, size: 26 } } } },
    sections: [
      {
        children: [
          h("穿越時光・竹山菸草站探險記", HeadingLevel.TITLE),
          p(`研究員：${g.nickname}    日期：${today}`),
          p(
            `總分：${total} / ${TOTAL}    徽章：${g.results.filter(Boolean).length} / ${titles.length} 枚`,
            true,
          ),
          new Table({
            width: { size: 100, type: WidthType.PERCENTAGE },
            rows: [
              new TableRow({
                children: [
                  cell("任務", true),
                  cell("證據卡／徽章", true),
                  cell("最佳分數", true),
                ],
              }),
              ...titles.map(
                (t, i) =>
                  new TableRow({
                    children: [
                      cell(`${i + 1}. ${t}`),
                      cell(
                        g.results[i]
                          ? `${evidence[i]}／${badges[i]}`
                          : "還沒取得",
                      ),
                      cell(
                        g.results[i]
                          ? `${g.results[i]!.bestScore} / ${caps[i]}`
                          : "—",
                      ),
                    ],
                  }),
              ),
            ],
          }),
          ...reportSections(g).flatMap((s) => [
            h(s.heading, HeadingLevel.HEADING_2),
            ...s.lines.map((l) => p(l)),
          ]),
          h("我給研究所的建議", HeadingLevel.HEADING_2),
          p(g.wish?.trim() || "（沒有寫）"),
          h("下一步：帶著問題走進竹山", HeadingLevel.HEADING_2),
          ...[
            "實地確認祖師街32號與入口位置。",
            "在老師或家長陪同下訪談，先取得受訪者同意。",
            "向管理單位詢問整修紀錄，木頭是不是原本的。",
            "確認2026年的實際使用方式。",
          ].map((t) => p("□ " + t)),
          p("說明：遊戲中的人物與對話是教學練習；示意圖不是真的照片。", false),
        ],
      },
    ],
  });
  const blob = await Packer.toBlob(doc);
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = `${(g.nickname || "研究員").replace(/[\\/:*?"<>|]/g, "")}_竹山菸草站研究成果.docx`;
  a.rel = "noopener";
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}
