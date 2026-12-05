import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import type { SqlClient } from "./sqlClient";

export interface Migration {
  name: string;
  sql: string;
}

const MIGRATION_FILE = /^\d+_[a-z0-9_]+\.sql$/;

export async function readMigrations(directory: string): Promise<Migration[]> {
  const names = (await readdir(directory)).filter((name) => MIGRATION_FILE.test(name)).sort();
  return Promise.all(names.map(async (name) => ({ name, sql: await readFile(path.join(directory, name), "utf8") })));
}

export async function applyMigrations(client: SqlClient, migrations: Migration[]): Promise<string[]> {
  await client.execute("create table if not exists schema_migrations (name text primary key, applied_at timestamptz not null default now())");
  const applied = new Set((await client.query<{ name: string }>("select name from schema_migrations")).map((row) => row.name));
  const pending = migrations.filter((migration) => !applied.has(migration.name));
  for (const migration of pending) {
    await client.transaction(async (transaction) => {
      await transaction.execute(migration.sql);
      await transaction.query("insert into schema_migrations (name) values ($1)", [migration.name]);
    });
  }
  return pending.map((migration) => migration.name);
}
