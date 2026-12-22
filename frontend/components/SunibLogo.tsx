export function SunibLogo({ className = "h-10 w-auto" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 88 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-label="SUNIB"
    >
      {/* Stylized skyline matching the Figma SUNIB logo mark */}
      <path
        d="M8 54V33L21 26V36M21 36V19L33 13V33M33 33V11L53 4V34M53 34V22L68 25V34M68 34V28L79 31V54"
        stroke="#FFFFFF"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path d="M5 35H19" stroke="#FFFFFF" strokeWidth="1.6" />
      <rect x="25" y="24" width="3" height="3" fill="#FFFFFF" />
      <rect x="29" y="24" width="3" height="3" fill="#FFFFFF" />
      <rect x="61" y="27" width="3" height="2" fill="#FFFFFF" />
      <rect x="65" y="27" width="3" height="2" fill="#FFFFFF" />
      <rect x="11" y="29" width="2.5" height="2.5" fill="#FFFFFF" />
      <rect x="15" y="29" width="2.5" height="2.5" fill="#FFFFFF" />
      {/* Bold vertical bracket framing SUNIB */}
      <path d="M12 37V58M75 37V58" stroke="#FFFFFF" strokeWidth="2.2" />
      <text
        x="43.5"
        y="55"
        textAnchor="middle"
        fill="#FFFFFF"
        fontSize="21"
        fontWeight="800"
        letterSpacing="0.8"
        fontFamily="system-ui, -apple-system, sans-serif"
      >
        SUNIB
      </text>
    </svg>
  );
}
