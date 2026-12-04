"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { useAppData } from "@/components/AppData";
import { EmptyCatalogNotice } from "@/components/catalogs/EmptyCatalogNotice";
import { ToggleButton } from "@/components/Controls";
import { CategoryStripe, CategoryFilter } from "@/components/Category";
import { Star } from "@/components/Icons";
import { normalize } from "@/lib/names";
import { CATEGORY_LABEL, type Category } from "@/lib/schema";
import { entryPath } from "@/lib/paths";

export default function Lookup() {
  const { catalog, bookmarks, toggleBookmark } = useAppData();
  const [search, setSearch] = useState("");
  const [categories, setCategories] = useState<Category[]>([]);
  const [district, setDistrict] = useState("");
  const [onlyBookmarked, setOnlyBookmarked] = useState(false);

  const districts = useMemo(
    () => [...new Set(catalog.entries.map((e) => e.district).filter((o): o is string => !!o))].sort((a, b) => a.localeCompare(b, "de")),
    [catalog],
  );

  const hit = useMemo(() => {
    const q = normalize(search);
    return catalog.entries.filter((e) => {
      if (categories.length && !categories.includes(e.category)) return false;
      if (district && e.district !== district) return false;
      if (onlyBookmarked && !bookmarks.includes(e.id)) return false;
      if (!q) return true;
      return [e.name, e.sourceName, e.street, e.district, ...e.aliases].some((t) => t && normalize(t).includes(q));
    });
  }, [catalog, search, categories, district, onlyBookmarked, bookmarks]);

  return (
    <div>
      {catalog.demo && (
        <p className="mb-4 border-l-4 border-warn pl-3 text-[15px]">
          Du siehst den <strong>Demo-Katalog</strong> mit frei gewählten Beispielzielen. Den Katalog deiner Feuerwehr findest
          du unter{" "}
          <Link href="/kataloge/" className="underline underline-offset-2">
            öffentliche Kataloge
          </Link>
          , mit{" "}
          <Link href="/freischalten/" className="underline underline-offset-2">
            Kennung und Code
          </Link>{" "}
          oder als Datei unter{" "}
          <Link href="/katalog/" className="underline underline-offset-2">
            Einstellungen
          </Link>
          .
        </p>
      )}

      <label htmlFor="search" className="sr-only">
        Straße oder Objekt suchen
      </label>
      <input
        id="search"
        type="search"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        placeholder="Straße oder Objekt suchen"
        autoComplete="off"
        className="w-full h-12 px-3 border border-ink bg-surface text-[17px] placeholder:text-muted"
      />

      <div className="mt-3">
        <CategoryFilter selected={categories} onValueChange={setCategories} legend="Kategorien" legendHidden>
          <ToggleButton isOn={onlyBookmarked} onClick={() => setOnlyBookmarked((x) => !x)} className="inline-flex items-center gap-1.5">
            <Star solid={onlyBookmarked} className="w-4 h-4" /> Gemerkt
          </ToggleButton>
        </CategoryFilter>
      </div>

      {districts.length > 0 && (
        <div className="mt-3 flex items-center gap-2">
          <label htmlFor="district" className="text-[15px] text-muted">
            Ortsteil
          </label>
          <select
            id="district"
            value={district}
            onChange={(e) => setDistrict(e.target.value)}
            className="h-10 px-2 border border-rule bg-surface"
          >
            <option value="">alle</option>
            {districts.map((o) => (
              <option key={o}>{o}</option>
            ))}
          </select>
        </div>
      )}

      <p className="mt-4 mb-1 text-[15px] text-muted" aria-live="polite">
        {hit.length} {hit.length === 1 ? "Eintrag" : "Einträge"}
      </p>

      <ul className="border-t border-rule">
        {hit.map((e) => {
          const bookmarked = bookmarks.includes(e.id);
          return (
            <li key={e.id} className="flex items-stretch border-b border-rule">
              <CategoryStripe category={e.category} />
              <Link href={entryPath(e.id)} className="flex-1 min-w-0 py-2.5 pl-3 pr-2 hover:bg-ink/4">
                <span className="flex items-baseline gap-2">
                  <span className="font-medium truncate">{e.name}</span>
                </span>
                <span className="block text-[15px] text-muted truncate">
                  {CATEGORY_LABEL[e.category]} {e.number}
                  {e.district ? ` · ${e.district}` : ""}
                  {e.street ? ` · ${e.street}` : ""}
                </span>
              </Link>
              <button
                type="button"
                onClick={() => toggleBookmark(e.id)}
                aria-pressed={bookmarked}
                aria-label={bookmarked ? `${e.name} nicht mehr merken` : `${e.name} merken`}
                className="w-12 flex items-center justify-center text-muted hover:text-ink"
              >
                <Star solid={bookmarked} className={`w-5 h-5 ${bookmarked ? "text-accent" : ""}`} />
              </button>
            </li>
          );
        })}
      </ul>
      {catalog.entries.length === 0 ? (
        <EmptyCatalogNotice className="my-6" />
      ) : (
        hit.length === 0 && <p className="py-6 text-muted">Nichts gefunden. Filter oder Suchbegriff ändern.</p>
      )}

    </div>
  );
}
