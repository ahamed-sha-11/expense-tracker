// Small line icons drawn with SVG, so the app needs no icon font or CDN.

import type { ReactNode } from "react";

interface IconProps {
  className?: string;
}

function Svg({ className, children, strokeWidth = 1.8 }: IconProps & { children: ReactNode; strokeWidth?: number }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {children}
    </svg>
  );
}

export function ChevronIcon(props: IconProps) {
  return <Svg {...props} strokeWidth={2}><path d="m6 9 6 6 6-6" /></Svg>;
}

export function CalendarIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <rect x="3" y="5" width="18" height="16" rx="3" />
      <path d="M3 10h18M8 3v4M16 3v4" />
    </Svg>
  );
}

export function HomeIcon(props: IconProps) {
  return <Svg {...props}><path d="M3 11 12 4l9 7" /><path d="M5 10v10h14V10" /></Svg>;
}

export function CardIcon(props: IconProps) {
  return <Svg {...props}><rect x="3" y="5" width="18" height="14" rx="2" /><path d="M3 10h18" /></Svg>;
}

export function ChatIcon(props: IconProps) {
  return <Svg {...props}><path d="M4 5h16v11H9l-5 4z" /></Svg>;
}

export function SlidersIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M4 7h10M18 7h2M4 17h4M12 17h8" />
      <circle cx="16" cy="7" r="2" />
      <circle cx="10" cy="17" r="2" />
    </Svg>
  );
}

export function LeafIcon(props: IconProps) {
  return <Svg {...props}><path d="M5 19c0-8 6-14 15-14 0 9-6 15-14 15" /><path d="M5 19 13 11" /></Svg>;
}

export function ArrowInIcon(props: IconProps) {
  return <Svg {...props}><path d="M17 7 7 17M7 9v8h8" /></Svg>;
}

export function ArrowOutIcon(props: IconProps) {
  return <Svg {...props}><path d="M7 17 17 7M9 7h8v8" /></Svg>;
}

export function PersonInIcon(props: IconProps) {
  return <Svg {...props}><circle cx="9" cy="8" r="3" /><path d="M3 19c0-3 3-5 6-5M15 12l3 3 3-3M18 15V8" /></Svg>;
}

export function PersonOutIcon(props: IconProps) {
  return <Svg {...props}><circle cx="9" cy="8" r="3" /><path d="M3 19c0-3 3-5 6-5M15 11l3-3 3 3M18 8v7" /></Svg>;
}

export function WalletIcon(props: IconProps) {
  return <Svg {...props}><rect x="3" y="6" width="18" height="13" rx="2" /><path d="M16 12h2M3 10h18" /></Svg>;
}

export function PlusIcon(props: IconProps) {
  return <Svg {...props} strokeWidth={2}><path d="M12 5v14M5 12h14" /></Svg>;
}

export function ArrowUpIcon(props: IconProps) {
  return <Svg {...props} strokeWidth={2}><path d="M12 19V5M6 11l6-6 6 6" /></Svg>;
}

export function LendIcon(props: IconProps) {
  return <Svg {...props}><circle cx="9" cy="8" r="3" /><path d="M3 19c0-3 3-5 6-5M15 12h6M18 9v6" /></Svg>;
}

export function CloseIcon(props: IconProps) {
  return <Svg {...props} strokeWidth={2}><path d="M6 6l12 12M18 6 6 18" /></Svg>;
}
