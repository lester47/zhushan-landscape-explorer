import type { ReactNode } from "react";
const drawings: ReactNode[] = [
  <>
    <path d="m3 5 6-2 6 2 6-2v16l-6 2-6-2-6 2Z" />
    <path d="M9 3v16m6-14v16" />
    <circle cx="15" cy="9" r="2" />
  </>,
  <>
    <circle cx="12" cy="12" r="9" />
    <path d="M12 6v6l4 2M5 5 3 3m16 2 2-2" />
  </>,
  <>
    <path d="M3 8h4l2-3h6l2 3h4v12H3Z" />
    <circle cx="12" cy="13.5" r="4" />
    <path d="M18 10h1" />
  </>,
  <>
    <path d="M21 11c0 4-4 7-9 7H7l-5 3 2-6c-1-1-2-2-2-4 0-4 4-7 10-7s9 3 9 7Z" />
    <path d="M7 10h10M7 14h6" />
  </>,
  <>
    <rect x="3" y="4" width="18" height="16" rx="2" />
    <path d="M12 4v16M5 16l3-4 3 4m3-2 2-3 3 5" />
    <circle cx="7" cy="8" r="1" />
  </>,
  <>
    <path d="m4 15 11-11 5 5L9 20H4Zm9-9 5 5M4 15l5 5" />
    <path d="m17 15 1 2 3 1-3 1-1 3-1-3-2-1 2-1Z" />
  </>,
];
export default function ResearchIcon({
  index,
  done = false,
}: {
  index: number;
  done?: boolean;
}) {
  return (
    <svg
      className="research-icon"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {done ? <path d="m5 12 4 4L19 6" /> : drawings[index % drawings.length]}
    </svg>
  );
}
