import type { SVGProps } from "react";

type IconProps = SVGProps<SVGSVGElement> & { size?: number };

function Frame({ size = 40, children, ...props }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}
    >
      {children}
    </svg>
  );
}

export function FocusIcon(props: IconProps) {
  return (
    <Frame {...props}>
      <path
        opacity=".4"
        d="M14 5H7a2 2 0 0 0-2 2v7m29-9h7a2 2 0 0 1 2 2v7M5 34v7a2 2 0 0 0 2 2h7m20 0h7a2 2 0 0 0 2-2v-7"
      />
      <circle cx="24" cy="23" r="12" />
      <path d="m33 32 7 7M18 18h12M18 23h12M18 28h7" />
      <circle cx="33" cy="12" r="3" fill="currentColor" stroke="none" />
    </Frame>
  );
}

export function EnvironmentIcon(props: IconProps) {
  return (
    <Frame {...props}>
      <path opacity=".4" d="M13 15v16m22-16v16M16 9h16M16 37h16" />
      <rect x="5" y="5" width="14" height="10" rx="3" />
      <rect x="29" y="5" width="14" height="10" rx="3" />
      <rect x="5" y="31" width="14" height="10" rx="3" />
      <rect x="29" y="31" width="14" height="10" rx="3" />
      <path d="m18 24 4 4 9-10" strokeWidth="2.5" />
      <circle cx="12" cy="10" r="1.5" fill="currentColor" />
      <circle cx="36" cy="36" r="1.5" fill="currentColor" />
    </Frame>
  );
}

export function TablesIcon(props: IconProps) {
  return (
    <Frame {...props}>
      <rect x="6" y="11" width="31" height="31" rx="4" />
      <path opacity=".4" d="M14 6h23a5 5 0 0 1 5 5v24" />
      <path d="M6 21h31M17 21v21M6 31h31" />
      <rect x="21" y="25" width="11" height="3" rx="1.5" fill="currentColor" stroke="none" />
      <circle cx="12" cy="16" r="1.5" fill="currentColor" stroke="none" />
    </Frame>
  );
}

export function PortableIcon(props: IconProps) {
  return (
    <Frame {...props}>
      <path opacity=".4" d="M8 30v10h32V30" />
      <path d="M24 6v23m-8-8 8 8 8-8" strokeWidth="2.5" />
      <path d="M16 36h16" />
    </Frame>
  );
}

export function ShieldIcon(props: IconProps) {
  return (
    <Frame {...props}>
      <path d="M24 5 40 11v11c0 10-6.4 17.2-16 21-9.6-3.8-16-11-16-21V11z" />
      <path opacity=".4" d="M24 12v24M15 17h18M15 31h18" />
      <path d="m17 24 5 5 9-10" strokeWidth="2.5" />
    </Frame>
  );
}

export function CacheIcon(props: IconProps) {
  return (
    <Frame {...props}>
      <path opacity=".4" d="M7 14h12M5 24h9M7 34h8" />
      <path d="M29 5 17 26h9l-3 17 15-23h-9z" strokeWidth="2" />
      <circle cx="40" cy="9" r="2.5" fill="currentColor" stroke="none" />
    </Frame>
  );
}

export function WindowsGlyph(props: IconProps) {
  return (
    <Frame {...props}>
      <path
        d="M6 10.5 21 8.4v14.1H6zM24 8 42 5.5v17H24zM6 25.5h15v14.1L6 37.5zM24 25.5h18v17L24 40z"
        fill="currentColor"
        stroke="none"
      />
    </Frame>
  );
}

export function MacGlyph(props: IconProps) {
  return (
    <Frame {...props} strokeWidth="2.4">
      <path d="M18 18h12v12H18zM18 18v-5a5 5 0 1 0-5 5zM30 18h5a5 5 0 1 0-5-5zM30 30v5a5 5 0 1 0 5-5zM18 30h-5a5 5 0 1 0 5 5z" />
    </Frame>
  );
}

export function LinuxGlyph(props: IconProps) {
  return (
    <Frame {...props}>
      <rect x="5" y="8" width="38" height="32" rx="7" />
      <path opacity=".4" d="M5 16h38" />
      <path d="m13 23 7 5-7 5M25 33h10" strokeWidth="2.6" />
    </Frame>
  );
}

export function GithubIcon({ size = 20, ...props }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
      {...props}
    >
      <path d="M12 .5C5.65.5.5 5.65.5 12c0 5.08 3.29 9.39 7.86 10.91.58.1.79-.25.79-.56 0-.28-.01-1.02-.02-2-3.2.7-3.87-1.54-3.87-1.54-.52-1.33-1.28-1.68-1.28-1.68-1.05-.72.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.76 2.7 1.25 3.36.96.1-.75.4-1.25.73-1.54-2.55-.29-5.23-1.28-5.23-5.68 0-1.26.45-2.28 1.18-3.09-.12-.29-.51-1.46.11-3.04 0 0 .97-.31 3.16 1.18a10.9 10.9 0 0 1 5.76 0c2.19-1.49 3.16-1.18 3.16-1.18.62 1.58.23 2.75.11 3.04.74.81 1.18 1.83 1.18 3.09 0 4.41-2.69 5.39-5.25 5.67.41.36.78 1.06.78 2.13 0 1.54-.01 2.78-.01 3.16 0 .31.21.67.8.56A11.51 11.51 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5Z" />
    </svg>
  );
}
