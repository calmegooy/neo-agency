import type { ReactNode } from "react";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";

export function PublicPageShell({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <div className={`neo-public-page ${className}`.trim()}>
      <a className="neo-skip-link" href="#main">Lewati navigasi</a>
      <SiteHeader />
      <main id="main" className="neo-public-main">{children}</main>
      <SiteFooter backToTopHref="#main" />
    </div>
  );
}
