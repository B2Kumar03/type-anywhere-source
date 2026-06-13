import type { ReactNode } from 'react';

interface IconProps {
  size?: number;
  className?: string;
  strokeWidth?: number;
}

function Icon({
  size = 16,
  className,
  strokeWidth = 1.75,
  children,
}: IconProps & { children: ReactNode }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <g stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round">
        {children}
      </g>
    </svg>
  );
}

export function IconSun({ size, className, strokeWidth }: IconProps) {
  return (
    <Icon size={size} className={className} strokeWidth={strokeWidth}>
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41" />
    </Icon>
  );
}

export function IconMoon({ size, className, strokeWidth }: IconProps) {
  return (
    <Icon size={size} className={className} strokeWidth={strokeWidth}>
      <path d="M21 14.5A8.5 8.5 0 1 1 9.5 3a6.5 6.5 0 1 0 11.5 11.5z" />
    </Icon>
  );
}

export function IconPlay({ size = 16, className }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <polygon points="8,5 19,12 8,19" fill="currentColor" />
    </svg>
  );
}

export function IconCode({ size, className, strokeWidth }: IconProps) {
  return (
    <Icon size={size} className={className} strokeWidth={strokeWidth}>
      <path d="M16 18l6-6-6-6M8 6l-6 6 6 6" />
    </Icon>
  );
}

export function IconX({ size, className, strokeWidth }: IconProps) {
  return (
    <Icon size={size} className={className} strokeWidth={strokeWidth}>
      <path d="M18 6L6 18M6 6l12 12" />
    </Icon>
  );
}

export function IconDownload({ size, className, strokeWidth }: IconProps) {
  return (
    <Icon size={size} className={className} strokeWidth={strokeWidth}>
      <path d="M12 3v12M7 10l5 5 5-5M5 21h14" />
    </Icon>
  );
}

export function IconTrash({ size, className, strokeWidth }: IconProps) {
  return (
    <Icon size={size} className={className} strokeWidth={strokeWidth}>
      <path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14" />
    </Icon>
  );
}

export function IconCheck({ size, className, strokeWidth }: IconProps) {
  return (
    <Icon size={size} className={className} strokeWidth={strokeWidth}>
      <path d="M20 6L9 17l-5-5" />
    </Icon>
  );
}

export function IconRotateCw({ size, className, strokeWidth }: IconProps) {
  return (
    <Icon size={size} className={className} strokeWidth={strokeWidth}>
      <path d="M21 12a9 9 0 1 1-2.64-6.36M21 3v6h-6" />
    </Icon>
  );
}

export function IconBarChart({ size, className, strokeWidth }: IconProps) {
  return (
    <Icon size={size} className={className} strokeWidth={strokeWidth}>
      <path d="M4 20V10M10 20V4M16 20v-8M22 20H2" />
    </Icon>
  );
}

export function IconKeyboard({ size, className, strokeWidth }: IconProps) {
  return (
    <Icon size={size} className={className} strokeWidth={strokeWidth}>
      <rect x="2" y="6" width="20" height="12" rx="2" />
      <path d="M6 10h.01M10 10h.01M14 10h.01M18 10h.01M8 14h8" />
    </Icon>
  );
}

export function IconTrophy({ size, className, strokeWidth }: IconProps) {
  return (
    <Icon size={size} className={className} strokeWidth={strokeWidth}>
      <path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0V4zM7 4H4v2a3 3 0 0 0 3 3M17 4h3v2a3 3 0 0 1-3 3" />
    </Icon>
  );
}

export function IconTrendingUp({ size, className, strokeWidth }: IconProps) {
  return (
    <Icon size={size} className={className} strokeWidth={strokeWidth}>
      <path d="M3 3v18h18M7 14l4-4 4 4 6-6" />
    </Icon>
  );
}

export function IconSettings({ size, className, strokeWidth }: IconProps) {
  return (
    <Icon size={size} className={className} strokeWidth={strokeWidth}>
      <circle cx="12" cy="12" r="3" />
      <path d="M12 2v2M12 20v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M2 12h2M20 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42" />
    </Icon>
  );
}

export function IconFlame({ size, className, strokeWidth }: IconProps) {
  return (
    <Icon size={size} className={className} strokeWidth={strokeWidth}>
      <path d="M12 22c-4-2-7-6-7-10a7 7 0 0 1 13-3 7 7 0 0 1-6 13z" />
    </Icon>
  );
}

export function IconBook({ size, className, strokeWidth }: IconProps) {
  return (
    <Icon size={size} className={className} strokeWidth={strokeWidth}>
      <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
      <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
    </Icon>
  );
}

export function IconAward({ size, className, strokeWidth }: IconProps) {
  return (
    <Icon size={size} className={className} strokeWidth={strokeWidth}>
      <circle cx="12" cy="8" r="5" />
      <path d="M8.5 13.5L7 22l5-3 5 3-1.5-8.5" />
    </Icon>
  );
}

export function IconStar({ size, className, strokeWidth }: IconProps) {
  return (
    <Icon size={size} className={className} strokeWidth={strokeWidth}>
      <path d="M12 2l3.09 6.26L22 9.27l-5 4.87L18.18 22 12 18.56 5.82 22 7 14.14l-5-4.87 6.91-1.01L12 2z" />
    </Icon>
  );
}

export function IconChevronRight({ size, className, strokeWidth }: IconProps) {
  return (
    <Icon size={size} className={className} strokeWidth={strokeWidth}>
      <path d="M9 18l6-6-6-6" />
    </Icon>
  );
}

export function IconShare({ size, className, strokeWidth }: IconProps) {
  return (
    <Icon size={size} className={className} strokeWidth={strokeWidth}>
      <path d="M4 12v7a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-7M16 6l-4-4-4 4M12 2v13" />
    </Icon>
  );
}
