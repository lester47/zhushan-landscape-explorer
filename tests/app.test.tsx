// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import App from "../src/app/App";
import { fresh, KEY, type Game } from "../src/domain/game";

function saved(): Game {
  return JSON.parse(localStorage.getItem(KEY) || "null");
}
async function route(path: string) {
  await act(async () => {
    location.hash = path;
    window.dispatchEvent(new HashChangeEvent("hashchange"));
  });
}
async function click(name: string | RegExp) {
  await userEvent.click(screen.getByRole("button", { name }));
}
async function send() {
  await click("提交本關研究");
  await screen.findByRole("heading", { name: /你獲得了/ });
}
beforeEach(() => {
  localStorage.clear();
  location.hash = "home";
  vi.spyOn(window, "scrollTo").mockImplementation(() => {});
  vi.spyOn(window, "confirm").mockReturnValue(true);
  Object.defineProperty(window.navigator, "onLine", {
    configurable: true,
    value: false,
  });
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});
describe("App integration in simulated DOM (not a browser visual test)", () => {
  it("plays all six tasks through rendered UI, preserves notes and scores on remount, and does not add retry scores", async () => {
    const user = userEvent.setup();
    let mounted = render(<App />);
    await click("展開探索旅程");
    await screen.findByRole("heading", { name: "先認識我們的研究場域" });
    await user.clear(screen.getByLabelText("取一個匿名研究員暱稱"));
    await user.type(
      screen.getByLabelText("取一個匿名研究員暱稱"),
      "竹山研究隊",
    );
    await click("領取研究任務");
    await screen.findByRole("heading", { name: /今天想發現什麼/ });
    await click("開始下一個任務");
    await screen.findByRole("heading", { name: /地圖定位/ });
    await click(/依線索標記/);
    await user.click(screen.getByLabelText("人文景觀", { exact: true }));
    await send();
    expect(saved().results[0]).toEqual({ firstScore: 20, bestScore: 20 });
    await click("前往下一站");
    await screen.findByRole("heading", { name: /時光隧道/ });
    expect(screen.queryByRole("button", { name: /前移|後移/ })).toBeNull();
    const card = (name: RegExp) => screen.getByRole("listitem", { name });
    fireEvent.keyDown(card(/菸草站蓋好了/), { key: "ArrowUp" });
    fireEvent.keyDown(card(/被列為歷史建築/), { key: "ArrowUp" });
    fireEvent.keyDown(card(/被列為歷史建築/), { key: "ArrowUp" });
    expect(saved().drafts[1].order).toEqual([0, 1, 2, 3]);
    await send();
    expect(saved().results[1]?.bestScore).toBe(20);
    await click("前往下一站");
    await screen.findByRole("heading", { name: /建築觀察/ });
    await click("室內");
    for (const name of ["木樑", "桌椅"]) {
      await click(new RegExp("＋ " + name));
      await user.type(
        screen.getByLabelText("我的觀察筆記"),
        name + "可以提供觀察線索",
      );
      await click(/存入相機/);
    }
    await click("正面");
    await click(/＋ 窗/);
    await click(/存入相機/);
    await click(/已存入相機/);
    expect(saved().drafts[2].captures).toHaveLength(3);
    await send();
    expect(saved().drafts[2].observed.sort()).toEqual(
      ["木樑", "桌椅", "窗"].sort(),
    );
    await click("前往下一站");
    await screen.findByRole("heading", { name: /人物訪談/ });
    for (const q of [
      "這裡以前是用來做什麼的？",
      "以前有哪些人會來這裡？他們在這裡做什麼？",
      "您有沒有老照片或文件，可以讓我們看看？",
    ])
      await user.click(screen.getByLabelText(q, { exact: true }));
    await user.click(screen.getAllByLabelText("是回憶")[0]);
    await user.click(screen.getAllByLabelText("有資料可以查")[1]);
    expect(screen.getAllByText(/✓ 對！/)).toHaveLength(2);
    await user.type(
      screen.getByLabelText("訪談筆記"),
      "模擬訪談不是居民原話，仍需佐證。",
    );
    await send();
    await click("前往下一站");
    await screen.findByRole("heading", { name: /今昔比較/ });
    const statements = [
      "以前放菸葉，現在變成咖啡店和小店",
      "房子還在原來的地方",
      "所有木頭都是1941年蓋房子時的木頭",
      "2026年還是同一家店在經營",
    ];
    for (let i = 0; i < 4; i++)
      await user.selectOptions(
        screen.getByLabelText(statements[i], { exact: true }),
        ["改變", "保留", "待查證", "待查證"][i],
      );
    await user.type(
      screen.getByLabelText("我的觀察", { exact: true }),
      "建築用途會改變。",
    );
    await user.type(
      screen.getByLabelText("我的推論", { exact: true }),
      "保存與公共生活可兼顧。",
    );
    await user.type(
      screen.getByLabelText("支持的證據／仍需查證", { exact: true }),
      "需查修復報告。",
    );
    await send();
    await click("前往下一站");
    await screen.findByRole("heading", { name: /未來設計/ });
    await click(/歷史展示.*2 枚/);
    await click(/建築維護.*1 枚/);
    await click(/居民活動.*2 枚/);
    await click(/休憩座椅.*1 枚/);
    await user.click(
      screen.getByLabelText(
        "老房子要照顧好、讓大家認識歷史，也要留地方給居民活動和休息",
      ),
    );
    await user.type(
      screen.getByLabelText("給家鄉的一份提案"),
      "先維護，再展示與辦理居民活動。",
    );
    await send();
    await click("挑戰第七關：挑錯偵探");
    await screen.findByRole("heading", { name: /挑錯偵探/ });
    const answers: [string, string][] = [
      ["錯", "景觀分類錯了"],
      ["錯", "年代順序錯了"],
      ["對", ""],
      ["錯", "沒有查證就下結論"],
      ["錯", "把猜的說成看到的"],
      ["對", ""],
    ];
    for (let k = 0; k < 6; k++) {
      const card = () =>
        within(document.querySelectorAll<HTMLElement>(".detective-card")[k]);
      const [j, t] = answers[k];
      await user.click(
        card().getByLabelText(j === "錯" ? "🔍 有錯" : "👍 沒問題"),
      );
      if (t) await user.click(card().getByLabelText(t));
    }
    await user.type(
      screen.getByRole("textbox", { name: "第 1 段正確應該是…" }),
      "菸草站是人文景觀",
    );
    await send();
    expect(saved().results[6]?.bestScore).toBe(20);
    expect(screen.getAllByText(/✓ 抓對了/)).toHaveLength(6);
    await click("完成！翻開調查手冊");
    await screen.findByRole("heading", { name: "竹山研究隊的竹山調查手冊" });
    expect(
      saved().results.reduce((sum, r) => sum + (r?.bestScore ?? 0), 0),
    ).toBe(140);
    expect(saved().results.filter(Boolean)).toHaveLength(7);
    mounted.unmount();
    mounted = render(<App />);
    await screen.findByRole("heading", { name: "竹山研究隊的竹山調查手冊" });
    expect(saved().drafts[3].interview).toContain("仍需佐證");
    expect(saved().drafts[5].proposal).toContain("先維護");
    await route("level/0");
    await user.click(screen.getByLabelText("自然景觀", { exact: true }));
    await send();
    expect(saved().results[0]).toEqual({ firstScore: 20, bestScore: 20 });
    expect(saved().results.filter(Boolean)).toHaveLength(7);
    mounted.unmount();
  });
  it("prevents locked routes and refuses submission until required work is finished", async () => {
    render(<App />);
    await route("level/3");
    expect(
      screen.getByRole("heading", { name: "這一站還沒解鎖" }),
    ).toBeTruthy();
    await route("level/0");
    await click("提交本關研究");
    expect(screen.getByRole("status").textContent).toContain("必做項目");
    expect(saved().results[0]).toBeNull();
  });
  it("imports valid backups only after confirmation and refuses incompatible JSON", async () => {
    const user = userEvent.setup();
    render(<App />);
    await route("settings");
    await user.upload(
      screen.getByLabelText("匯入 JSON 備份"),
      new File(['{"version":999}'], "bad.json", { type: "application/json" }),
    );
    await waitFor(() =>
      expect(screen.getByRole("status").textContent).toContain("版本不相容"),
    );
    const backup = fresh();
    backup.nickname = "備份研究員";
    backup.drafts[3].interview = "備份筆記";
    await user.upload(
      screen.getByLabelText("匯入 JSON 備份"),
      new File([JSON.stringify(backup)], "valid.json", {
        type: "application/json",
      }),
    );
    await waitFor(() =>
      expect(screen.getByRole("status").textContent).toContain("匯入成功"),
    );
    expect(saved().nickname).toBe("備份研究員");
    expect(saved().drafts[3].interview).toBe("備份筆記");
  });
  it("requires a second clear confirmation and can cancel without losing progress", async () => {
    const backup = fresh();
    backup.nickname = "保留我";
    localStorage.setItem(KEY, JSON.stringify(backup));
    render(<App />);
    await route("settings");
    await click("我要清除進度");
    expect(saved().nickname).toBe("保留我");
    await click("保留進度");
    expect(saved().nickname).toBe("保留我");
    await click("我要清除進度");
    await click("確認永久清除");
    expect(saved()).toEqual(fresh());
  });
  it("blocks overspending, allows removal and restores the prior configuration", async () => {
    const backup = fresh();
    backup.results = backup.results.map((_, i) =>
      i < 5 ? { firstScore: 0, bestScore: 0 } : null,
    );
    localStorage.setItem(KEY, JSON.stringify(backup));
    render(<App />);
    await route("level/5");
    for (let i = 0; i < 5; i++) await click(/歷史展示.*2 枚/);
    const add = screen.getByRole("button", {
      name: /歷史展示.*2 枚/,
    }) as HTMLButtonElement;
    expect(add.disabled).toBe(true);
    expect(saved().drafts[5].facilities).toHaveLength(5);
    await click("復原配置");
    expect(saved().drafts[5].facilities).toHaveLength(4);
    expect(add.disabled).toBe(false);
    await userEvent.click(screen.getAllByRole("button", { name: "移除" })[0]);
    expect(saved().drafts[5].facilities).toHaveLength(3);
    await click("復原配置");
    expect(saved().drafts[5].facilities).toHaveLength(4);
  });
  it("stores image observations with bounded positions and allows removing annotations", async () => {
    const backup = fresh();
    backup.results = backup.results.map((_, i) =>
      i < 4 ? { firstScore: 0, bestScore: 0 } : null,
    );
    localStorage.setItem(KEY, JSON.stringify(backup));
    render(<App />);
    await route("level/4");
    vi.spyOn(window, "prompt").mockReturnValue("屋頂形狀值得觀察");
    const image = document.querySelectorAll(
      ".annotation-image",
    )[1] as HTMLElement;
    vi.spyOn(image, "getBoundingClientRect").mockReturnValue({
      x: 0,
      y: 0,
      left: 0,
      top: 0,
      right: 400,
      bottom: 300,
      width: 400,
      height: 300,
      toJSON: () => ({}),
    });
    await userEvent.click(
      screen.getAllByRole("button", { name: "在影像標記觀察" })[1],
    );
    fireEvent.click(image, { clientX: 100, clientY: 150 });
    expect(saved().drafts[4].annotations).toEqual([
      { era: 1, x: 0.25, y: 0.5, text: "屋頂形狀值得觀察" },
    ]);
    await click("移除標註");
    expect(saved().drafts[4].annotations).toEqual([]);
  });
  it("opens real photo with credit and provides an explicit illustration if loading fails", async () => {
    const backup = fresh();
    backup.results = backup.results.map((_, i) =>
      i < 2 ? { firstScore: 0, bestScore: 0 } : null,
    );
    localStorage.setItem(KEY, JSON.stringify(backup));
    render(<App />);
    await route("level/2");
    const image = document.querySelector(".photo-frame") as HTMLImageElement;
    expect(image.getAttribute("src")).toContain("front-2020-kai3952.jpg");
    expect(screen.getByRole("link", { name: "CC BY-SA 4.0" })).toBeTruthy();
    await userEvent.click(image.closest("button")!);
    expect(screen.getByRole("dialog", { name: "放大真實照片" })).toBeTruthy();
    await click("關閉放大");
    fireEvent.error(image);
    expect(screen.getByText(/照片暫時無法顯示/)).toBeTruthy();
  });
  it("has a labeled offline map when network is unavailable", async () => {
    render(<App />);
    await route("level/0");
    expect(screen.getByText(/本機教學示意圖/)).toBeTruthy();
    await userEvent.click(screen.getByRole("button", { name: /◎ 祖師街32號/ }));
    expect(saved().drafts[0].found).toBe(true);
    fireEvent(window, new Event("online"));
    expect(document.querySelector(".street-map")).toBeTruthy();
  });
  it("fills a writing field by voice and by sentence starters", async () => {
    const user = userEvent.setup();
    let instance: {
      onresult: ((e: unknown) => void) | null;
      onend: (() => void) | null;
      lang: string;
    } | null = null;
    class FakeRecognition {
      lang = "";
      interimResults = false;
      continuous = false;
      maxAlternatives = 1;
      onresult: ((e: unknown) => void) | null = null;
      onerror = null;
      onend: (() => void) | null = null;
      start() {
        // eslint-disable-next-line @typescript-eslint/no-this-alias
        instance = this;
      }
      stop() {
        this.onend?.();
      }
    }
    Object.assign(window, { webkitSpeechRecognition: FakeRecognition });
    const g = fresh();
    for (let i = 0; i < 4; i++) g.results[i] = { firstScore: 0, bestScore: 0 };
    localStorage.setItem(KEY, JSON.stringify(g));
    render(<App />);
    await route("level/4");
    await user.click(screen.getByRole("button", { name: "我看到" }));
    expect(
      (
        screen.getByLabelText("我的觀察", {
          exact: true,
        }) as HTMLTextAreaElement
      ).value,
    ).toBe("我看到");
    await user.click(
      screen.getByRole("button", { name: "用說的輸入我的觀察" }),
    );
    expect(instance!.lang).toBe("zh-TW");
    act(() =>
      instance!.onresult!({
        resultIndex: 0,
        results: [[{ transcript: "木頭窗戶很大" }]],
      }),
    );
    expect(
      (
        screen.getByLabelText("我的觀察", {
          exact: true,
        }) as HTMLTextAreaElement
      ).value,
    ).toBe("我看到木頭窗戶很大");
    await user.click(
      screen.getByRole("button", { name: "用說的輸入我的觀察" }),
    );
    expect(screen.getByText(/說完了/)).toBeTruthy();
    expect(saved().drafts[4].observation).toBe("我看到木頭窗戶很大");
    delete (window as unknown as Record<string, unknown>)
      .webkitSpeechRecognition;
  });
  it("tells the student how to dictate when the browser has no speech recognition", async () => {
    const user = userEvent.setup();
    render(<App />);
    await route("handbook");
    await user.click(
      screen.getByRole("button", {
        name: /用說的輸入哪裡看不懂/,
      }),
    );
    expect(screen.getByText(/鍵盤上的 🎤 麥克風鍵/)).toBeTruthy();
  });
  it("keeps teacher answers behind the passphrase", async () => {
    const user = userEvent.setup();
    render(<App />);
    await route("teacher");
    expect(screen.queryByText("顯示標準答案與評量規準")).toBeNull();
    await user.type(screen.getByLabelText(/老師通關密語/), "1941");
    await click("打開教師資料");
    expect(screen.getByRole("status").textContent).toContain("不對");
    await user.clear(screen.getByLabelText(/老師通關密語/));
    await user.type(screen.getByLabelText(/老師通關密語/), "zhushan");
    await click("打開教師資料");
    expect(screen.getByText("顯示標準答案與評量規準")).toBeTruthy();
  });
  it("hands the tablet to the next student only after a second confirmation", async () => {
    const user = userEvent.setup();
    const g = fresh();
    g.nickname = "上一位";
    g.wish = "想看更多老照片";
    localStorage.setItem(KEY, JSON.stringify(g));
    render(<App />);
    await route("handbook");
    expect(
      (
        screen.getByRole("textbox", {
          name: /哪裡看不懂/,
        }) as HTMLTextAreaElement
      ).value,
    ).toBe("想看更多老照片");
    await user.click(screen.getByRole("button", { name: "換下一位同學" }));
    await user.click(screen.getByRole("button", { name: "還沒，先不要" }));
    expect(saved().nickname).toBe("上一位");
    await user.click(screen.getByRole("button", { name: "換下一位同學" }));
    await user.click(
      screen.getByRole("button", { name: "下載好了，清除並換人" }),
    );
    expect(saved().nickname).toBe("小小探險家");
    expect(saved().wish).toBe("");
  });
});
