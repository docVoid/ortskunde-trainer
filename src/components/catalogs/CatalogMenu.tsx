"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useId, useRef, useState } from "react";
import { Check, ChevronDown, Library } from "lucide-react";
import type { StoredCatalog } from "@/lib/catalogLibrary";
import { useCatalogs } from "./CatalogProvider";

const ICON_STROKE_WIDTH = 1.7;
const MENU_LINK_CLASS = "block px-4 py-3 hover:bg-ink/5";

const CATALOG_LINKS = [
  { href: "/katalog/", label: "Kataloge verwalten" },
  { href: "/kataloge/", label: "Öffentliche Kataloge" },
  { href: "/freischalten/", label: "Mit Kennung und Code freischalten" },
];

function entryCountLabel(stored: StoredCatalog): string {
  const count = stored.catalog.entries.length;
  return count === 1 ? "1 Eintrag" : `${count} Einträge`;
}

function useDismiss(open: boolean, close: () => void, container: React.RefObject<HTMLElement | null>) {
  useEffect(() => {
    if (!open) return;
    const closeOnOutsidePointer = (event: PointerEvent) => {
      if (!container.current?.contains(event.target as Node)) close();
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") close();
    };
    document.addEventListener("pointerdown", closeOnOutsidePointer);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("pointerdown", closeOnOutsidePointer);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [open, close, container]);
}

function MenuTriggerLabel({ active }: { active: StoredCatalog }) {
  if (active.catalog.demo) return <span className="text-warn">Demo</span>;
  return (
    <>
      <span className="sm:hidden">Katalog</span>
      <span className="hidden sm:inline truncate max-w-56">{active.catalog.name}</span>
    </>
  );
}

function CatalogSwitchList({ catalogs, activeKey, onSelect }: { catalogs: StoredCatalog[]; activeKey: string; onSelect: (key: string) => void }) {
  return (
    <ul className="max-h-64 overflow-y-auto">
      {catalogs.map((stored) => {
        const isActive = stored.key === activeKey;
        return (
          <li key={stored.key}>
            <button
              type="button"
              aria-current={isActive ? "true" : undefined}
              onClick={() => onSelect(stored.key)}
              className="w-full flex items-start gap-3 px-4 py-3 text-left hover:bg-ink/5"
            >
              <Check aria-hidden className={`w-5 h-5 mt-0.5 shrink-0 ${isActive ? "text-accent" : "invisible"}`} strokeWidth={ICON_STROKE_WIDTH} />
              <span className="min-w-0">
                <span className={`block break-words ${isActive ? "font-semibold" : ""}`}>{stored.catalog.demo ? "Demo-Katalog" : stored.catalog.name}</span>
                <span className="block text-[14px] text-muted">{entryCountLabel(stored)}</span>
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}

export function CatalogMenu() {
  const { catalogs, active, activate } = useCatalogs();
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const container = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const panelId = useId();

  const close = useCallback(() => setOpen(false), []);
  useDismiss(open, close, container);
  useEffect(close, [path, close]);

  const select = async (key: string) => {
    await activate(key);
    close();
    trigger.current?.focus();
  };

  return (
    <div ref={container} className="min-w-0">
      <button
        ref={trigger}
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((value) => !value)}
        className="h-10 px-2 inline-flex items-center gap-1.5 min-w-0 text-[15px] hover:text-ink"
      >
        <Library aria-hidden className="w-5 h-5 shrink-0 text-muted" strokeWidth={ICON_STROKE_WIDTH} />
        <MenuTriggerLabel active={active} />
        <ChevronDown aria-hidden className={`w-4 h-4 shrink-0 text-muted transition-transform ${open ? "rotate-180" : ""}`} strokeWidth={ICON_STROKE_WIDTH} />
      </button>
      {open && (
        <div id={panelId} className="absolute right-4 top-full w-[min(22rem,calc(100vw-2rem))] border border-rule bg-paper shadow-lg">
          <p className="px-4 pt-3 pb-1 text-[13px] uppercase tracking-wide text-muted">Katalog wählen</p>
          <CatalogSwitchList catalogs={catalogs} activeKey={active.key} onSelect={select} />
          <nav aria-label="Kataloge" className="border-t border-rule text-[15px]">
            {CATALOG_LINKS.map(({ href, label }) => (
              <Link key={href} href={href} onClick={close} className={MENU_LINK_CLASS}>
                {label}
              </Link>
            ))}
          </nav>
        </div>
      )}
    </div>
  );
}
