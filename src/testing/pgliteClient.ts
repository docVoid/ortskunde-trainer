import path from "node:path";
import { PGlite, type Transaction } from "@electric-sql/pglite";
import { applyMigrations, readMigrations } from "@/server/db/migrations";
import type { SqlClient } from "@/server/db/sqlClient";

const MIGRATIONS_DIRECTORY = path.join(process.cwd(), "db", "migrations");

type PgliteTarget = Pick<PGlite | Transaction, "query" | "exec">;

function queriesOn(target: PgliteTarget): Pick<SqlClient, "query" | "execute"> {
  return {
    async query<Row>(text: string, params: readonly unknown[] = []) {
      const result = await target.query<Row>(text, [...params]);
      return result.rows;
    },
    async execute(script: string) {
      await target.exec(script);
    },
  };
}

function transactionClient(transaction: Transaction): SqlClient {
  const client: SqlClient = { ...queriesOn(transaction), transaction: (work) => work(client) };
  return client;
}

export async function createMigratedTestDatabase(): Promise<{ sql: SqlClient; close: () => Promise<void> }> {
  const database = new PGlite();
  const sql: SqlClient = {
    ...queriesOn(database),
    transaction: (work) => database.transaction((transaction) => work(transactionClient(transaction))),
  };
  await applyMigrations(sql, await readMigrations(MIGRATIONS_DIRECTORY));
  return { sql, close: () => database.close() };
}
