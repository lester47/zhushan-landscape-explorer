import { useEffect, useId, useRef, useState } from "react";

// 語音輸入：使用瀏覽器內建語音辨識（Chrome、Edge、Safari 支援）。
// 不支援的裝置提示改用鍵盤上的麥克風鍵。做法沿用鯉魚市集許願牆。
type Recognition = {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  onresult:
    | ((e: {
        resultIndex: number;
        results: ArrayLike<ArrayLike<{ transcript: string }>>;
      }) => void)
    | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
};
type RecognitionCtor = new () => Recognition;

function speechCtor(): RecognitionCtor | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as {
    SpeechRecognition?: RecognitionCtor;
    webkitSpeechRecognition?: RecognitionCtor;
  };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

const errorTips: Record<string, string> = {
  "not-allowed":
    "🙅 沒有允許使用麥克風。請在網址列旁邊的設定打開麥克風，再按一次 🎤。",
  "service-not-allowed":
    "🙅 沒有允許使用麥克風。請在網址列旁邊的設定打開麥克風，再按一次 🎤。",
  "no-speech": "🤔 沒有聽到聲音，靠近一點再按 🎤 說一次。",
  network: "📡 用說的輸入要連上網路，請檢查網路後再試。",
};

export default function TextField({
  label,
  value,
  onChange,
  placeholder,
  starters = [],
  optional = false,
  maxLength = 10000,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  starters?: string[];
  optional?: boolean;
  maxLength?: number;
}) {
  const id = useId();
  const [listening, setListening] = useState(false);
  const [tip, setTip] = useState("");
  const rec = useRef<Recognition | null>(null);
  const latest = useRef(value);
  latest.current = value;
  useEffect(() => () => rec.current?.stop(), []);

  const stop = () => {
    try {
      rec.current?.stop();
    } catch {
      /* 已經停了 */
    }
  };

  const mic = () => {
    if (listening) {
      stop();
      return;
    }
    const SR = speechCtor();
    if (!SR) {
      setTip(
        "😢 這台裝置的瀏覽器不能用說的輸入。可以點輸入框，再按鍵盤上的 🎤 麥克風鍵（iPad、手機的鍵盤都有）。",
      );
      return;
    }
    const r = new SR();
    r.lang = "zh-TW";
    r.interimResults = true;
    r.continuous = true;
    r.maxAlternatives = 1;
    const base = latest.current;
    r.onresult = (e) => {
      let said = "";
      for (let k = 0; k < e.results.length; k++)
        said += e.results[k][0].transcript;
      onChange((base + said).slice(0, maxLength));
    };
    r.onerror = (e) =>
      setTip(
        errorTips[e.error] ??
          "😢 用說的輸入出了點問題，請再按一次 🎤，或用打字的。",
      );
    r.onend = () => {
      if (rec.current === r) {
        rec.current = null;
        setListening(false);
        setTip((t) =>
          t.startsWith("🎙️") ? "✅ 說完了！看看文字對不對，可以再修改。" : t,
        );
      }
    };
    try {
      r.start();
      rec.current = r;
      setListening(true);
      setTip("🎙️ 請說話…說完按 ⏹️ 停止");
    } catch {
      setTip("😢 麥克風開不起來，請再試一次，或用打字的。");
    }
  };

  return (
    <div className="text-field">
      <div className="text-field-head">
        <label htmlFor={id}>{label}</label>
        {optional && <span className="optional-tag">選填</span>}
      </div>
      {starters.length > 0 && (
        <div className="starters" role="group" aria-label="句子開頭">
          {starters.map((s) => (
            <button
              type="button"
              key={s}
              className="starter"
              onClick={() =>
                onChange(
                  (value && !value.endsWith("\n") ? value + "\n" : value) + s,
                )
              }
            >
              {s}
            </button>
          ))}
        </div>
      )}
      <div className="text-field-row">
        <textarea
          id={id}
          value={value}
          maxLength={maxLength}
          placeholder={placeholder}
          onChange={(e) => onChange(e.target.value)}
        />
        <button
          type="button"
          className={"mic" + (listening ? " on" : "")}
          aria-pressed={listening}
          aria-label={`用說的輸入${label}`}
          title={`用說的輸入${label}`}
          onClick={mic}
        >
          {listening ? "⏹️" : "🎤"}
        </button>
      </div>
      <p className="micro mic-tip" aria-live="polite">
        {tip || "🎤 按麥克風可以用說的，說完再按一次停止。"}
      </p>
    </div>
  );
}
