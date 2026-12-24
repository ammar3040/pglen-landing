import Image from "next/image";
import type { ReactNode } from "react";

import { SITE_CONFIG } from "@/lib/site";

export const logoUrl = SITE_CONFIG.logoPath;

export function Brand({ priority = false }: { priority?: boolean }) {
  return (
    <span className="brand">
      <span className="brand-mark">
        <Image src={logoUrl} alt="" width={32} height={34} priority={priority} unoptimized />
      </span>
      <span className="brand-name">
        Pg<span>Lens</span>
      </span>
    </span>
  );
}

/** Mono section label in the form `{ LABEL }_`. */
export function Brace({ children }: { children: ReactNode }) {
  return (
    <span className="brace">
      <span aria-hidden="true">{"{"}</span>
      {children}
      <span aria-hidden="true">
        {"} "}
        <i>_</i>
      </span>
    </span>
  );
}
