import site from "../data/sites/zhushan-tobacco.json";
import { useEffect, useRef, useState } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
export default function StreetMap({
  found,
  onFind,
}: {
  found: boolean;
  onFind: () => void;
}) {
  const el = useRef<HTMLDivElement>(null);
  const map = useRef<L.Map | null>(null);
  const onFindRef = useRef(onFind);
  onFindRef.current = onFind;
  const [offline, setOffline] = useState(!navigator.onLine);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    const off = () => setOffline(true),
      on = () => {
        setOffline(false);
        setFailed(false);
      };
    window.addEventListener("offline", off);
    window.addEventListener("online", on);
    return () => {
      window.removeEventListener("offline", off);
      window.removeEventListener("online", on);
    };
  }, []);
  useEffect(() => {
    if (!el.current || offline || failed) return;
    const m = L.map(el.current, { scrollWheelZoom: false }).setView(
      [site.verifiedCoordinates[0], site.verifiedCoordinates[1]],
      16,
    );
    map.current = m;
    const layer = L.tileLayer(
      "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",
      {
        attribution:
          '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
        maxZoom: 19,
      },
    ).addTo(m);
    let errors = 0;
    layer.on("tileerror", () => {
      if (++errors >= 3) setFailed(true);
    });
    L.marker([site.verifiedCoordinates[0], site.verifiedCoordinates[1]], {
      icon: L.divIcon({ className: "map-dot", html: "◎", iconSize: [36, 36] }),
    })
      .addTo(m)
      .on("click", () => onFindRef.current())
      .bindTooltip("竹山菸草站・祖師街32號（官方座標）");
    return () => {
      m.remove();
      map.current = null;
    };
  }, [offline, failed]);
  return (
    <div>
      <p className="notice">
        依官方文化資產資料定位：祖師街32號，鄰近雲林路。找找兩條街道，再將地址存成研究線索。
      </p>
      {offline || failed ? (
        <div className="fallback-map">
          <span className="north">北 ↑</span>
          <div className="road horizontal">雲林路</div>
          <div className="road vertical">祖師街</div>
          <button className="pin" onClick={onFind}>
            ◎ 祖師街32號
            <br />
            竹山菸草站
          </button>
          <small>離線／圖磚失敗：本機教學示意圖・非比例地圖</small>
        </div>
      ) : (
        <div ref={el} className="street-map" aria-label="竹山真實街道地圖" />
      )}
      <div className="actions">
        <button
          onClick={() => map.current?.zoomIn()}
          disabled={offline || failed}
        >
          放大地圖
        </button>
        <button
          onClick={() => map.current?.zoomOut()}
          disabled={offline || failed}
        >
          縮小地圖
        </button>
        <button className={found ? "selected" : ""} onClick={onFind}>
          {found ? "✓ 已定位地址線索" : "依線索標記：祖師街32號"}
        </button>
      </div>
      <p className="micro">
        可用滑鼠或觸控拖曳地圖。也可直接使用地址按鈕完成定位；座標來源：文化部國家文化資產網（23.757352,
        120.685849）。
      </p>
    </div>
  );
}
