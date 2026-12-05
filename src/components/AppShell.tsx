"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAppData } from "./AppData";
import { CatalogUpdateBanner } from "./catalogs/CatalogUpdateBanner";
import { SiteFooter } from "./SiteFooter";

const ICON_PROPS = {
  viewBox: "0 0 24 24",
  className: "w-6 h-6",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.7,
  "aria-hidden": true,
} as const;

function SearchIcon() {
  return (
    <svg {...ICON_PROPS}>
      <circle cx="10.5" cy="10.5" r="6.5" />
      <path d="m15.5 15.5 5.5 5.5" />
    </svg>
  );
}

function CardStackIcon() {
  return (
    <svg {...ICON_PROPS}>
      <rect x="3.5" y="6" width="14" height="13" />
      <path d="M7 3h13.5v13" />
    </svg>
  );
}

function ExamSheetIcon() {
  return (
    <svg {...ICON_PROPS}>
      <rect x="4.5" y="3" width="15" height="18" />
      <path d="M8 8h3v3H8zM13.5 9.5H17M8 14h3v3H8zM13.5 15.5H17" />
    </svg>
  );
}

function ChartIcon() {
  return (
    <svg {...ICON_PROPS}>
      <path d="M4 20V4M4 20h16M8 16v-4M12 16V8M16 16v-6" />
    </svg>
  );
}

const NAV = [
  {
    href: "/",
    label: "Nachschlagen",
    Icon: SearchIcon,
    active: (p: string) => p === "/" || p.startsWith("/eintrag") || p.startsWith("/editor"),
  },
  { href: "/lernen/", label: "Lernen", Icon: CardStackIcon, active: (p: string) => p.startsWith("/lernen") },
  { href: "/pruefung/", label: "Prüfung", Icon: ExamSheetIcon, active: (p: string) => p.startsWith("/pruefung") },
  { href: "/fortschritt/", label: "Fortschritt", Icon: ChartIcon, active: (p: string) => p.startsWith("/fortschritt") },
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
          <Link
            href="/katalog/"
            className={`text-[15px] truncate underline-offset-4 hover:underline ${path.startsWith("/katalog") ? "underline" : ""}`}
            title="Katalog, Import und Einstellungen"
          >
            {catalog.demo ? <span className="text-warn">Demo-Katalog</span> : catalog.name}
            <span className="text-muted"> · Einstellungen</span>
          </Link>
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
                  <Icon />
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
