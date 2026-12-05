import { applyMigrations, readMigrations } from "../src/server/db/migrations.ts";
import { createPgClient } from "../src/server/db/pgClient.ts";

const MIGRATIONS_DIRECTORY = "db/migrations";

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) {
  console.error('DATABASE_URL is missing. Run "npm run setup-env" or provide it in the environment.');
  process.exit(1);
}

const client = createPgClient(databaseUrl);
const applied = await applyMigrations(client, await readMigrations(MIGRATIONS_DIRECTORY));
console.log(applied.length ? `Applied: ${applied.join(", ")}` : "Database is up to date.");
process.exit(0);
