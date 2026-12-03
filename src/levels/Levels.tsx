import Photo from "../components/Photo";
import { useRef, useState } from "react";
import Scene from "../components/Scene";
import StreetMap from "../components/StreetMap";
import {
  budget,
  costs,
  download,
  type Draft,
  type Facility,
} from "../domain/game";
import site from "../data/sites/zhushan-tobacco.json";
export const events = [
  "1941｜興建菸草站",
  "2005｜登錄歷史建築",
  "2013｜撥用地方政府",
  "2019｜文創進駐",
];
export const questions = [
  "這裡以前有什麼用途？",
  "以前有哪些人會來這裡？",
  "有沒有照片或文件可以佐證？",
  "你一定很討厭這裡吧？",
  "不用問就知道以前的事。",
  "請告訴我你的私人電話。",
];
export const claims = [
  "倉儲轉為文創空間",
  "建築原址保留",
  "全部木料都是1941年的原件",
  "2026年仍由同一商家經營",
];
export const facilityNames = ["歷史展示", "建築維護", "居民活動", "休憩座椅"];
export const hints = [
  "找找「祖師街32號」，想一想建築是自然形成還是人類建造的。",
  "把四個年份從早排到晚。2013是撥用，不是修復完成。",
  "切換到室內找木樑和桌椅，再到正面看看窗。打開熱點後記得按「存入相機」。",
  "好問題應開放、尊重受訪者，並詢問可供查證的資料。",
  "用途可能改變、位置可能保留。木料年代與2026營運都需要額外證據。",
  "先保留至少1枚給歷史展示、1枚給維護，再想想居民的生活。",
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
export default function Levels({
  i,
  d,
  set,
}: {
  i: number;
  d: Draft;
  set: (p: Partial<Draft>) => void;
}) {
  const [hot, setHot] = useState("");
  const [zoom, setZoom] = useState<number | null>(null);
  const [drag, setDrag] = useState<number | null>(null);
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
    const swap = (from: number, to: number) => {
      const a = [...d.order];
      [a[from], a[to]] = [a[to], a[from]];
      set({ order: a });
    };
    return (
      <>
        <div className="section-intro">
          <span className="eyebrow">HISTORY FILES</span>
          <h2>把散落的時光，重新拼起來。</h2>
          <p>由早到晚排列四份資料。拖曳交換，或使用每張卡的前移／後移按鈕。</p>
          <p className="notice">
            1941完工、2005登錄與2013撥用已由官方資料核實；2019年底進駐由小日子原文佐證。
          </p>
        </div>
        <div className="timeline">
          {d.order.map((n, p) => (
            <article
              key={n}
              draggable
              onDragStart={() => setDrag(p)}
              onDragOver={(e) => e.preventDefault()}
              onDrop={() => {
                if (drag !== null) swap(drag, p);
                setDrag(null);
              }}
            >
              <span className="year">{events[n].split("｜")[0]}</span>
              <div>
                <h3>{events[n].split("｜")[1]}</h3>
                <p>
                  {
                    [
                      "菸葉收納的產業空間誕生。",
                      "歷史建築的價值受到重視。",
                      "移交地方使用的行政階段。",
                      "空間轉作文化與創意用途。",
                    ][n]
                  }
                </p>
              </div>
              <div className="actions">
                <button
                  disabled={p === 0}
                  aria-label={`${events[n]}前移`}
                  onClick={() => swap(p, p - 1)}
                >
                  前移
                </button>
                <button
                  disabled={p === 3}
                  aria-label={`${events[n]}後移`}
                  onClick={() => swap(p, p + 1)}
                >
                  後移
                </button>
              </div>
            </article>
          ))}
        </div>
        <a
          href="https://nchdb.boch.gov.tw/assets/overview/historicalBuilding/20190502000002"
          target="_blank"
          rel="noreferrer"
        >
          查閱國家文化資產網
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
          <span className="image-tag">教學示意・非實景照片</span>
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
            <label>
              我的觀察筆記
              <textarea
                maxLength={10000}
                value={d.notes[hot] ?? ""}
                onChange={(e) =>
                  set({ notes: { ...d.notes, [hot]: e.target.value } })
                }
              />
            </label>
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
              儲存 scene-illustration
              素材與熱點名稱，不會啟用裝置攝影機。真實局部照片待授權替換。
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
                  "「我想像以前菸農會把菸葉送來。教育部走讀資料記載這裡是菸葉收納場所。」",
                  "「可以調查菸農、工作人員與附近居民，各自怎麼使用這個地方。」",
                  "「請查看文化資產網與歷史照片。我的模擬說法不能當作真實訪談證據。」",
                ][n]
              }
            </p>
          ))}
        <label>
          訪談筆記
          <textarea
            value={d.interview}
            maxLength={10000}
            onChange={(e) => set({ interview: e.target.value })}
            placeholder="我聽到了什麼？還需要什麼證據？"
          />
        </label>
        <p className="notice">
          以上人物與話語均為教學模擬，不是居民原話。史料事實：教育部介紹記載早期菸葉收納用途。
        </p>
      </>
    );
  if (i === 4)
    return (
      <>
        <div className="comparison">
          {["2013論文｜修復前紀錄", "2020｜修復後實景"].map((v, n) => (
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
                    <span>示意佔位・非歷史影像</span>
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
                    ? "蔡柏儀論文圖3-41，印刷頁55／PDF頁64；照片拍攝年份未明，尚缺再利用授權。"
                    : "已取得2020年開放授權照片；另可閱讀2021年鏡週刊報導。"}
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
        <p className="micro">
          標註替代操作：也可在下方「我的觀察」欄輸入位置與內容。
        </p>
        <p className="notice">
          修復前照片尚缺再利用授權，以來源連結與示意佔位替代；未確認同角度，疊圖滑桿未啟用。請依資料文字分類，不能把示意圖當作史料證據。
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
                <option value="">選擇原因（不計分）</option>
                {[
                  "用途描述不同",
                  "地址與原址資料",
                  "需要木料調查報告",
                  "需要最新營運資料",
                ].map((x) => (
                  <option key={x}>{x}</option>
                ))}
              </select>
            </label>
          </div>
        ))}
        {(["observation", "inference", "proof"] as const).map((key, n) => (
          <label key={key}>
            {["我的觀察", "我的推論", "支持的證據／仍需查證"][n]}
            <textarea
              value={d[key]}
              maxLength={10000}
              onChange={(e) => set({ [key]: e.target.value })}
            />
          </label>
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
              <p>
                示意佔位，不是真實的{zoom === 0 ? "2013" : "2020–2021"}年照片。
              </p>
            </div>
          </div>
        )}
      </>
    );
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
          ["balance", "同時保存歷史，照顧居民的活動與生活"],
          ["shops", "全部改成商店，歷史和居民需求不重要"],
          ["closed", "永遠封閉，任何人都不能使用"],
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
      <label>
        給家鄉的一份提案（不自動判分）
        <textarea
          maxLength={10000}
          value={d.proposal}
          onChange={(e) => set({ proposal: e.target.value })}
          placeholder="我希望保留……，也希望讓居民可以……"
        />
      </label>
    </>
  );
}
