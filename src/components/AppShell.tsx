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

function GearIcon() {
  return (
    <svg {...ICON_PROPS} className="w-5 h-5">
      <path
        strokeLinejoin="round"
        d="M19.42 10.34 L21.92 10.7 L21.92 13.3 L19.42 13.66 L18.42 16.07 L19.93 18.09 L18.09 19.93 L16.07 18.42 L13.66 19.42 L13.3 21.92 L10.7 21.92 L10.34 19.42 L7.93 18.42 L5.91 19.93 L4.07 18.09 L5.58 16.07 L4.58 13.66 L2.08 13.3 L2.08 10.7 L4.58 10.34 L5.58 7.93 L4.07 5.91 L5.91 4.07 L7.93 5.58 L10.34 4.58 L10.7 2.08 L13.3 2.08 L13.66 4.58 L16.07 5.58 L18.09 4.07 L19.93 5.91 L18.42 7.93Z"
      />
      <circle cx="12" cy="12" r="3.2" />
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
              <GearIcon />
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
