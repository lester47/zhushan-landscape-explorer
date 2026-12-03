import { test, expect, type Page } from "@playwright/test";
import { fresh, submit, type Game } from "../../src/domain/game";
const key = "zhushan-explorer-v1";
const appBase = process.env.PREVIEW_URL || "http://127.0.0.1:3000/";
const url = (route = "home") => appBase.replace(/#.*$/, "") + "#" + route;
const sizes = [
  { width: 1440, height: 900 },
  { width: 1024, height: 768 },
  { width: 768, height: 1024 },
  { width: 390, height: 844 },
];
async function read(page: Page) {
  return (await page.evaluate(
    (k) => JSON.parse(localStorage.getItem(k) || "null"),
    key,
  )) as Game;
}
async function navigate(page: Page, route: string) {
  await page.goto(url(route));
  await page.waitForTimeout(200);
}
async function snapshot(page: Page, name: string) {
  await page.screenshot({ path: `screenshots/${name}.png`, fullPage: true });
}
async function noOverflow(page: Page) {
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth + 1,
    ),
  ).toBe(true);
}
async function send(page: Page) {
  await page.getByRole("button", { name: "提交本關研究", exact: true }).click();
  await expect(page.getByRole("heading", { name: /你獲得了/ })).toBeVisible();
}
/** 用滑鼠按住卡片，拖到第 to 張的位置。 */
async function dragCard(page: Page, name: string, to: number) {
  await page
    .locator(".timeline.sortable")
    .evaluate((el) => el.scrollIntoView({ block: "center" }));
  const cards = page.locator(".timeline.sortable article");
  const from = page.getByRole("listitem", { name: new RegExp(name) });
  const a = (await from.boundingBox())!;
  const b = (await cards.nth(to).boundingBox())!;
  const x = a.x + a.width / 2;
  await page.mouse.move(x, a.y + a.height / 2);
  await page.mouse.down();
  const y = b.y + (to === 0 ? 4 : b.height / 2 - 2);
  await page.mouse.move(x, y, { steps: 12 });
  await page.mouse.up();
  await page.waitForTimeout(300); // 等卡片歸位動畫
}
async function next(page: Page) {
  await page.getByRole("button", { name: "前往下一站", exact: true }).click();
}
async function seed(page: Page, g: Game) {
  await page.goto(url());
  await page.evaluate(
    ({ key, g }) => localStorage.setItem(key, JSON.stringify(g)),
    { key, g },
  );
  await page.reload();
}
function fullGame() {
  let g = fresh();
  Object.assign(g.drafts[0], { found: true, landscape: "人文景觀" });
  g.drafts[1].order = [0, 1, 2, 3];
  g.drafts[2].observed = ["木樑", "窗", "桌椅"];
  g.drafts[3].questions = [0, 1, 2];
  g.drafts[3].memory = ["回憶", "資料"];
  g.drafts[4].classes = ["改變", "保留", "待查證", "待查證"];
  Object.assign(g.drafts[5], {
    facilities: [
      { id: 1, type: 0, x: 0.2, y: 0.6 },
      { id: 2, type: 1, x: 0.5, y: 0.7 },
      { id: 3, type: 2, x: 0.7, y: 0.7 },
    ],
    reason: "balance",
  });
  g.drafts[6].judge = ["錯", "錯", "對", "錯", "錯", "對"];
  g.drafts[6].errType = [
    "景觀分類錯了",
    "年代順序錯了",
    "",
    "沒有查證就下結論",
    "把猜的說成看到的",
    "",
  ];
  for (let i = 0; i < 7; i++) g = submit(g, i);
  return g;
}
test("seven stations: interaction, 140 points, refresh, retry and exports", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.setViewportSize(sizes[0]);
  await navigate(page, "home");
  await snapshot(page, "1440-home");
  await page.getByRole("button", { name: "展開探索旅程" }).click();
  await page.getByLabel("取一個匿名研究員暱稱").fill("竹山研究隊");
  await page.getByRole("button", { name: "領取研究任務" }).click();
  await expect(
    page.getByRole("heading", { name: /今天想發現什麼/ }),
  ).toBeVisible();
  await page.getByRole("button", { name: "開始下一個任務" }).click();
  await page.getByRole("button", { name: /依線索標記/ }).click();
  await page.getByLabel("人文景觀", { exact: true }).check();
  await snapshot(page, "1440-level1");
  await send(page);
  expect((await read(page)).results[0]?.bestScore).toBe(20);
  await next(page);
  await expect(page.getByRole("button", { name: /前移|後移/ })).toHaveCount(0);
  await dragCard(page, "菸草站蓋好了", 0);
  await dragCard(page, "被列為歷史建築", 1);
  expect((await read(page)).drafts[1].order).toEqual([0, 1, 2, 3]);
  await snapshot(page, "1440-level2");
  await send(page);
  expect((await read(page)).results[1]?.bestScore).toBe(20);
  await next(page);
  await page.getByRole("button", { name: "室內", exact: true }).click();
  for (const hot of ["木樑", "桌椅"]) {
    await page.getByRole("button", { name: new RegExp("＋ " + hot) }).click();
    await page
      .getByRole("textbox", { name: "我的觀察筆記" })
      .fill(hot + "的形狀值得仔細觀察。");
    await page.getByRole("button", { name: /存入相機/ }).click();
  }
  await page.getByRole("button", { name: "正面", exact: true }).click();
  await page.getByRole("button", { name: /＋ 窗/ }).click();
  await page.getByRole("button", { name: /存入相機/ }).click();
  await snapshot(page, "1440-level3");
  await send(page);
  await next(page);
  for (const q of [
    "這裡以前是用來做什麼的？",
    "以前有哪些人會來這裡？他們在這裡做什麼？",
    "您有沒有老照片或文件，可以讓我們看看？",
  ])
    await page.getByLabel(q, { exact: true }).check();
  await page.getByLabel("是回憶").first().click();
  await page.getByLabel("有資料可以查").nth(1).click();
  await page
    .getByRole("textbox", { name: "訪談筆記" })
    .fill("訪談是線索，還需官方文件佐證。");
  await snapshot(page, "1440-level4");
  await send(page);
  await next(page);
  const claims = [
    "以前放菸葉，現在變成咖啡店和小店",
    "房子還在原來的地方",
    "所有木頭都是1941年蓋房子時的木頭",
    "2026年還是同一家店在經營",
  ];
  for (let i = 0; i < 4; i++)
    await page
      .getByLabel(claims[i], { exact: true })
      .selectOption(["改變", "保留", "待查證", "待查證"][i]);
  await page
    .getByRole("textbox", { name: "我的觀察", exact: true })
    .fill("建築用途隨時間改變。");
  await page
    .getByRole("textbox", { name: "我的推論", exact: true })
    .fill("保存歷史也可以帶來新的公共用途。");
  await page
    .getByRole("textbox", { name: "支持的證據／仍需查證", exact: true })
    .fill("木料年代仍須修復報告。");
  await snapshot(page, "1440-level5");
  await send(page);
  await next(page);
  await page.getByRole("button", { name: /歷史展示.*2 枚/ }).click();
  await page.getByRole("button", { name: /建築維護.*1 枚/ }).click();
  await page.getByRole("button", { name: /居民活動.*2 枚/ }).click();
  await page.getByRole("button", { name: /休憩座椅.*1 枚/ }).click();
  await page
    .getByLabel("老房子要照顧好、讓大家認識歷史，也要留地方給居民活動和休息")
    .check();
  await page
    .getByRole("textbox", { name: "給家鄉的一份提案" })
    .fill("先維護建築，再規劃居民活動與歷史展示。");
  const f = page.locator(".facility").first();
  await f.focus();
  await page.keyboard.press("ArrowRight");
  await snapshot(page, "1440-level6");
  await send(page);
  await page.getByRole("button", { name: "挑戰第七關：挑錯偵探" }).click();
  const answers: [string, string][] = [
    ["錯", "景觀分類錯了"],
    ["錯", "年代順序錯了"],
    ["對", ""],
    ["錯", "沒有查證就下結論"],
    ["錯", "把猜的說成看到的"],
    ["對", ""],
  ];
  for (let k = 0; k < 6; k++) {
    const card = page.locator(".detective-card").nth(k);
    const [j, t] = answers[k];
    await card.getByLabel(j === "錯" ? "🔍 有錯" : "👍 沒問題").check();
    if (t) await card.getByLabel(t).check();
  }
  await page
    .getByRole("textbox", { name: "第 2 段正確應該是…" })
    .fill("2005年先列為歷史建築，2013年才交給鎮公所。");
  await snapshot(page, "1440-level7");
  await send(page);
  expect((await read(page)).results[6]?.bestScore).toBe(20);
  await expect(page.getByText(/✓ 抓對了/)).toHaveCount(6);
  await page.getByRole("button", { name: "完成！翻開調查手冊" }).click();
  expect(
    (await read(page)).results.reduce((s, r) => s + (r?.bestScore ?? 0), 0),
  ).toBe(140);
  await expect(page.locator(".score-total")).toContainText("140");
  await snapshot(page, "1440-handbook");
  await page.reload();
  expect((await read(page)).nickname).toBe("竹山研究隊");
  expect((await read(page)).drafts[5].proposal).toContain("先維護");
  await navigate(page, "level/0");
  await page.getByLabel("自然景觀", { exact: true }).check();
  await send(page);
  expect((await read(page)).results[0]).toEqual({
    firstScore: 20,
    bestScore: 20,
  });
  expect((await read(page)).results.filter(Boolean)).toHaveLength(7);
  await navigate(page, "handbook");
  await page
    .getByRole("textbox", { name: /哪裡看不懂/ })
    .fill("我想看更多老照片。");
  const wordPromise = page.waitForEvent("download");
  await page.getByRole("button", { name: /下載 Word 研究成果/ }).click();
  const word = await wordPromise;
  // 無頭 Chromium 會把中文檔名換成 "download"；實際瀏覽器會用中文檔名。
  expect(word.suggestedFilename()).toMatch(/(研究成果\.docx|^download)$/);
  const wordPath = await word.path();
  const { readFileSync } = await import("node:fs");
  expect(readFileSync(wordPath).subarray(0, 2).toString()).toBe("PK");
  await page.getByText("老師備份用").click();
  const jsonPromise = page.waitForEvent("download");
  await page.getByRole("button", { name: "匯出 JSON", exact: true }).click();
  expect((await jsonPromise).suggestedFilename()).toMatch(
    /(\.json|^download)$/,
  );
  const csvPromise = page.waitForEvent("download");
  await page.getByRole("button", { name: "匯出 CSV 摘要" }).click();
  expect((await csvPromise).suggestedFilename()).toMatch(/(\.csv|^download)$/);
  const svgPromise = page.waitForEvent("download");
  await page.getByRole("button", { name: "下載規劃圖" }).click();
  expect((await svgPromise).suggestedFilename()).toMatch(/(\.svg|^download)$/);
  expect(errors).toEqual([]);
});
test("bad JSON is rejected and clear requires two steps", async ({ page }) => {
  await navigate(page, "settings");
  await page.locator("input[type=file]").setInputFiles({
    name: "invalid.json",
    mimeType: "application/json",
    buffer: Buffer.from('{"version":999}'),
  });
  await expect(page.getByRole("status")).toContainText("版本不相容");
  await page.getByRole("button", { name: "我要清除進度" }).click();
  await expect(
    page.getByRole("button", { name: "確認永久清除" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "保留進度" }).click();
  await expect(
    page.getByRole("button", { name: "我要清除進度" }),
  ).toBeVisible();
});
test("mobile and tablet layouts, photographs, touch controls, budget and print", async ({
  page,
}) => {
  await seed(page, fullGame());
  for (const size of sizes) {
    await page.setViewportSize(size);
    for (const route of [
      "home",
      "level/0",
      "level/1",
      "level/2",
      "level/3",
      "level/4",
      "level/5",
      "level/6",
    ]) {
      await navigate(page, route);
      await noOverflow(page);
      await snapshot(page, `${size.width}-${route.replace("/", "")}`);
    }
  }
  await page.setViewportSize(sizes[2]);
  await navigate(page, "level/5");
  for (let i = 0; i < 7; i++) {
    const b = page.getByRole("button", { name: /建築維護.*1 枚/ });
    if (await b.isEnabled()) await b.click();
  }
  expect(
    (await read(page)).drafts[5].facilities.reduce(
      (s, f) => s + [2, 1, 2, 1][f.type],
      0,
    ),
  ).toBe(10);
  await expect(
    page.getByRole("button", { name: /建築維護.*1 枚/ }),
  ).toBeDisabled();
  await page.getByRole("button", { name: "復原配置", exact: true }).click();
  expect(
    (await read(page)).drafts[5].facilities.reduce(
      (s, f) => s + [2, 1, 2, 1][f.type],
      0,
    ),
  ).toBe(9);
  await page
    .locator(".facility-row")
    .first()
    .getByRole("button", { name: "移除" })
    .click();
  expect((await read(page)).drafts[5].facilities).toHaveLength(6);
  await navigate(page, "handbook");
  await page.emulateMedia({ media: "print" });
  await page.pdf({
    path: "screenshots/handbook-print.pdf",
    format: "A4",
    printBackground: true,
  });
});
test("offline street-map fallback keeps the task playable", async ({
  page,
  context,
}) => {
  await navigate(page, "level/0");
  await context.setOffline(true);
  await expect(page.locator(".fallback-map")).toBeVisible();
  await page.locator(".fallback-map .pin").click();
  await page.getByLabel("人文景觀", { exact: true }).check();
  await send(page);
  expect((await read(page)).results[0]?.bestScore).toBe(20);
  await context.setOffline(false);
});
test("iPad touch and keyboard preserve facility placement", async ({
  browser,
}) => {
  const context = await browser.newContext({
    viewport: { width: 1024, height: 768 },
    hasTouch: true,
  });
  const page = await context.newPage();
  await seed(page, fullGame());
  await navigate(page, "level/5");
  const add = page.getByRole("button", { name: /休憩座椅.*1 枚/ });
  await add.tap();
  expect((await read(page)).drafts[5].facilities).toHaveLength(4);
  const f = page.locator(".facility").last();
  const before = (await read(page)).drafts[5].facilities[3];
  await f.focus();
  await page.keyboard.press("ArrowLeft");
  const after = (await read(page)).drafts[5].facilities[3];
  expect(after.x).toBeLessThan(before.x);
  await page.reload();
  expect((await read(page)).drafts[5].facilities[3].x).toBe(after.x);
  await context.close();
});
test("iPad finger drag reorders the history cards", async ({ browser }) => {
  const context = await browser.newContext({
    viewport: { width: 1024, height: 768 },
    hasTouch: true,
  });
  const page = await context.newPage();
  const g = fullGame();
  g.drafts[1].order = [2, 0, 3, 1];
  await seed(page, g);
  await navigate(page, "level/1");
  const cdp = await context.newCDPSession(page);
  const touch = async (name: string, to: number) => {
    await page
      .locator(".timeline.sortable")
      .evaluate((el) => el.scrollIntoView({ block: "center" }));
    const a = (await page
      .getByRole("listitem", { name: new RegExp(name) })
      .boundingBox())!;
    const b = (await page
      .locator(".timeline.sortable article")
      .nth(to)
      .boundingBox())!;
    const x = a.x + a.width / 2;
    const y0 = a.y + a.height / 2;
    const y1 = b.y + (to === 0 ? 4 : b.height / 2 - 2);
    const send = (type: string, y: number) =>
      cdp.send("Input.dispatchTouchEvent", {
        type,
        touchPoints: type === "touchEnd" ? [] : [{ x, y }],
      });
    await send("touchStart", y0);
    for (let k = 1; k <= 10; k++)
      await send("touchMove", y0 + ((y1 - y0) * k) / 10);
    await send("touchEnd", y1);
    await page.waitForTimeout(300); // 等卡片歸位動畫
  };
  await touch("菸草站蓋好了", 0);
  await touch("被列為歷史建築", 1);
  expect((await read(page)).drafts[1].order).toEqual([0, 1, 2, 3]);
  await page.screenshot({ path: "screenshots/ipad-level1-sorted.png" });
  await context.close();
});
