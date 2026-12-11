/**
 * CodeForge-Emblem: flache Kobalt-Fläche mit dem weißen Signet `</>` über
 * einer Amboss-Kante (gleichzeitig Terminal-Cursor). Identisch mit `public/favicon.svg`.
 */
export function BrandMark({ size = 32 }: { size?: number }) {
  return (
    <svg
      className="brand-mark"
      width={size}
      height={size}
      viewBox="0 0 32 32"
      aria-hidden="true"
      focusable="false"
    >
      <rect width="32" height="32" rx="8" fill="#2563eb" />
      <g
        fill="none"
        stroke="#ffffff"
        strokeWidth="2.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M11.5 8 L6.5 13.5 L11.5 19" />
        <path d="M20.5 8 L25.5 13.5 L20.5 19" />
        <path d="M17.75 6.5 L14.25 20.5" />
      </g>
      <rect x="9" y="23" width="14" height="2.75" rx="1.375" fill="#ffffff" />
    </svg>
  );
}

export default BrandMark;
