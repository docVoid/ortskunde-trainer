import { readServerConfig } from "./config";
import { createPgClient } from "./db/pgClient";
import type { Services } from "./services";

let services: Services | undefined;

export function defaultServices(): Services {
  if (!services) {
    const config = readServerConfig();
    services = { sql: createPgClient(config.databaseUrl), config, now: () => new Date() };
  }
  return services;
}
