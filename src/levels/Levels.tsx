import Photo from "../components/Photo";
import { useRef, useState } from "react";
import Scene from "../components/Scene";
import StreetMap from "../components/StreetMap";
import TextField from "../components/TextField";
import {
  budget,
  costs,
  download,
  moveCard,
  type Draft,
  type Facility,
} from "../domain/game";
import site from "../data/sites/zhushan-tobacco.json";
import {
  detectiveCards,
  errorTypes,
  claims,
  events,
  facilityNames,
  memoryCards,
  questions,
  timelineClues,
} from "../domain/content";
export {
  claims,
  events,
  facilityNames,
  memoryCards,
  questions,
  timelineClues,
} from "../domain/content";
export const hints = [
  "找找「祖師街32號」，想一想建築是自然形成還是人類建造的。",
  "讀每張卡的線索：哪件事一定要先發生，下一件事才會發生？",
  "切換到室內找木樑和桌椅，再到正面看看窗。打開熱點後記得按「存入相機」。",
  "好問題能讓對方說出很多故事，而且有禮貌。只能回答「是」或「不是」的問題，聽到的就很少。",
  "想一想：哪些看得出來改變了？哪些一直沒變？哪些光看照片和文字還不能確定，要再去問、去查？",
  "先保留至少1枚給歷史展示、1枚給維護，再想想居民的生活。",
  "想想每一關學到的重點：哪些是看到的？哪些只是猜的？有沒有證據？年份有沒有排對？",
];
export function Plan({
  facilities,
  onMove,
  onRemove,
  onHistory,
}: {
  facilities: Facility[];
  onHistory?: () => void;
  onMove?: (id: number, x: number, y: number) => void;
  onRemove?: (id: number) => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const dragging = useRef<number | null>(null);
  return (
    <div
      ref={ref}
      className="plan"
      onPointerMove={(e) => {
        if (dragging.current !== null && ref.current && onMove) {
          const r = ref.current.getBoundingClientRect();
          onMove(
            dragging.current,
            Math.max(0.08, Math.min(0.92, (e.clientX - r.left) / r.width)),
            Math.max(0.1, Math.min(0.9, (e.clientY - r.top) / r.height)),
          );
        }
      }}
      onPointerUp={() => {
        dragging.current = null;
      }}
      onPointerCancel={() => {
        dragging.current = null;
      }}
    >
      <Scene />
      <span className="plan-label">未來園區・教學示意</span>
      {facilities.map((f) => (
        <button
          key={f.id}
          className={"facility type" + f.type}
          style={{ left: f.x * 100 + "%", top: f.y * 100 + "%" }}
          aria-label={`${facilityNames[f.type]} 設施 ${f.id}`}
          onPointerDown={(e) => {
            if (!onMove) return;
            onHistory?.();
            dragging.current = f.id;
            e.currentTarget.setPointerCapture(e.pointerId);
          }}
          onKeyDown={(e) => {
            if (!onMove) return;
            const delta: Record<string, number[]> = {
              ArrowLeft: [-0.03, 0],
              ArrowRight: [0.03, 0],
              ArrowUp: [0, -0.03],
              ArrowDown: [0, 0.03],
            };
            if (delta[e.key]) {
              e.preventDefault();
              onHistory?.();
              onMove(
                f.id,
                Math.max(0.08, Math.min(0.92, f.x + delta[e.key][0])),
                Math.max(0.1, Math.min(0.9, f.y + delta[e.key][1])),
              );
            }
            if (e.key === "Delete") onRemove?.(f.id);
          }}
        >
          {["▤", "⚒", "♧", "▥"][f.type]}
          <span>{facilityNames[f.type]}</span>
        </button>
      ))}
    </div>
  );
}
export function exportPlan(d: Draft) {
  const escape = (s: string) =>
    s.replace(
      /[&<>"']/g,
      (c) =>
        ({
          "&": "&amp;",
          "<": "&lt;",
          ">": "&gt;",
          '"': "&quot;",
          "'": "&apos;",
        })[c]!,
    );
  download(
    "竹山未來規劃.svg",
    `<svg xmlns="http://www.w3.org/2000/svg" width="1000" height="760" viewBox="0 0 1000 760"><rect width="1000" height="760" fill="#f6f2e7"/><text x="35" y="50" font-size="28">竹山菸草站・未來園區規劃（教學示意）</text><rect x="40" y="80" width="920" height="450" fill="#dbe3cf"/><rect x="300" y="180" width="400" height="200" fill="#c6b089"/>${d.facilities.map((f) => `<g transform="translate(${70 + f.x * 850},${90 + f.y * 400})"><rect x="-55" y="-22" width="110" height="44" rx="10" fill="#174e46"/><text fill="white" text-anchor="middle" y="6" font-size="18">${facilityNames[f.type]}</text></g>`).join("")}<text x="40" y="570" font-size="20">預算 ${budget(d.facilities)} / 10 代幣</text><foreignObject x="40" y="595" width="920" height="150"><div xmlns="http://www.w3.org/1999/xhtml" style="font:20px sans-serif;word-wrap:break-word">提案：${escape(d.proposal || "尚未填寫")}</div></foreignObject></svg>`,
    "image/svg+xml",
  );
}
const eventDetails = [
  "農民把曬好的菸葉送到這裡收放。",
  "政府認定它是值得好好保護的老房子。",
  "老房子交給竹山鎮公所管理和整修。",
  "老房子開了咖啡店和小店，大家可以進去逛。",
];
function TimelineSort({
  order,
  onChange,
}: {
  order: number[];
  onChange: (order: number[]) => void;
}) {
  const list = useRef<HTMLDivElement>(null);
  const drag = useRef<{
    from: number;
    startY: number;
    mids: number[];
    pointer: number;
    scroll: number;
  } | null>(null);
  const [dragging, setDragging] = useState<number | null>(null);
  const [dy, setDy] = useState(0);
  const [target, setTarget] = useState<number | null>(null);
  const [status, setStatus] = useState("");
  const title = (n: number) => events[n].split("｜")[1];
  const finish = (commit: boolean) => {
    const g = drag.current;
    drag.current = null;
    setDragging(null);
    setDy(0);
    setTarget(null);
    if (commit && g && target !== null && target !== g.from) {
      onChange(moveCard(order, g.from, target));
      setStatus(`「${title(order[g.from])}」放到第 ${target + 1} 張。`);
    }
  };
  // 拖曳時，其他卡片讓出位置
  const shift = (p: number) => {
    if (dragging === null || target === null || p === dragging) return 0;
    const h =
      list.current?.children[dragging]?.getBoundingClientRect().height ?? 0;
    const gap = 16;
    if (dragging < target && p > dragging && p <= target) return -(h + gap);
    if (dragging > target && p < dragging && p >= target) return h + gap;
    return 0;
  };
  return (
    <>
      <div className="timeline sortable" ref={list} role="list">
        {order.map((n, p) => (
          <article
            key={n}
            tabIndex={0}
            role="listitem"
            aria-roledescription="可拖曳的卡片"
            aria-label={`第 ${p + 1} 張：${title(n)}。按住拖曳，或用上下鍵移動。`}
            className={dragging === p ? "dragging" : ""}
            style={{
              transform: `translateY(${dragging === p ? dy : shift(p)}px)`,
            }}
            onPointerDown={(e) => {
              if (e.button !== 0 || !list.current) return;
              e.currentTarget.setPointerCapture(e.pointerId);
              drag.current = {
                from: p,
                startY: e.clientY,
                pointer: e.pointerId,
                scroll: window.scrollY,
                mids: [...list.current.children].map((c) => {
                  const r = c.getBoundingClientRect();
                  return r.top + r.height / 2;
                }),
              };
              setDragging(p);
              setTarget(p);
            }}
            onPointerMove={(e) => {
              const g = drag.current;
              if (!g || g.pointer !== e.pointerId) return;
              // 拖到畫面上下邊緣時自動捲動
              if (e.clientY < 70) window.scrollBy(0, -14);
              else if (e.clientY > window.innerHeight - 70)
                window.scrollBy(0, 14);
              const move = e.clientY - g.startY + (window.scrollY - g.scroll);
              setDy(move);
              const center = g.mids[g.from] + move;
              let t = 0;
              g.mids.forEach((m, k) => {
                if (k !== g.from && center > m) t++;
              });
              setTarget(t);
            }}
            onPointerUp={() => finish(true)}
            onPointerCancel={() => finish(false)}
            onKeyDown={(e) => {
              const to =
                e.key === "ArrowUp"
                  ? p - 1
                  : e.key === "ArrowDown"
                    ? p + 1
                    : -1;
              if (to < 0 || to > 3) return;
              e.preventDefault();
              onChange(moveCard(order, p, to));
              setStatus(`「${title(n)}」移到第 ${to + 1} 張。`);
              requestAnimationFrame(() =>
                (
                  list.current?.children[to] as HTMLElement | undefined
                )?.focus(),
              );
            }}
          >
            <span className="year" aria-hidden="true">
              {p + 1}
            </span>
            <div>
              <h3>{title(n)}</h3>
              <p>{eventDetails[n]}</p>
              <p className="clue">{timelineClues[n]}</p>
            </div>
            <span className="grip" aria-hidden="true">
              ⠿
            </span>
          </article>
        ))}
      </div>
      <p className="micro" role="status">
        {status || "鍵盤：先選到卡片，再按 ↑ ↓ 移動。"}
      </p>
    </>
  );
}
export default function Levels({
  i,
  d,
  set,
  submitted = false,
}: {
  i: number;
  d: Draft;
  set: (p: Partial<Draft>) => void;
  submitted?: boolean;
}) {
  const [hot, setHot] = useState("");
  const [zoom, setZoom] = useState<number | null>(null);
  const [past, setPast] = useState<Facility[][]>([]);
  const [message, setMessage] = useState("");
  const [mark, setMark] = useState<number | null>(null);
  const move = (id: number, x: number, y: number) =>
    set({
      facilities: d.facilities.map((f) => (f.id === id ? { ...f, x, y } : f)),
    });
  const remove = (id: number) => {
    setPast([...past, d.facilities]);
    set({ facilities: d.facilities.filter((f) => f.id !== id) });
  };
  if (i === 0)
    return (
      <>
        <StreetMap found={d.found} onFind={() => set({ found: true })} />
        <fieldset>
          <legend>菸草站屬於哪一種景觀？</legend>
          {["自然景觀", "人文景觀"].map((v) => (
            <label className="choice" key={v}>
              <input
                type="radio"
                name="landscape"
                checked={d.landscape === v}
                onChange={() => set({ landscape: v })}
              />
              {v}
            </label>
          ))}
        </fieldset>
      </>
    );
  if (i === 1) {
    return (
      <>
        <div className="section-intro">
          <span className="eyebrow">HISTORY FILES</span>
          <h2>把散落的時光，重新拼起來。</h2>
          <p>
            卡片上的年份被擦掉了！讀讀每張卡的線索，用手指或滑鼠按住卡片，拖到正確的位置，從最早排到最近。
          </p>
        </div>
        <TimelineSort order={d.order} onChange={(order) => set({ order })} />
        <a
          href="https://nchdb.boch.gov.tw/assets/overview/historicalBuilding/20190502000002"
          target="_blank"
          rel="noreferrer"
        >
          看看政府的老房子資料（大人陪你一起看）
        </a>
      </>
    );
  }
  if (i === 2) {
    const current =
      site.scenes.find((s) => s.name === d.scene) ?? site.scenes[0];
    return (
      <>
        <div className="tabs" aria-label="觀察場景">
          {site.scenes.map((s) => (
            <button
              key={s.name}
              className={s.name === d.scene ? "selected" : ""}
              onClick={() => {
                set({ scene: s.name });
                setHot("");
              }}
            >
              {s.name}
            </button>
          ))}
        </div>
        <div className="observation-scene">
          <Scene view={d.scene} />
          <span className="image-tag">畫的示意圖・不是真的照片</span>
          {current.hotspots.map((h) => (
            <button
              className="hotspot"
              key={h.name}
              style={{ left: h.x * 100 + "%", top: h.y * 100 + "%" }}
              onClick={() => setHot(h.name)}
            >
              {d.observed.includes(h.name) ? "✓" : "＋"} {h.name}
            </button>
          ))}
        </div>
        <p>{current.hint}</p>
        {d.scene !== "室內" && (
          <Photo
            assetId={
              { 正面: "front-2020", 側面: "side-2020", 廣場: "plaza-2020" }[
                d.scene
              ] ?? "front-2020"
            }
            expand
          />
        )}
        {hot && (
          <section className="detail">
            <h3>觀察：{hot}</h3>
            <div className="crop">
              <Scene view={d.scene} />
            </div>
            <p>
              {hot === "木樑"
                ? "木樑支撐屋頂，但顏色和紋理不能證明它的年代。"
                : "仔細觀察形狀、材料與位置，這項設計可能和什麼生活需求有關？"}
            </p>
            <TextField
              key={hot}
              label="我的觀察筆記"
              optional
              value={d.notes[hot] ?? ""}
              onChange={(v) => set({ notes: { ...d.notes, [hot]: v } })}
              starters={["我看到它的形狀像", "它可能是用來"]}
            />
            <button
              className="primary"
              onClick={() =>
                set({
                  observed: [...new Set([...d.observed, hot])],
                  captures: d.captures.some(
                    (c) => c.hotspot === hot && c.scene === d.scene,
                  )
                    ? d.captures
                    : [
                        ...d.captures,
                        {
                          assetId: current.assetId,
                          hotspot: hot,
                          scene: d.scene,
                        },
                      ],
                })
              }
            >
              {d.observed.includes(hot) ? "✓ 已存入相機" : "▣ 存入相機"}
            </button>
            <p className="micro">
              相機只會記下你找到的線索，不會打開平板的鏡頭。
            </p>
          </section>
        )}
        <p>
          必備證據：
          {["木樑", "窗", "桌椅"].map((v) => (
            <span className="chip" key={v}>
              {d.observed.includes(v) ? "✓" : "○"} {v}
            </span>
          ))}
        </p>
      </>
    );
  }
  if (i === 3)
    return (
      <>
        <div className="tabs">
          {["老農", "居民", "導覽員"].map((v, n) => (
            <button
              key={v}
              className={d.person === n ? "selected" : ""}
              onClick={() => set({ person: n })}
            >
              {["♙", "♧", "⌂"][n]} {v}
            </button>
          ))}
        </div>
        <div className="dialogue">
          <div className="avatar">{["♙", "♧", "⌂"][d.person]}</div>
          <div>
            <span className="eyebrow">虛構教學角色・模擬對話</span>
            <h2>
              {["阿田伯・老農", "林阿姨・居民", "小竹・導覽員"][d.person]}
            </h2>
            <p>
              {
                [
                  "「想認識這個地方，先問問它以前和誰的生活有關吧。」",
                  "「除了建築本身，也可以想想大家怎麼使用周邊空間。」",
                  "「訪談是一條線索，還要和照片、文件互相比對喔。」",
                ][d.person]
              }
            </p>
          </div>
        </div>
        <h3>挑選三個合宜的訪談問題</h3>
        <div className="question-list">
          {questions.map((q, n) => (
            <label
              className={
                "choice " + (d.questions.includes(n) ? "selected" : "")
              }
              key={q}
            >
              <input
                type="checkbox"
                checked={d.questions.includes(n)}
                disabled={d.questions.length === 3 && !d.questions.includes(n)}
                onChange={() =>
                  set({
                    questions: d.questions.includes(n)
                      ? d.questions.filter((x) => x !== n)
                      : [...d.questions, n],
                  })
                }
              />
              {q}
            </label>
          ))}
        </div>
        {d.questions
          .filter((n) => n < 3)
          .map((n) => (
            <p className="response" key={n}>
              <b>模擬回答：</b>
              {
                [
                  "「我記得以前菸農會把菸葉送來這裡。政府的資料也寫著，這裡是收放菸葉的地方。」",
                  "「有種菸的農民、在這裡工作的人，還有住在附近的居民，大家都會來。」",
                  "「可以去看政府的老房子資料和老照片。我說的只是我的記憶，要查一查才知道對不對喔。」",
                ][n]
              }
            </p>
          ))}
        <h3>這句話是「回憶」，還是「有資料可以查」？</h3>
        {memoryCards.map((c, n) => (
          <fieldset className="memory-card" key={c.who}>
            <legend>
              {c.who}：{c.text}
            </legend>
            {[
              ["回憶", "是回憶"],
              ["資料", "有資料可以查"],
            ].map(([v, t]) => (
              <label className="choice" key={v}>
                <input
                  type="radio"
                  name={"memory" + n}
                  checked={(d.memory ?? [])[n] === v}
                  onChange={() =>
                    set({
                      memory: [0, 1].map((k) =>
                        k === n ? v : ((d.memory ?? [])[k] ?? ""),
                      ),
                    })
                  }
                />
                {t}
              </label>
            ))}
            {(d.memory ?? [])[n] && (
              <p className="response">
                {(d.memory ?? [])[n] === c.answer ? "✓ 對！" : "再想想："}
                {c.why}
              </p>
            )}
          </fieldset>
        ))}
        <TextField
          label="訪談筆記"
          optional
          value={d.interview}
          onChange={(v) => set({ interview: v })}
          placeholder="我聽到了什麼？還需要什麼證據？"
          starters={["我聽到", "我還想查查看"]}
        />
        <p className="notice">
          這些人物和對話是老師設計的練習，不是真的居民說的話。
        </p>
      </>
    );
  if (i === 4)
    return (
      <>
        <div className="comparison">
          {["以前｜整修前", "現在｜2020年整修後"].map((v, n) => (
            <figure key={v}>
              <div
                className={"annotation-image " + (mark === n ? "marking" : "")}
                onClickCapture={(e) => {
                  if (mark !== n) return;
                  e.preventDefault();
                  e.stopPropagation();
                  const r = e.currentTarget.getBoundingClientRect();
                  const text = prompt("寫下這個位置的觀察（最多500字）");
                  if (text?.trim() && d.annotations.length < 50)
                    set({
                      annotations: [
                        ...d.annotations,
                        {
                          era: n,
                          x: Math.max(
                            0,
                            Math.min(1, (e.clientX - r.left) / r.width),
                          ),
                          y: Math.max(
                            0,
                            Math.min(1, (e.clientY - r.top) / r.height),
                          ),
                          text: text.slice(0, 500),
                        },
                      ],
                    });
                  setMark(null);
                }}
              >
                {n === 1 ? (
                  <Photo assetId="exterior-2020" expand />
                ) : (
                  <button
                    className={"compare-image era" + n}
                    onClick={() => setZoom(n)}
                    aria-label={`放大${v}`}
                  >
                    <Scene />
                    <span>畫的示意圖・不是老照片</span>
                  </button>
                )}
                {d.annotations
                  .filter((a) => a.era === n)
                  .map((a, j) => (
                    <span
                      key={j}
                      className="annotation-dot"
                      style={{ left: a.x * 100 + "%", top: a.y * 100 + "%" }}
                      title={a.text}
                    >
                      {j + 1}
                    </span>
                  ))}
              </div>
              <button onClick={() => setMark(mark === n ? null : n)}>
                {mark === n ? "請點影像位置（再按取消）" : "在影像標記觀察"}
              </button>
              <figcaption>
                <b>{v}</b>
                <p>
                  {n === 0
                    ? "整修前的真實照片在大學的研究報告裡，請和老師一起點「查看來源」。"
                    : "這是2020年拍的真實照片。"}
                </p>
                <a
                  href={
                    n === 0
                      ? "https://nhuir.nhu.edu.tw/retrieve/21077/101NHU05356019-001.pdf#page=64"
                      : "https://www.mirrormedia.mg/story/20210601tour002"
                  }
                  target="_blank"
                  rel="noreferrer"
                >
                  查看來源
                </a>
              </figcaption>
            </figure>
          ))}
        </div>
        {d.annotations.length > 0 && (
          <ol className="annotation-list">
            {d.annotations.map((a, j) => (
              <li key={j}>
                <span>
                  {a.era === 0 ? "修復前示意" : "2020實景"}：{a.text}
                </span>
                <button
                  onClick={() =>
                    set({
                      annotations: d.annotations.filter((_, k) => k !== j),
                    })
                  }
                >
                  移除標註
                </button>
              </li>
            ))}
          </ol>
        )}
        <p className="micro">也可以直接在下面「我的觀察」寫下你看到的地方。</p>
        <p className="notice">
          左邊是畫的示意圖，不是真的老照片。請讀每張卡片的文字來分類。
        </p>
        {claims.map((v, n) => (
          <div className="classify" key={v}>
            <label>
              {v}
              <select
                aria-label={v}
                value={d.classes[n]}
                onChange={(e) =>
                  set({
                    classes: d.classes.map((c, j) =>
                      j === n ? e.target.value : c,
                    ),
                  })
                }
              >
                <option value="">請分類</option>
                {["改變", "保留", "待查證"].map((x) => (
                  <option key={x}>{x}</option>
                ))}
              </select>
            </label>
            <label className="micro">
              連結我的理由
              <select
                value={d.reasonLinks[n]}
                onChange={(e) =>
                  set({
                    reasonLinks: d.reasonLinks.map((c, j) =>
                      j === n ? e.target.value : c,
                    ),
                  })
                }
              >
                <option value="">選擇原因（選填）</option>
                {[
                  "以前和現在的用途不一樣",
                  "地址資料一直是同一個地方",
                  "要看整修報告才知道",
                  "要問現在的管理單位才知道",
                ].map((x) => (
                  <option key={x}>{x}</option>
                ))}
              </select>
            </label>
          </div>
        ))}
        <h3>寫下你的研究（最重要的一段）</h3>
        <p className="micro">
          點下面的句子開頭，補完後半句就好；也可以按 🎤 用說的。
        </p>
        {(["observation", "inference", "proof"] as const).map((key, n) => (
          <TextField
            key={key}
            label={["我的觀察", "我的推論", "支持的證據／仍需查證"][n]}
            value={d[key]}
            onChange={(v) => set({ [key]: v })}
            starters={
              [
                ["我看到", "照片裡的"],
                ["所以我猜", "我覺得可能是因為"],
                ["我的證據是", "但我還要查"],
              ][n]
            }
          />
        ))}
        {zoom !== null && (
          <div
            className="modal"
            role="dialog"
            aria-modal="true"
            aria-label="放大影像"
            onKeyDown={(e) => {
              if (e.key === "Escape") setZoom(null);
            }}
          >
            <div>
              <button autoFocus onClick={() => setZoom(null)}>
                關閉放大
              </button>
              <Scene />
              <p>這是畫的示意圖，不是真的照片。</p>
            </div>
          </div>
        )}
      </>
    );
  if (i === 6) {
    const pick = (k: "judge" | "errType" | "fix", n: number, v: string) =>
      set({
        [k]: (d[k] ?? ["", "", "", "", "", ""]).map((x, j) =>
          j === n ? v : x,
        ),
      });
    return (
      <>
        <div className="section-intro">
          <span className="eyebrow">DETECTIVE CHALLENGE</span>
          <h2>換你當老師，找出阿明的錯！</h2>
          <p>
            同學阿明交了一份調查手冊。有些地方寫錯了，有些是對的。請一段一段判斷：有錯嗎？錯在哪裡？正確應該怎麼寫？
          </p>
          <p className="notice">阿明是老師設計的練習角色，不是真的同學。</p>
        </div>
        {detectiveCards.map((c, n) => {
          const judge = (d.judge ?? [])[n] ?? "";
          const type = (d.errType ?? [])[n] ?? "";
          const right =
            judge === (c.wrong ? "錯" : "對") && (!c.wrong || type === c.type);
          return (
            <fieldset className="detective-card" key={c.station}>
              <legend>
                <span className="eyebrow">{c.station}</span>
                阿明寫：「{c.text}」
              </legend>
              <div className="choice-row">
                {[
                  ["錯", "🔍 有錯"],
                  ["對", "👍 沒問題"],
                ].map(([v, t]) => (
                  <label className="choice" key={v}>
                    <input
                      type="radio"
                      name={"judge" + n}
                      checked={judge === v}
                      onChange={() =>
                        set({
                          judge: (d.judge ?? []).map((x, j) =>
                            j === n ? v : x,
                          ),
                          errType: (d.errType ?? []).map((x, j) =>
                            j === n && v === "對" ? "" : x,
                          ),
                        })
                      }
                    />
                    {t}
                  </label>
                ))}
              </div>
              {judge === "錯" && (
                <>
                  <p className="micro">錯在哪裡？</p>
                  <div className="choice-row wrap">
                    {errorTypes.map((t) => (
                      <label className="choice" key={t}>
                        <input
                          type="radio"
                          name={"type" + n}
                          checked={type === t}
                          onChange={() => pick("errType", n, t)}
                        />
                        {t}
                      </label>
                    ))}
                  </div>
                  <TextField
                    label={`第 ${n + 1} 段正確應該是…`}
                    optional
                    value={(d.fix ?? [])[n] ?? ""}
                    onChange={(v) => pick("fix", n, v)}
                    starters={["正確應該是", "因為"]}
                  />
                </>
              )}
              {submitted && judge && (
                <p className={"response" + (right ? " good" : "")}>
                  {right
                    ? "✓ 抓對了！"
                    : c.wrong
                      ? `✗ 這段其實有錯（${c.type}）：`
                      : "✗ 這段其實沒問題："}
                  {c.why}
                </p>
              )}
            </fieldset>
          );
        })}
      </>
    );
  }
  return (
    <>
      <div className="budget">
        <span>家鄉設計基金</span>
        <b>
          {10 - budget(d.facilities)} <small>/ 10 枚剩餘</small>
        </b>
      </div>
      <div className="facility-palette">
        {facilityNames.map((v, n) => (
          <button
            key={v}
            disabled={budget(d.facilities) + costs[n] > 10}
            onClick={() => {
              setPast([...past, d.facilities]);
              set({
                facilities: [
                  ...d.facilities,
                  {
                    id: Math.max(
                      Date.now(),
                      ...d.facilities.map((f) => f.id + 1),
                    ),
                    type: n,
                    x: 0.2 + (d.facilities.length % 4) * 0.18,
                    y: 0.65 + Math.floor(d.facilities.length / 4) * 0.08,
                  },
                ],
              });
              setMessage("設施已放入園區。可拖曳或用方向鍵移動。");
            }}
          >
            {["▤", "⚒", "♧", "▥"][n]} {v}
            <small>{costs[n]} 枚</small>
          </button>
        ))}
      </div>
      <Plan
        facilities={d.facilities}
        onMove={move}
        onRemove={remove}
        onHistory={() => setPast((p) => [...p.slice(-29), d.facilities])}
      />
      <p className="micro">
        新增後可拖曳；鍵盤聚焦設施，以方向鍵移動、Delete
        移除。也可用下方移除按鈕。
      </p>
      <div className="actions">
        <button
          disabled={!past.length}
          onClick={() => {
            set({ facilities: past[past.length - 1] });
            setPast(past.slice(0, -1));
          }}
        >
          復原配置
        </button>
        <button onClick={() => exportPlan(d)}>匯出規劃圖與提案</button>
      </div>
      {d.facilities.map((f) => (
        <div className="facility-row" key={f.id}>
          <span>
            {facilityNames[f.type]} · {costs[f.type]} 枚
          </span>
          <button onClick={() => remove(f.id)}>移除</button>
        </div>
      ))}
      <p role="status">{message}</p>
      <fieldset>
        <legend>我為什麼這樣安排？</legend>
        {[
          [
            "balance",
            "老房子要照顧好、讓大家認識歷史，也要留地方給居民活動和休息",
          ],
          ["shops", "多開幾家店，讓更多遊客來竹山消費"],
          ["closed", "全部用來展示歷史，居民的活動到別的地方辦"],
        ].map(([v, t]) => (
          <label className="choice" key={v}>
            <input
              type="radio"
              name="reason"
              checked={d.reason === v}
              onChange={() => set({ reason: v })}
            />
            {t}
          </label>
        ))}
      </fieldset>
      <TextField
        label="給家鄉的一份提案"
        optional
        value={d.proposal}
        onChange={(v) => set({ proposal: v })}
        placeholder="我希望保留……，也希望讓居民可以……"
        starters={["我希望保留", "也希望讓居民可以"]}
      />
    </>
  );
}
