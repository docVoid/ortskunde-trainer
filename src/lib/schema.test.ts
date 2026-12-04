import { describe, expect, it } from "@jest/globals";
import demo from "@/data/demo-catalog.json";
import { validateCatalog } from "./schema";

describe("validateCatalog", () => {
  it("accepts the demo catalog", () => {
    const r = validateCatalog(demo);
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.catalog.demo).toBe(true);
      expect(r.catalog.entries.length).toBe(12);
      expect(r.catalog.entries.flatMap((e) => e.approaches).every((a) => a.status === "unverified")).toBe(true);
    }
  });

  it("reports foreign files clearly", () => {
    const r = validateCatalog({ foo: 1 });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.errors.join(" ")).toMatch(/keine Katalogdatei/);
  });

  it("names the affected entry", () => {
    const broken = structuredClone(demo) as { entries: { category: string }[] };
    broken.entries[2].category = "purple";
    const r = validateCatalog(broken);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.errors[0]).toMatch(/^Eintrag 3 „.+“, Feld category/);
  });

  it("detects duplicate ids", () => {
    const broken = structuredClone(demo) as { entries: { id: string }[] };
    broken.entries[1].id = broken.entries[0].id;
    const r = validateCatalog(broken);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.errors.join(" ")).toMatch(/mehrfach/);
  });

  it("adds default rules when missing", () => {
    const without = structuredClone(demo) as Record<string, unknown>;
    delete without.rules;
    const r = validateCatalog(without);
    expect(r.ok && r.catalog.rules.count).toEqual({ green: 8, yellow: 4, red: 4, blue: 2 });
  });
});
