import { useId } from "react";
export default function Scene({
  view = "正面",
  className = "",
}: {
  view?: string;
  className?: string;
}) {
  const id = useId().replace(/:/g, "");
  return (
    <svg
      className={className}
      viewBox="0 0 900 600"
      role="img"
      aria-label={`竹山菸草站${view}教學示意插畫，非歷史照片`}
    >
      <defs>
        <pattern
          id={id + "tile"}
          width="28"
          height="15"
          patternUnits="userSpaceOnUse"
        >
          <path
            d="M0 14h28M14 0v14"
            fill="none"
            stroke="#29483f"
            strokeWidth="2"
          />
        </pattern>
        <pattern
          id={id + "wood"}
          width="20"
          height="20"
          patternUnits="userSpaceOnUse"
        >
          <path d="M0 0v20M10 0v20" stroke="#c0a77d" strokeWidth="1" />
        </pattern>
      </defs>
      <ellipse cx="468" cy="469" rx="312" ry="55" fill="#244b3d" opacity=".1" />
      <path d="M45 442 454 259 866 459 466 591Z" fill="#c8c9aa" />
      <path d="m89 449 367-161 355 170-348 98Z" fill="#e5d9b6" />
      <path d="m480 500 236-112 100 51-240 112Z" fill="#f5edcf" />
      <path d="M199 289 491 166 707 277 416 408Z" fill="#735642" />
      <path d="M199 289 416 397 416 488 199 380Z" fill="#b39a71" />
      <path d="M416 397 707 267 707 362 416 488Z" fill="#dbc7a0" />
      <path d="M416 397 707 267 707 362 416 488Z" fill={`url(#${id}wood)`} />
      <path d="m178 286 300-151 255 129-313 151Z" fill="#3b5b50" />
      <path d="m178 286 300-151 255 129-313 151Z" fill={`url(#${id}tile)`} />
      <path d="m478 135-47 147-11 133 313-151Z" fill="#2c493f" opacity=".4" />
      <path
        d="m178 286 242 129 313-151"
        fill="none"
        stroke="#203e35"
        strokeWidth="10"
      />
      <path d="m478 135 255 129" stroke="#64786a" strokeWidth="8" />
      {[0, 1, 2, 3, 4].map((v) => (
        <g key={v} transform={`translate(${445 + v * 49} ${401 - v * 22})`}>
          <path
            d="M0 0 32-14v47L0 47Z"
            fill="#5a7165"
            stroke="#725b41"
            strokeWidth="5"
          />
          <path d="m16-7 0 47M0 23 32-14" stroke="#c5d1b7" strokeWidth="2" />
        </g>
      ))}
      <path d="m224 321 54 27v66l-54-27Z" fill="#5a4937" />
      <path
        d="m296 359 66 33v36l-66-33Z"
        fill="#64796a"
        stroke="#725b41"
        strokeWidth="5"
      />
      <path d="m329 375 0 36" stroke="#d6d7b9" strokeWidth="3" />
      <path
        d="m206 379 210 108 289-125"
        fill="none"
        stroke="#987a56"
        strokeWidth="9"
      />
      <path
        d="m216 401 198 101 307-131"
        fill="none"
        stroke="#a79b80"
        strokeWidth="10"
      />
      <path
        d="m208 412 206 104 316-137"
        fill="none"
        stroke="#beb395"
        strokeWidth="12"
      />
      {[0, 1, 2].map((v) => (
        <g key={v} transform={`translate(${115 + v * 33} ${355 - v * 26})`}>
          <path d="M0 40 0-98" stroke="#4d6441" strokeWidth="7" />
          <path
            d="m0-85-25-25M0-55 28-23M0-30-28-22"
            stroke="#4d6441"
            strokeWidth="4"
          />
          <ellipse
            cx="-18"
            cy="-101"
            rx="25"
            ry="9"
            transform="rotate(35 -18 -101)"
            fill="#718e59"
          />
          <ellipse
            cx="20"
            cy="-75"
            rx="28"
            ry="9"
            transform="rotate(-30 20 -75)"
            fill="#53764d"
          />
        </g>
      ))}
      <g transform="translate(734 383)">
        <path d="M0 66V-62" stroke="#6e6447" strokeWidth="9" />
        <circle cy="-64" r="45" fill="#70835b" />
        <circle cx="30" cy="-46" r="32" fill="#81996a" />
        <circle cx="-30" cy="-40" r="30" fill="#56754e" />
      </g>
      <g transform="translate(552 481)">
        <path d="m0 0 55-25 29 15-55 25Z" fill="#977c53" />
        <path d="M8 4v18M71-7v17" stroke="#4b5e46" strokeWidth="5" />
      </g>
      <g transform="translate(345 475)">
        <path d="M-7 10-10 35M6 10l5 25" stroke="#415e52" strokeWidth="7" />
        <path d="M-12-9 0-17l13 8-6 23H-8Z" fill="#d49a42" />
        <circle cy="-27" r="11" fill="#d9b08b" />
        <path d="M-15-29 0-42l16 13Z" fill="#f1deaa" />
      </g>
      {view === "室內" && (
        <g>
          <rect
            x="190"
            y="175"
            width="540"
            height="270"
            rx="8"
            fill="#dbca9f"
          />
          <path
            d="m190 175 270 75 270-75M190 175l270 190 270-190M460 250v195"
            fill="none"
            stroke="#796142"
            strokeWidth="14"
          />
          <path d="M250 310h120v90H250Z" fill="#668275" />
          <path
            d="M540 360h100v14H540M550 374v53M630 374v53"
            stroke="#795c3b"
            strokeWidth="10"
          />
        </g>
      )}
    </svg>
  );
}
