import { describe, expect, it } from "@jest/globals";
import { sampleCatalog } from "@/testing/catalogFixtures";
import {
  acceptPendingUpdate,
  applyUpdateCheck,
  canApplyAutomatically,
  demoCatalog,
  fileCatalog,
  isDeviceCatalog,
  isUpdateCheckDue,
  localCatalog,
  newLocalCatalogId,
  migrateLegacyCatalog,
  onlineCatalog,
  progressPrefix,
  upsertCatalog,
  withEditedCatalog,
  withoutCatalog,
  withSharing,
  withUpdateResults,
  UPDATE_CHECK_INTERVAL_MS,
} from "./catalogLibrary";

const NOW = 1_800_000_000_000;

describe("progressPrefix", () => {
  it("keeps the legacy prefixes for demo and file catalogs", () => {
    expect(progressPrefix(demoCatalog(sampleCatalog({ demo: true })))).toBe("demo");
    expect(progressPrefix(fileCatalog(sampleCatalog({ name: "Musterstadt" })))).toBe("k:Musterstadt");
  });

  it("keeps file catalog progress when the catalog is renamed", () => {
    const stored = fileCatalog(sampleCatalog({ name: "Musterstadt" }));
    expect(progressPrefix(withEditedCatalog(stored, sampleCatalog({ name: "Neu" })))).toBe("k:Musterstadt");
  });

  it("uses the stable id for local catalogs", () => {
    expect(progressPrefix(localCatalog(sampleCatalog(), "abc"))).toBe("l:abc");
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

describe("local catalogs", () => {
  it("creates distinct keys and never marks the copy as demo", () => {
    const stored = localCatalog(sampleCatalog({ demo: true }), "abc");
    expect(stored.key).toBe("local:abc");
    expect(stored.origin).toBe("local");
    expect(stored.catalog.demo).toBe(false);
    expect(newLocalCatalogId(1, 0.5)).not.toBe(newLocalCatalogId(1, 0.25));
  });

  it("treats file and local catalogs as editable on the device only", () => {
    expect(isDeviceCatalog(localCatalog(sampleCatalog()))).toBe(true);
    expect(isDeviceCatalog(fileCatalog(sampleCatalog()))).toBe(true);
    expect(isDeviceCatalog(onlineCatalog("muster-ff", 1, sampleCatalog()))).toBe(false);
    expect(isDeviceCatalog(demoCatalog(sampleCatalog()))).toBe(false);
  });

  it("does not flag edits of local catalogs as local modifications", () => {
    const edited = withEditedCatalog(localCatalog(sampleCatalog()), sampleCatalog({ hint: "neu" }));
    expect(edited.locallyModified).toBeUndefined();
    expect(edited.catalog.hint).toBe("neu");
  });

  it("remembers where a local catalog was shared", () => {
    const shared = withSharing(localCatalog(sampleCatalog()), { slug: "muster-ff" });
    expect(shared.shared).toEqual({ slug: "muster-ff" });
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
