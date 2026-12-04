import { afterAll, describe, expect, it } from "@jest/globals";
import path from "node:path";
import { createMigratedTestDatabase } from "@/testing/pgliteClient";
import { applyMigrations, readMigrations } from "./migrations";

describe("migrations", () => {
  const database = createMigratedTestDatabase();

  afterAll(async () => (await database).close());

  it("creates the catalog tables", async () => {
    const { sql } = await database;
    const tables = await sql.query<{ table_name: string }>(
      "select table_name from information_schema.tables where table_schema = 'public' order by table_name",
    );
    expect(tables.map((row) => row.table_name)).toEqual(["catalog_versions", "catalogs", "failed_attempts", "schema_migrations", "sessions"]);
  });

  it("does not apply a migration twice", async () => {
    const { sql } = await database;
    const migrations = await readMigrations(path.join(process.cwd(), "db", "migrations"));
    expect(await applyMigrations(sql, migrations)).toEqual([]);
  });
});
