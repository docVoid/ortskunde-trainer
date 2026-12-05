"use client";

import Link from "next/link";
import { ChartColumn, ClipboardList, Layers, Search, Settings } from "lucide-react";
import { usePathname } from "next/navigation";
import { useAppData } from "./AppData";
import { CatalogUpdateBanner } from "./catalogs/CatalogUpdateBanner";
import { SiteFooter } from "./SiteFooter";

const NAV_ICON_CLASS = "w-6 h-6";
const NAV_ICON_STROKE_WIDTH = 1.7;

const NAV = [
  {
    href: "/",
    label: "Nachschlagen",
    Icon: Search,
    active: (p: string) => p === "/" || p.startsWith("/eintrag") || p.startsWith("/editor"),
  },
  { href: "/lernen/", label: "Lernen", Icon: Layers, active: (p: string) => p.startsWith("/lernen") },
  { href: "/pruefung/", label: "Prüfung", Icon: ClipboardList, active: (p: string) => p.startsWith("/pruefung") },
  { href: "/fortschritt/", label: "Fortschritt", Icon: ChartColumn, active: (p: string) => p.startsWith("/fortschritt") },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const path = usePathname() || "/";
  const { catalog } = useAppData();

  return (
    <div className="min-h-dvh flex flex-col">
      <a href="#main-content" className="sr-only focus:not-sr-only focus:absolute focus:p-2 focus:bg-surface">
        Zum Inhalt springen
      </a>
      <header className="border-b border-rule bg-paper sticky top-0 z-20" style={{ paddingTop: "env(safe-area-inset-top)" }}>
        <div className="max-w-3xl mx-auto px-4 h-12 flex items-center justify-between gap-3">
          <Link href="/" className="heading text-xl tracking-tight">
            Ortskunde-Trainer
          </Link>
          <div className="flex items-center gap-1 min-w-0">
            <Link
              href="/katalog/"
              className={`text-[15px] truncate underline-offset-4 hover:underline ${path.startsWith("/katalog") ? "underline" : ""}`}
              title="Kataloge wechseln, erstellen und weitergeben"
            >
              <span className="text-muted">Katalog: </span>
              {catalog.demo ? <span className="text-warn">Demo</span> : catalog.name}
            </Link>
            <Link
              href="/einstellungen/"
              aria-label="Einstellungen"
              title="Einstellungen"
              aria-current={path.startsWith("/einstellungen") ? "page" : undefined}
              className="shrink-0 w-10 h-10 inline-flex items-center justify-center text-muted hover:text-ink aria-[current=page]:text-ink"
            >
              <Settings aria-hidden className="w-5 h-5" strokeWidth={NAV_ICON_STROKE_WIDTH} />
            </Link>
          </div>
        </div>
      </header>

      <main id="main-content" className="flex-1 w-full max-w-3xl mx-auto px-4 pt-4 pb-28">
        <CatalogUpdateBanner />
        {children}
        <SiteFooter />
      </main>

      <nav
        aria-label="Hauptnavigation"
        className="fixed bottom-0 inset-x-0 z-30 border-t border-rule bg-paper"
        style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
      >
        <ul className="max-w-3xl mx-auto grid grid-cols-4">
          {NAV.map(({ href, label, Icon, active: isActive }) => {
            const active = isActive(path);
            return (
              <li key={href}>
                <Link
                  href={href}
                  aria-current={active ? "page" : undefined}
                  className={`flex flex-col items-center justify-center gap-0.5 h-16 text-[13px] border-t-2 ${
                    active ? "border-accent text-ink font-semibold" : "border-transparent text-muted hover:text-ink"
                  }`}
                >
                  <Icon aria-hidden className={NAV_ICON_CLASS} strokeWidth={NAV_ICON_STROKE_WIDTH} />
                  {label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </div>
  );
}
