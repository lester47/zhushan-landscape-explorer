import { useState } from "react";
import Scene from "./Scene";

/** Decorative imagination only: never use this artwork as historical evidence. */
export default function WelcomeArt() {
  const [failed, setFailed] = useState(false);
  return (
    <div className="welcome-art">
      {failed ? (
        <Scene />
      ) : (
        <img
          src={`${import.meta.env.BASE_URL}assets/zhushan-tobacco/explorer-watercolor.webp`}
          alt="AI生成的水彩探索情境插畫：小研究員走進竹林環繞的木造建築。建築與人物為想像，非史料或實景。"
          width="1536"
          height="1024"
          fetchPriority="high"
          onError={() => setFailed(true)}
        />
      )}
      <span className="art-disclosure">AI 情境插畫・非史料或實景</span>
    </div>
  );
}
