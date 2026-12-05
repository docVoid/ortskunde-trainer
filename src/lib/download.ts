import { replaceUmlauts } from "./names";
import type { Catalog } from "./schema";

const URL_RELEASE_DELAY_MS = 1000;
const JSON_INDENT = 1;

export function fileSafeName(name: string, fallback: string): string {
  const base = replaceUmlauts(name.toLowerCase())
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  return base || fallback;
}

export function downloadBlob(fileName: string, blob: Blob): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), URL_RELEASE_DELAY_MS);
}

export function downloadCatalog(catalog: Catalog): void {
  const blob = new Blob([JSON.stringify(catalog, null, JSON_INDENT)], { type: "application/json" });
  downloadBlob(`${fileSafeName(catalog.name, "katalog")}.katalog.json`, blob);
}

export function downloadText(fileName: string, text: string): void {
  downloadBlob(fileName, new Blob([text], { type: "text/plain;charset=utf-8" }));
}
