interface BrandIconProps {
  size?: number;
  className?: string;
}

/** White mark for use on blue backgrounds (FAB, etc.) */
export function BrandMark({ size = 22 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path fill="#FFFFFF" d="M5 4h14v3H13v13H11V7H5V4z" />
      <rect x="16" y="12" width="1.5" height="6" rx="0.75" fill="#DBEAFE" />
    </svg>
  );
}

/** BlueHour brand mark — stylized "T" with cursor in rounded blue square */
export function BrandIcon({ size = 36, className }: BrandIconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 128 128"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <rect width="128" height="128" rx="28" fill="#2563EB" />
      <path fill="#FFFFFF" d="M36 34h56v16H74v44H54V50H36V34z" />
      <rect x="80" y="68" width="5" height="22" rx="2.5" fill="#DBEAFE" />
    </svg>
  );
}
