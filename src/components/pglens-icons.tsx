import type { SVGProps } from 'react';

type IconProps = SVGProps<SVGSVGElement> & { size?: number };
function Frame({ size = 40, children, ...props }: IconProps) {
  return <svg width={size} height={size} viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props}>{children}</svg>;
}
export function FocusIcon(props: IconProps) { return <Frame {...props}><path opacity=".4" d="M14 5H7a2 2 0 0 0-2 2v7m29-9h7a2 2 0 0 1 2 2v7M5 34v7a2 2 0 0 0 2 2h7m20 0h7a2 2 0 0 0 2-2v-7"/><circle cx="24" cy="23" r="12"/><path d="m33 32 7 7M18 18h12M18 23h12M18 28h7"/><circle cx="33" cy="12" r="3" fill="currentColor" stroke="none"/></Frame>; }
export function EnvironmentIcon(props: IconProps) { return <Frame {...props}><path opacity=".4" d="M13 15v16m22-16v16M16 9h16M16 37h16"/><rect x="5" y="5" width="14" height="10" rx="3"/><rect x="29" y="5" width="14" height="10" rx="3"/><rect x="5" y="31" width="14" height="10" rx="3"/><rect x="29" y="31" width="14" height="10" rx="3"/><path d="m18 24 4 4 9-10" strokeWidth="2.5"/><circle cx="12" cy="10" r="1.5" fill="currentColor"/><circle cx="36" cy="36" r="1.5" fill="currentColor"/></Frame>; }
export function TablesIcon(props: IconProps) { return <Frame {...props}><rect x="6" y="11" width="31" height="31" rx="4"/><path opacity=".4" d="M14 6h23a5 5 0 0 1 5 5v24"/><path d="M6 21h31M17 21v21M6 31h31"/><rect x="21" y="25" width="11" height="3" rx="1.5" fill="currentColor" stroke="none"/><circle cx="12" cy="16" r="1.5" fill="currentColor" stroke="none"/></Frame>; }
export function PortableIcon(props: IconProps) { return <Frame {...props}><path opacity=".4" d="M8 30v10h32V30"/><path d="M24 6v23m-8-8 8 8 8-8" strokeWidth="2.5"/><path d="M16 36h16"/></Frame>; }
