import { useState } from "react";
import site from "../data/sites/zhushan-tobacco.json";
import sources from "../data/sources.json";
import Scene from "./Scene";
export default function Photo({
  assetId,
  expand = false,
}: {
  assetId: string;
  expand?: boolean;
}) {
  const [failed, setFailed] = useState(false);
  const [open, setOpen] = useState(false);
  const asset = site.assets.find((a) => a.id === assetId);
  if (!asset) return null;
  const source = sources.find((s) => s.id === asset.sourceId);
  return (
    <figure className="level-photo">
      {failed ? (
        <div className="photo-unavailable">
          <Scene />
          <p>照片暫時無法顯示，改用明示教學示意；請查看原始來源。</p>
        </div>
      ) : (
        <button
          className="photo-button"
          disabled={!expand}
          aria-label={`放大${asset.alt}`}
          onClick={() => setOpen(true)}
        >
          <img
            className="photo-frame"
            src={import.meta.env.BASE_URL + asset.path}
            alt={asset.alt}
            onError={() => setFailed(true)}
          />
        </button>
      )}
      <figcaption className="photo-credit">
        {asset.date} · {asset.credit}
        <br />
        <a href={source?.url} target="_blank" rel="noreferrer">
          原始來源
        </a>
        <a
          href="https://creativecommons.org/licenses/by-sa/4.0/deed.zh-hant"
          target="_blank"
          rel="noreferrer"
        >
          {asset.license}
        </a>{" "}
        · 顯示時縮放／裁切{expand && <span> · 點照片可放大</span>}
      </figcaption>
      {open && (
        <div
          className="modal"
          role="dialog"
          aria-modal="true"
          aria-label="放大真實照片"
          onKeyDown={(e) => {
            if (e.key === "Escape") setOpen(false);
          }}
        >
          <div>
            <button autoFocus onClick={() => setOpen(false)}>
              關閉放大
            </button>
            <img src={import.meta.env.BASE_URL + asset.path} alt={asset.alt} />
            <p>
              {asset.date} · {asset.credit} · {asset.license}
            </p>
            <a href={source?.url} target="_blank" rel="noreferrer">
              原始來源
            </a>
          </div>
        </div>
      )}
    </figure>
  );
}
