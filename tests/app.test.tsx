// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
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
    await click("1941｜興建菸草站前移");
    await click("2005｜登錄歷史建築前移");
    await click("2005｜登錄歷史建築前移");
    await send();
    expect(saved().results[1]?.bestScore).toBe(15);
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
    await screen.findByRole("heading", { name: /採集聲音/ });
    for (const q of [
      "這裡以前有什麼用途？",
      "以前有哪些人會來這裡？",
      "有沒有照片或文件可以佐證？",
    ])
      await user.click(screen.getByLabelText(q, { exact: true }));
    await user.type(
      screen.getByLabelText("訪談筆記"),
      "模擬訪談不是居民原話，仍需佐證。",
    );
    await send();
    await click("前往下一站");
    await screen.findByRole("heading", { name: /今昔比較/ });
    const statements = [
      "倉儲轉為文創空間",
      "建築原址保留",
      "全部木料都是1941年的原件",
      "2026年仍由同一商家經營",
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
      screen.getByLabelText("同時保存歷史，照顧居民的活動與生活"),
    );
    await user.type(
      screen.getByLabelText("給家鄉的一份提案（不自動判分）"),
      "先維護，再展示與辦理居民活動。",
    );
    await send();
    await click("完成！翻開調查手冊");
    await screen.findByRole("heading", { name: "竹山研究隊的竹山調查手冊" });
    expect(
      saved().results.reduce((sum, r) => sum + (r?.bestScore ?? 0), 0),
    ).toBe(100);
    expect(saved().results.filter(Boolean)).toHaveLength(6);
    mounted.unmount();
    mounted = render(<App />);
    await screen.findByRole("heading", { name: "竹山研究隊的竹山調查手冊" });
    expect(saved().drafts[3].interview).toContain("仍需佐證");
    expect(saved().drafts[5].proposal).toContain("先維護");
    await route("level/0");
    await user.click(screen.getByLabelText("自然景觀", { exact: true }));
    await send();
    expect(saved().results[0]).toEqual({ firstScore: 20, bestScore: 20 });
    expect(saved().results.filter(Boolean)).toHaveLength(6);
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
});
