import { describe, expect, it } from "@jest/globals";
import { sampleCatalog } from "@/testing/catalogFixtures";
import {
  acceptPendingUpdate,
  applyUpdateCheck,
  canApplyAutomatically,
  demoCatalog,
  fileCatalog,
  isUpdateCheckDue,
  migrateLegacyCatalog,
  onlineCatalog,
  progressPrefix,
  upsertCatalog,
  withEditedCatalog,
  withoutCatalog,
  withUpdateResults,
  UPDATE_CHECK_INTERVAL_MS,
} from "./catalogLibrary";

const NOW = 1_800_000_000_000;

describe("progressPrefix", () => {
  it("keeps the legacy prefixes for demo and file catalogs", () => {
    expect(progressPrefix(demoCatalog(sampleCatalog({ demo: true })))).toBe("demo");
    expect(progressPrefix(fileCatalog(sampleCatalog({ name: "Musterstadt" })))).toBe("k:Musterstadt");
  });

  it("uses the slug for online catalogs so renames keep progress", () => {
    expect(progressPrefix(onlineCatalog("muster-ff", 1, sampleCatalog({ name: "Anderer Name" })))).toBe("c:muster-ff");
  });
});

describe("migrateLegacyCatalog", () => {
  it("turns a stored legacy catalog into a file catalog", () => {
    const migrated = migrateLegacyCatalog(sampleCatalog({ name: "Alt" }));
    expect(migrated?.key).toBe("file:Alt");
    expect(migrated?.origin).toBe("file");
  });

  it("ignores the demo catalog and invalid data", () => {
    expect(migrateLegacyCatalog(sampleCatalog({ demo: true }))).toBeNull();
    expect(migrateLegacyCatalog({ nonsense: true })).toBeNull();
  });
});

describe("catalog list", () => {
  it("replaces catalogs with the same key and removes by key", () => {
    const first = fileCatalog(sampleCatalog({ name: "A" }));
    const replaced = fileCatalog(sampleCatalog({ name: "A", hint: "neu" }));
    const list = upsertCatalog(upsertCatalog([], first), replaced);
    expect(list).toHaveLength(1);
    expect(list[0].catalog.hint).toBe("neu");
    expect(withoutCatalog(list, "file:A")).toHaveLength(0);
  });
});

describe("update checks", () => {
  const stored = onlineCatalog("muster-ff", 3, sampleCatalog(), "token", NOW);

  it("is due only for online catalogs after the interval", () => {
    expect(isUpdateCheckDue(stored, NOW + 1)).toBe(false);
    expect(isUpdateCheckDue(stored, NOW + UPDATE_CHECK_INTERVAL_MS)).toBe(true);
    expect(isUpdateCheckDue(fileCatalog(sampleCatalog()), NOW + UPDATE_CHECK_INTERVAL_MS)).toBe(false);
  });

  it("keeps checking unavailable catalogs and recovers when they return", () => {
    const unavailable = applyUpdateCheck(stored, { kind: "unavailable" }, NOW);
    expect(unavailable.accessLoss).toBe("unavailable");
    expect(isUpdateCheckDue(unavailable, NOW + UPDATE_CHECK_INTERVAL_MS)).toBe(true);
    expect(applyUpdateCheck(unavailable, { kind: "unchanged" }, NOW).accessLoss).toBeUndefined();
  });

  it("applies check results to the current list without dropping catalogs added meanwhile", () => {
    const addedDuringCheck = fileCatalog(sampleCatalog({ name: "Neu" }));
    const current = [stored, addedDuringCheck];
    const next = withUpdateResults(current, [{ key: stored.key, result: { kind: "revoked" } }, { key: "online:removed", result: { kind: "unchanged" } }], NOW);
    expect(next.map((item) => item.key)).toEqual([stored.key, addedDuringCheck.key]);
    expect(next[0].accessLoss).toBe("revoked");
  });

  it("keeps the catalog when access is revoked", () => {
    const revoked = applyUpdateCheck(stored, { kind: "revoked" }, NOW);
    expect(revoked.accessLoss).toBe("revoked");
    expect(revoked.catalog).toBe(stored.catalog);
  });

  it("ignores network failures", () => {
    expect(applyUpdateCheck(stored, { kind: "failed" }, NOW + 5)).toBe(stored);
  });

  it("stores a new version as pending and accepts it later", () => {
    const newer = sampleCatalog({ hint: "Version 4" });
    const pending = applyUpdateCheck(stored, { kind: "updated", version: 4, catalog: newer }, NOW);
    expect(pending.catalog).toBe(stored.catalog);
    expect(canApplyAutomatically(pending)).toBe(true);
    const accepted = acceptPendingUpdate(pending);
    expect(accepted.version).toBe(4);
    expect(accepted.catalog.hint).toBe("Version 4");
    expect(accepted.pendingUpdate).toBeUndefined();
  });

  it("does not apply automatically over local edits", () => {
    const edited = withEditedCatalog(stored, sampleCatalog({ hint: "lokal" }));
    const pending = applyUpdateCheck(edited, { kind: "updated", version: 4, catalog: sampleCatalog() }, NOW);
    expect(edited.locallyModified).toBe(true);
    expect(canApplyAutomatically(pending)).toBe(false);
  });
});
