export function BrandMark({ size = 34 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className="shrink-0"
    >
      <defs>
        <linearGradient id="pcGrad" x1="4" y1="8" x2="44" y2="40" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#1D4ED8" />
          <stop offset="55%" stopColor="#4C1D95" />
          <stop offset="100%" stopColor="#BE185D" />
        </linearGradient>
      </defs>
      <rect x="6" y="8" width="36" height="25" rx="4" stroke="url(#pcGrad)" strokeWidth="3.2" fill="#FFFFFF" />
      <path d="M2 37.5H46L42.5 41.5H5.5L2 37.5Z" fill="url(#pcGrad)" />
      <text
        x="24"
        y="25.5"
        textAnchor="middle"
        fontFamily="Plus Jakarta Sans, system-ui, sans-serif"
        fontWeight="800"
        fontSize="15"
        fill="url(#pcGrad)"
        letterSpacing="-0.5"
      >
        PC
      </text>
    </svg>
  );
}
