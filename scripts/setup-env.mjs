import { randomBytes } from "node:crypto";
import { access, writeFile } from "node:fs/promises";

const ENV_FILE = ".env.local";
const DATABASE_PORT = 54329;
const DATABASE_NAME = "ortskunde";
const SECRET_BYTES = 32;

const randomSecret = () => randomBytes(SECRET_BYTES).toString("base64url");

const exists = await access(ENV_FILE).then(() => true, () => false);
if (exists) {
  console.error(`${ENV_FILE} already exists. Delete it first to generate new local secrets.`);
  process.exit(1);
}

const databasePassword = randomSecret();
const values = {
  POSTGRES_PASSWORD: databasePassword,
  POSTGRES_PORT: String(DATABASE_PORT),
  DATABASE_URL: `postgres://${DATABASE_NAME}:${databasePassword}@127.0.0.1:${DATABASE_PORT}/${DATABASE_NAME}`,
  TOKEN_SECRET: randomSecret(),
  CODE_PEPPER: randomSecret(),
  ADMIN_PASSWORD: randomSecret(),
};

await writeFile(ENV_FILE, Object.entries(values).map(([key, value]) => `${key}='${value}'`).join("\n") + "\n");
console.log(`Wrote ${ENV_FILE}. The local admin password is ADMIN_PASSWORD in that file.`);
