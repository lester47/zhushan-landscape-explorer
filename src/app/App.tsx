import { useEffect, useRef, useState } from "react";
import WelcomeArt from "../components/WelcomeArt";
import ResearchIcon from "../components/ResearchIcon";
import TextField from "../components/TextField";
import { downloadWord } from "../domain/report";
import { detectiveCards } from "../domain/content";
import Levels, { events, hints, Plan, exportPlan } from "../levels/Levels";
import {
  badges,
  complete,
  draft,
  download,
  evidence,
  fresh,
  KEY,
  load,
  score,
  submit,
  titles,
  validate,
  type Game,
  type Draft,
  CAPS,
  LEVELS,
  MAIN_LEVELS,
  TOTAL,
} from "../domain/game";
import sources from "../data/sources.json";
const descriptions = [
  "循著街道，找到故事的起點",
  "整理年代，讀懂地方的變遷",
  "用相機收藏建築的細節",
  "用好問題聽見不同的聲音",
  "分辨觀察、推論與證據",
  "為保存與生活提出新想像",
  "換你當老師，找出同學的錯",
];
// 簡單的課堂防偷看，不是安全權限控制；密語寫在 README 的教師說明。
const TEACHER_CODE = "zhushan";
const feedback = [
  "菸草站由人興建，與菸葉產業及居民生活相關，因此是人文景觀。",
  "正確順序：1941年蓋好 → 2005年被列為歷史建築 → 2013年交給鎮公所照顧 → 2019年底開了咖啡店和小店。",
  "木樑和窗是建築線索，桌椅提示空間使用；材料年代仍需修復調查報告。",
  "好問題讓對方說出很多故事，也會請對方拿出照片或文件。「是不是1941年蓋的」只能回答是或不是；「一定很臭吧」是先替別人下結論；問住址電話是私人資料，都不適合。回憶很珍貴，但要和資料比對才知道對不對。",
  "用途從放菸葉變成小店是「改變」；房子還在原地是「保留」；木頭是不是全部原本的、2026年是不是同一家店，光看照片和文章不能確定，所以要「待查證」。",
  "10枚代幣要用完不超過；展示和維護都要有，老房子才留得住；也要想到居民的生活。提案沒有標準答案，說出你的理由最重要。",
  "會挑錯，代表你真的懂了！阿明錯在：把人蓋的房子當自然景觀、年份排錯、沒查證就下結論、把猜的說成看到的。木樑窗戶的觀察和兼顧保存與生活的規劃是對的。",
];
function SourceList() {
  return (
    <div className="sources-list">
      {sources.map((s) => (
        <article key={s.id}>
          <h3>
            <a href={s.url} target="_blank" rel="noreferrer">
              {s.title}
            </a>
          </h3>
          <p>
            {s.publisher} · 查閱 {s.accessedAt}
          </p>
          <p>{s.claims.join("；")}</p>
          <span className="micro">{s.verificationStatus}</span>
        </article>
      ))}
    </div>
  );
}
export default function App() {
  const initial = useRef(load());
  const [g, setG] = useState<Game>(initial.current.game);
  const [warning, setWarning] = useState(initial.current.warning);
  const [route, setRoute] = useState(location.hash.slice(1) || "home");
  const [hint, setHint] = useState(false);
  const [feedbackLevel, setFeedbackLevel] = useState<number | null>(null);
  const [message, setMessage] = useState("");
  const [toolsOpen, setToolsOpen] = useState(true);
  const [clearStep, setClearStep] = useState(0);
  const heading = useRef<HTMLElement>(null);
  const [saved, setSaved] = useState(true);
  const [teacherOk, setTeacherOk] = useState(false);
  const [teacherCode, setTeacherCode] = useState("");
  const [nextStep, setNextStep] = useState(0);
  const go = (r: string) => {
    location.hash = r;
    setHint(false);
    setFeedbackLevel(null);
    setMessage("");
  };
  useEffect(() => {
    const fn = () => {
      setRoute(location.hash.slice(1) || "home");
      window.scrollTo(0, 0);
      setTimeout(() => heading.current?.focus(), 0);
    };
    window.addEventListener("hashchange", fn);
    return () => window.removeEventListener("hashchange", fn);
  }, []);
  useEffect(() => {
    if (warning) return;
    try {
      localStorage.setItem(KEY, JSON.stringify(g));
      setSaved(true);
    } catch {
      setSaved(false);
    }
  }, [g, warning]);
  const done = g.results.filter(Boolean).length;
  const current = Math.min(done, LEVELS - 1);
  const levelMatch = /^level\/(\d)$/.exec(route);
  const level = levelMatch ? Number(levelMatch[1]) : null;
  const allowed =
    level !== null &&
    level >= 0 &&
    level < LEVELS &&
    (level === 0 || !!g.results[level - 1]);
  const setDraft = (i: number, p: Partial<Draft>) =>
    setG((old) => ({
      ...old,
      drafts: old.drafts.map((d, j) => (i === j ? { ...d, ...p } : d)),
    }));
  const exportJSON = () =>
    download("竹山調查手冊.json", JSON.stringify(g, null, 2));
  const csv = () => {
    const safe = (s: string) =>
      '"' + (/^[=+@\-\t\r]/.test(s) ? "'" : "") + s.replace(/"/g, '""') + '"';
    download(
      "竹山學習摘要.csv",
      "\uFEFF暱稱,關卡,首次,最佳,徽章\n" +
        g.results
          .map((r, i) =>
            [
              g.nickname,
              titles[i],
              r?.firstScore ?? "",
              r?.bestScore ?? "",
              r ? badges[i] : "未取得",
            ]
              .map((v) => safe(String(v)))
              .join(","),
          )
          .join("\n"),
      "text/csv;charset=utf-8",
    );
  };
  const doSubmit = () => {
    if (level === null) return;
    if (!complete(level, g.drafts[level])) {
      setMessage("請先完成工具箱中的必做項目，再提交研究。");
      return;
    }
    setG((old) => submit(old, level));
    setFeedbackLevel(level);
    setMessage("研究已提交，證據與徽章已收入手冊。");
    if (g.sound) {
      try {
        const ac = new AudioContext(),
          o = ac.createOscillator(),
          gain = ac.createGain();
        o.connect(gain);
        gain.connect(ac.destination);
        gain.gain.value = 0.05;
        o.frequency.value = 660;
        o.start();
        o.stop(ac.currentTime + 0.15);
        o.onended = () => ac.close();
      } catch {
        /* audio is optional */
      }
    }
  };
  return (
    <>
      <a
        className="skip"
        href="#main"
        onClick={(e) => {
          e.preventDefault();
          heading.current?.focus();
        }}
      >
        跳至主要內容
      </a>
      <header className="header">
        <a className="brand" href="#home">
          <span className="brand-icon">竹</span>
          <span>
            竹山・地方研究所<small>ZHUSHAN EXPLORER</small>
          </span>
        </a>
        <nav aria-label="主要導覽">
          <a className={route === "map" ? "active" : ""} href="#map">
            探索地圖
          </a>
          <a className={route === "handbook" ? "active" : ""} href="#handbook">
            調查手冊 <span className="count">{done}</span>
          </a>
          <a className="settings-link" href="#settings" aria-label="設定">
            ⚙
          </a>
        </nav>
      </header>
      {warning && (
        <div role="alert" className="warning">
          {warning}
          <button
            onClick={() =>
              download("原始存檔備份.txt", localStorage.getItem(KEY) ?? "")
            }
          >
            下載原始備份
          </button>
          <button onClick={() => setWarning("")}>開始使用新進度</button>
        </div>
      )}
      <main id="main" ref={heading} tabIndex={-1}>
        {route === "home" && (
          <>
            <section className="hero">
              <div className="hero-text">
                <span className="eyebrow">
                  <span className="tiny-line" /> 家鄉景觀探究計畫 · 第一站
                </span>
                <h1>
                  穿越時光，
                  <br />
                  發現家鄉的<span className="accent">故事。</span>
                </h1>
                <p className="hero-description">
                  一座老菸草站，藏著什麼樣的竹山記憶？
                  <br />
                  帶上好奇心，成為家鄉的小小研究員。
                </p>
                <div className="actions">
                  <button
                    className="primary large"
                    onClick={() => go(done ? "map" : "intro")}
                  >
                    {done ? "繼續我的探索" : "展開探索旅程"}
                  </button>
                  <button className="text-button" onClick={() => go("intro")}>
                    認識竹山菸草站
                  </button>
                </div>
                <div className="hero-meta">
                  <span>◷ 約 25–30 分鐘</span>
                  <span>◎ 六站任務＋挑戰關</span>
                  <span>♧ 國小四年級適用</span>
                </div>
              </div>
              <div className="hero-art">
                <div className="orbit orbit-one" />
                <div className="orbit orbit-two" />
                <span className="scene-caption">
                  南投・竹山鎮
                  <br />
                  <b>祖師街 32 號</b>
                </span>
                <WelcomeArt />
                <div className="art-stamp">
                  地方記憶
                  <br />
                  <b>1941</b>
                  <span>故事從這裡開始</span>
                </div>
              </div>
            </section>
            <section className="journey-section">
              <div className="section-heading">
                <div>
                  <span className="eyebrow">YOUR FIELD JOURNEY</span>
                  <h2>六個任務＋一關挑戰，讀懂一個地方</h2>
                </div>
                <p>從「看見」開始，走向「理解」與「參與」。</p>
              </div>
              <div className="journey-strip">
                {titles.map((v, i) => (
                  <button
                    key={v}
                    onClick={() => go(i <= current ? `level/${i}` : "map")}
                  >
                    <span
                      className={
                        "journey-icon " + (g.results[i] ? "finished" : "")
                      }
                    >
                      <ResearchIcon index={i} done={!!g.results[i]} />
                    </span>
                    <span className="micro">
                      任務 {String(i + 1).padStart(2, "0")}
                    </span>
                    <b>{v}</b>
                    <small>
                      {i > current
                        ? "尚未解鎖"
                        : g.results[i]
                          ? "已完成・可回訪"
                          : "準備出發"}
                    </small>
                  </button>
                ))}
              </div>
            </section>
            <section className="learning-note">
              <span>✧</span>
              <div>
                <span className="eyebrow">每一個好奇，都是研究的開始</span>
                <h3>答案不只在選項裡，也藏在你的觀察中。</h3>
                <p>
                  拍下建築線索、聽聽不同聲音，分辨有證據的事實，再為家鄉畫出未來。
                </p>
              </div>
              <button onClick={() => go("teacher")}>給老師的使用指南</button>
            </section>
          </>
        )}
        {route === "intro" && (
          <section className="page intro">
            <span className="eyebrow">BEFORE THE JOURNEY</span>
            <h1>先認識我們的研究場域</h1>
            <div className="intro-grid">
              <WelcomeArt />
              <div>
                <h2>一座建築，許多種生活。</h2>
                <p>
                  竹山菸草站以前是農民送菸葉來收放的地方。後來它被列為要保護的老房子，整修後變成大家可以進去逛的小店。一座房子，藏著竹山人生活的改變。
                </p>
                <p>
                  我們研究的是景觀、歷史與公共生活。你的任務是觀察、訪問、查證，再提出照顧家鄉的想法。
                </p>
                <label>
                  取一個匿名研究員暱稱
                  <input
                    maxLength={40}
                    value={g.nickname}
                    onChange={(e) => setG({ ...g, nickname: e.target.value })}
                  />
                </label>
                <p className="micro">
                  不用真名，也不用帳號。進度只保存在這個瀏覽器。
                </p>
                <button className="primary" onClick={() => go("map")}>
                  領取研究任務
                </button>
              </div>
            </div>
          </section>
        )}
        {route === "map" && (
          <section className="page">
            <div className="section-heading">
              <div>
                <span className="eyebrow">FIELDWORK MAP</span>
                <h1>{g.nickname}，今天想發現什麼？</h1>
                <p>沿著研究路線，一步步拼起竹山的故事。</p>
              </div>
              <div className="progress-ring">
                <b>
                  {done}/{LEVELS}
                </b>
                <span>任務完成</span>
              </div>
            </div>
            <div className="map-layout">
              <div className="town-map">
                <WelcomeArt />
                <span className="map-label street-one">祖師街</span>
                <span className="map-label street-two">雲林路</span>
                <span className="north">北 ↑</span>
                <svg
                  className="route-line"
                  viewBox="0 0 900 600"
                  aria-hidden="true"
                >
                  <path
                    d="M170 440Q80 210 300 180T670 210Q870 300 710 440T390 520"
                    fill="none"
                    stroke="#ad8a4c"
                    strokeWidth="3"
                    strokeDasharray="7 9"
                  />
                </svg>
                {titles.map((v, i) => (
                  <button
                    key={v}
                    className={"station s" + i + (i > current ? " locked" : "")}
                    disabled={i > current}
                    onClick={() => go(`level/${i}`)}
                  >
                    <span>{g.results[i] ? "✓" : i + 1}</span>
                    <b>{v}</b>
                  </button>
                ))}
                <span className="image-tag">AI 探索情境・非實際街道比例</span>
              </div>
              <aside className="field-notebook">
                <span className="eyebrow">MY FIELD NOTES</span>
                <h2>研究員工具箱</h2>
                <p>完成必做任務並提交，就能前往下一站。答錯也能繼續研究。</p>
                <div className="progress-track">
                  <span style={{ width: (done / LEVELS) * 100 + "%" }} />
                </div>
                <p>
                  {done} 張證據卡 · {done} 枚徽章
                </p>
                <button
                  className="primary"
                  onClick={() => go(`level/${current}`)}
                >
                  {done === LEVELS ? "回訪最後一站" : "開始下一個任務"}
                </button>
                <button onClick={() => go("handbook")}>打開調查手冊</button>
                <p className="micro">
                  {saved ? "✓ 已儲存在此瀏覽器" : "儲存空間不可用，請匯出備份"}
                </p>
              </aside>
            </div>
          </section>
        )}
        {level !== null &&
          (allowed ? (
            <section className="level-page">
              <div className="level-heading">
                <button className="text-button" onClick={() => go("map")}>
                  返回探索地圖
                </button>
                <span className="micro">
                  任務 {level + 1} / {LEVELS} · {CAPS[level]} 分
                </span>
                <h1>
                  <ResearchIcon index={level} /> {titles[level]}
                </h1>
                <p>{descriptions[level]}</p>
              </div>
              <div
                className={"workspace " + (!toolsOpen ? "tools-collapsed" : "")}
              >
                <div className="stage">
                  <Levels
                    key={level}
                    i={level}
                    d={g.drafts[level]}
                    set={(p) => setDraft(level, p)}
                    submitted={!!g.results[level]}
                  />
                </div>
                <aside className="toolbox">
                  <button
                    className="tool-toggle"
                    onClick={() => setToolsOpen(!toolsOpen)}
                    aria-expanded={toolsOpen}
                  >
                    {toolsOpen ? "收合" : "展開"}研究工具箱
                  </button>
                  {toolsOpen && (
                    <>
                      <span className="eyebrow">RESEARCH TOOLBOX</span>
                      <h2>這一站的發現</h2>
                      <p>
                        {
                          [
                            "依地址線索定位，並判斷景觀類型。",
                            "排列四份年代資料，從最早到最近。",
                            "在不同場景找出木樑、窗、桌椅，並存入相機。",
                            "選三個好問題，再判斷兩句話是回憶還是有資料可以查。",
                            "完成四張線索卡分類，再留下自己的觀察。",
                            "配置10枚以內代幣，選擇規劃理由。",
                            "判斷阿明的6段作答有沒有錯，抓出錯誤類型。",
                          ][level]
                        }
                      </p>
                      <div className="task-state">
                        {complete(level, g.drafts[level])
                          ? "✓ 必做任務已完成"
                          : "○ 還有線索等你發現"}
                      </div>
                      <button className="primary" onClick={doSubmit}>
                        提交本關研究
                      </button>
                      <button onClick={() => setHint(!hint)}>
                        ✧ {hint ? "收起提示" : "需要一點提示"}
                      </button>
                      {hint && <p className="hint">{hints[level]}</p>}
                      <button
                        className="text-button"
                        onClick={() => {
                          if (confirm("重置本關草稿？首次與最佳成績會保留。")) {
                            setDraft(level, draft());
                            setFeedbackLevel(null);
                            setMessage("本關草稿已重置。");
                          }
                        }}
                      >
                        重置本關草稿
                      </button>
                      <hr />
                      <h3>我的證據袋</h3>
                      <div className="evidence-slot">
                        {g.results[level] ? (
                          <>
                            <span>✓</span>
                            <b>{evidence[level]}</b>
                            <p>{badges[level]}</p>
                          </>
                        ) : (
                          <>
                            <span>▣</span>
                            <p>
                              提交研究後，
                              <br />
                              收藏本關的證據與徽章。
                            </p>
                          </>
                        )}
                      </div>
                      {g.results[level] && (
                        <p>
                          首次 {g.results[level]!.firstScore} 分 · 最佳{" "}
                          {g.results[level]!.bestScore} 分
                        </p>
                      )}
                      <p className="micro">
                        {saved ? "✓ 進度自動儲存" : "無法自動儲存，請匯出備份"}
                      </p>
                    </>
                  )}
                </aside>
              </div>
              <div className="feedback-region" aria-live="polite">
                {message && <p role="status">{message}</p>}
                {feedbackLevel === level && (
                  <section className="feedback">
                    <span className="eyebrow">RESEARCH COMPLETE</span>
                    <h2>你獲得了「{badges[level]}」徽章</h2>
                    <p>
                      這次得分 {score(level, g.drafts[level])} / {CAPS[level]}
                    </p>
                    <p>{feedback[level]}</p>
                    {level === 1 && (
                      <ol className="final-timeline">
                        {events.map((e) => (
                          <li key={e}>{e}</li>
                        ))}
                      </ol>
                    )}
                    <div className="actions">
                      <button
                        className="primary"
                        onClick={() =>
                          go(
                            level === LEVELS - 1
                              ? "handbook"
                              : `level/${level + 1}`,
                          )
                        }
                      >
                        {level === LEVELS - 1
                          ? "完成！翻開調查手冊"
                          : level === MAIN_LEVELS - 1
                            ? "挑戰第七關：挑錯偵探"
                            : "前往下一站"}
                      </button>
                      <button
                        onClick={() => {
                          setFeedbackLevel(null);
                          setMessage(
                            "可以修改答案後再次提交，最佳分數不會降低。",
                          );
                        }}
                      >
                        繼續研究本關
                      </button>
                    </div>
                  </section>
                )}
              </div>
            </section>
          ) : (
            <section className="page">
              <h1>這一站還沒解鎖</h1>
              <p>請先完成前一站的必做任務並提交。</p>
              <button onClick={() => go("map")}>返回探索地圖</button>
            </section>
          ))}
        {route === "handbook" && (
          <section className="page handbook">
            <div className="section-heading">
              <div>
                <span className="eyebrow">MY FIELD JOURNAL</span>
                <h1>{g.nickname}的竹山調查手冊</h1>
                <p>每個發現，都讓我們更認識家鄉。</p>
              </div>
              <div className="score-total">
                <b>
                  {g.results.reduce((s, r) => s + (r?.bestScore ?? 0), 0)}
                  <small>/{TOTAL}</small>
                </b>
                <p>
                  首次 {g.results.reduce((s, r) => s + (r?.firstScore ?? 0), 0)}{" "}
                  分 · 最佳成績
                </p>
              </div>
            </div>
            <section className="download-box no-print">
              <h2>把研究成果帶回家</h2>
              <p>
                下載 Word 檔，存到自己的電腦或平板，再交給老師。也可以直接列印。
              </p>
              <div className="actions">
                <button
                  className="primary large"
                  onClick={async () => {
                    setMessage("⏳ 正在做你的 Word 檔…");
                    try {
                      await downloadWord(g);
                      setMessage(
                        "✅ 已下載 Word 研究成果，請到「下載」或「檔案」找找看。",
                      );
                    } catch {
                      setMessage(
                        "😢 Word 檔沒有做成功，請再按一次，或改用列印。",
                      );
                    }
                  }}
                >
                  📄 下載 Word 研究成果
                </button>
                <button onClick={() => window.print()}>
                  🖨️ 列印／存成 PDF
                </button>
                <button onClick={() => exportPlan(g.drafts[5])}>
                  下載規劃圖
                </button>
              </div>
              {message && <p role="status">{message}</p>}
              <details className="micro">
                <summary>老師備份用</summary>
                <div className="actions">
                  <button onClick={exportJSON}>匯出 JSON</button>
                  <button onClick={csv}>匯出 CSV 摘要</button>
                </div>
              </details>
            </section>
            <div className="evidence-grid">
              {evidence.map((e, i) => (
                <article className={g.results[i] ? "collected" : ""} key={e}>
                  <span className="badge-icon">
                    <ResearchIcon index={i} />
                  </span>
                  <span className="eyebrow">任務 {i + 1}</span>
                  <h2>{e}</h2>
                  <p>{g.results[i] ? badges[i] : "尚未取得"}</p>
                  {g.results[i] && (
                    <>
                      <p>
                        首次 {g.results[i]!.firstScore} · 最佳{" "}
                        {g.results[i]!.bestScore} 分
                      </p>
                      {i === 0 && <p>祖師街32號 · {g.drafts[0].landscape}</p>}
                      {i === 1 && (
                        <ol>
                          {events.map((e) => (
                            <li key={e}>{e}</li>
                          ))}
                        </ol>
                      )}
                      {i === 2 && (
                        <p>已收藏：{g.drafts[2].observed.join("、")}</p>
                      )}
                      {i === 2 &&
                        Object.entries(g.drafts[2].notes).map(([k, v]) => (
                          <p key={k}>
                            {k}：{v || "已觀察"}
                          </p>
                        ))}
                      {i === 3 && (
                        <p>
                          {g.drafts[3].interview || "尚未填寫訪談筆記"}
                          （虛構教學角色）
                        </p>
                      )}
                      {i === 4 && (
                        <>
                          <p>觀察：{g.drafts[4].observation || "尚未填寫"}</p>
                          <p>推論：{g.drafts[4].inference || "尚未填寫"}</p>
                          <p>證據：{g.drafts[4].proof || "尚未填寫"}</p>
                          {g.drafts[4].annotations.map((a, j) => (
                            <p key={j}>影像標註：{a.text}</p>
                          ))}
                        </>
                      )}
                      {i === 5 && (
                        <>
                          <Plan facilities={g.drafts[5].facilities} />
                          <p>{g.drafts[5].proposal || "尚未填寫提案"}</p>
                        </>
                      )}
                      {i === 6 && (
                        <p>
                          抓出阿明的錯：
                          {
                            detectiveCards.filter(
                              (c, k) =>
                                c.wrong &&
                                g.drafts[6].judge?.[k] === "錯" &&
                                g.drafts[6].errType?.[k] === c.type,
                            ).length
                          }{" "}
                          / 4 個
                        </p>
                      )}
                    </>
                  )}
                  <button
                    className="no-print"
                    disabled={i > current}
                    onClick={() => go(`level/${i}`)}
                  >
                    回到任務
                  </button>
                </article>
              ))}
            </div>
            <section className="todo">
              <h2>下一步：帶著問題走進竹山</h2>
              <ul>
                <li>實地確認祖師街32號與入口位置。</li>
                <li>在老師或家長陪同下訪談，先取得受訪者同意。</li>
                <li>向管理單位詢問修復紀錄與木料原件比例。</li>
                <li>確認2026年的實際使用方式與營運者。</li>
                <li>取得照片使用同意，補充拍攝日期及來源。</li>
              </ul>
            </section>
            <section className="wish-box">
              <h2>🌠 我給研究所的建議</h2>
              <TextField
                label="哪裡看不懂？想看什麼照片？希望多一個什麼關卡？"
                optional
                value={g.wish ?? ""}
                onChange={(v) => setG((old) => ({ ...old, wish: v }))}
                starters={["我看不懂", "我想看更多", "我希望可以"]}
              />
              <p className="micro">這段會一起放進 Word 檔交給老師。</p>
            </section>
            <details className="sources-details">
              <summary>研究資料來源（可以和大人一起看）</summary>
              <SourceList />
            </details>
            <section className="danger no-print">
              <h2>換下一位同學</h2>
              <p>
                共用平板時用。請先按上面的「下載 Word
                研究成果」，再清除這台平板上的紀錄。
              </p>
              {nextStep === 0 ? (
                <button onClick={() => setNextStep(1)}>換下一位同學</button>
              ) : (
                <>
                  <p role="alert">
                    你的 Word 檔下載好了嗎？清除後，這台平板上的紀錄會不見。
                  </p>
                  <button
                    onClick={() => {
                      setG(fresh());
                      setWarning("");
                      setNextStep(0);
                      go("intro");
                    }}
                  >
                    下載好了，清除並換人
                  </button>
                  <button onClick={() => setNextStep(0)}>還沒，先不要</button>
                </>
              )}
            </section>
          </section>
        )}
        {route === "sources" && (
          <section className="page">
            <span className="eyebrow">EVIDENCE & CREDITS</span>
            <h1>讓每個發現，都有來源。</h1>
            <p>
              插畫只協助理解空間，不能當作歷史證據。不同年份的營運描述不代表目前現況。
            </p>
            <SourceList />
          </section>
        )}
        {route === "teacher" && (
          <section className="page teacher">
            <span className="eyebrow">FOR EDUCATORS</span>
            <h1>陪孩子從觀察走向探究</h1>
            <p>
              適用國小四年級社會科「景觀與生活」，建議25–30分鐘，單人或雙人共學。無倒數、無生命值、不蒐集個資。
            </p>
            <div className="teacher-guide">
              <h2>課堂流程</h2>
              <p>
                5分鐘：認識場域與史料；25–30分鐘：六站自主探索；5–10分鐘：分享證據與保存提案。可把完成遊戲後的待查事項延伸為實地踏查。
              </p>
              <h2>教師模式說明</h2>
              <p>
                這是本機教學輔助，沒有安全權限控制。只能查看此瀏覽器的紀錄，不提供跨裝置同步或全班排行榜。
              </p>
              {teacherOk ? (
                <>
                  <details>
                    <summary>顯示標準答案與評量規準</summary>
                    {titles.map((t, i) => (
                      <section key={t}>
                        <h3>
                          {t}（{CAPS[i]}分）
                        </h3>
                        <p>{feedback[i]}</p>
                        <p>
                          {
                            [
                              "定位10分、人文景觀10分。",
                              "每組正確相鄰年代各5分（共15分），四張全對再加5分。",
                              "木樑、窗、桌椅各5分，寫下至少一則觀察筆記再加5分。",
                              "三個合宜問題各4分；兩題「回憶或有資料可查」各4分。",
                              "改變、保留、待查證、待查證各5分。",
                              "合法預算5分、展示與維護都有5分、有居民活動或休憩設施5分、兼顧保存生活的理由5分。",
                              "6段各判斷對錯2分；4段有錯的再選對錯誤類型各2分，共20分（第1、2、4、5段有錯；第3、6段沒問題）。",
                            ][i]
                          }
                        </p>
                      </section>
                    ))}
                  </details>
                  <details>
                    <summary>查看本機研究紀錄</summary>
                    <p>研究員：{g.nickname}</p>
                    <table>
                      <thead>
                        <tr>
                          <th>任務</th>
                          <th>首次</th>
                          <th>最佳</th>
                        </tr>
                      </thead>
                      <tbody>
                        {titles.map((t, i) => (
                          <tr key={t}>
                            <td>{t}</td>
                            <td>{g.results[i]?.firstScore ?? "未提交"}</td>
                            <td>{g.results[i]?.bestScore ?? "未提交"}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                    <button onClick={csv}>匯出本機摘要</button>
                  </details>
                </>
              ) : (
                <form
                  className="teacher-gate"
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (teacherCode.trim().toLowerCase() === TEACHER_CODE) {
                      setTeacherOk(true);
                      setTeacherCode("");
                    } else setMessage("通關密語不對，請老師再確認一次。");
                  }}
                >
                  <label>
                    老師通關密語（看答案與學生紀錄用）
                    <input
                      value={teacherCode}
                      onChange={(e) => setTeacherCode(e.target.value)}
                      autoComplete="off"
                    />
                  </label>
                  <button type="submit">打開教師資料</button>
                  {message && <p role="status">{message}</p>}
                </form>
              )}
              <h2>以證據為核心的回饋</h2>
              <p>
                除了分數，更留意孩子能否分辨「我看見的」「我推測的」與「我還要查證的」。自由文字與提案不自動評分，請教師依觀察具體程度、引用來源與公共利益考量給予回饋。
              </p>
            </div>
          </section>
        )}
        {route === "settings" && (
          <section className="page settings">
            <span className="eyebrow">YOUR EXPLORATION</span>
            <h1>探索設定與存檔</h1>
            <label>
              匿名暱稱
              <input
                maxLength={40}
                value={g.nickname}
                onChange={(e) => setG({ ...g, nickname: e.target.value })}
              />
            </label>
            <label className="choice">
              <input
                type="checkbox"
                checked={g.sound}
                onChange={(e) => setG({ ...g, sound: e.target.checked })}
              />
              完成任務時播放提示音（預設關閉）
            </label>
            <p>
              尊重系統「減少動態」設定。所有資料僅存於目前裝置的瀏覽器，清除瀏覽器資料也會移除進度。
            </p>
            <div className="actions">
              <button onClick={exportJSON}>匯出完整備份</button>
              <label className="file-button">
                匯入 JSON 備份
                <input
                  type="file"
                  accept=".json,application/json"
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    try {
                      if (file.size > 2000000) throw Error("檔案不可超過2MB");
                      const next = validate(JSON.parse(await file.text()));
                      if (confirm("匯入將取代此瀏覽器目前進度，是否繼續？")) {
                        setG(next);
                        setWarning("");
                        setMessage("備份匯入成功");
                      }
                    } catch (err) {
                      setMessage(
                        err instanceof Error ? err.message : "無法讀取檔案",
                      );
                    }
                    e.target.value = "";
                  }}
                />
              </label>
            </div>
            <p role="status">{message}</p>
            <section className="danger">
              <h2>清除所有本機進度</h2>
              <p>建議先匯出完整備份。此操作無法復原。</p>
              {clearStep === 0 ? (
                <button onClick={() => setClearStep(1)}>我要清除進度</button>
              ) : (
                <>
                  <p role="alert">
                    再次確認：所有關卡紀錄、筆記與提案都會移除。
                  </p>
                  <button
                    onClick={() => {
                      setG(fresh());
                      setWarning("");
                      setClearStep(0);
                      setMessage("所有進度已清除");
                    }}
                  >
                    確認永久清除
                  </button>
                  <button onClick={() => setClearStep(0)}>保留進度</button>
                </>
              )}
            </section>
          </section>
        )}
        {![
          "home",
          "intro",
          "map",
          "handbook",
          "sources",
          "teacher",
          "settings",
        ].includes(route) &&
          level === null && (
            <section className="page">
              <h1>找不到這個研究頁面</h1>
              <button onClick={() => go("home")}>回首頁</button>
            </section>
          )}
      </main>
      <footer>
        <a className="footer-brand" href="#home">
          竹山・地方研究所
        </a>
        <p>從一座老建築，重新認識我們的家鄉。</p>
        <a href="#sources">史料與圖片來源</a>
        <span>在地探索 × 景觀教育</span>
      </footer>
    </>
  );
}
