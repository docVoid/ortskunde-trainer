import type { ServerConfig } from "./config";
import type { SqlClient } from "./db/sqlClient";

export interface Services {
  sql: SqlClient;
  config: Pick<ServerConfig, "tokenSecret" | "codePepper" | "adminPassword" | "relaxedCreationLimit">;
  now: () => Date;
}
