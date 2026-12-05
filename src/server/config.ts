interface RequiredConfig {
  databaseUrl: string;
  adminPassword: string;
  tokenSecret: string;
  codePepper: string;
}

export interface ServerConfig extends RequiredConfig {
  relaxedCreationLimit: boolean;
}

const MIN_SECRET_LENGTH = 32;
const MIN_HOSTED_ADMIN_PASSWORD_LENGTH = 16;
const HOSTING_MARKER = "VERCEL";
const DEVELOPMENT_ENVIRONMENT = "development";

const REQUIRED_VARIABLES = {
  databaseUrl: "DATABASE_URL",
  adminPassword: "ADMIN_PASSWORD",
  tokenSecret: "TOKEN_SECRET",
  codePepper: "CODE_PEPPER",
} as const satisfies Record<keyof RequiredConfig, string>;

const SECRET_KEYS: (keyof RequiredConfig)[] = ["tokenSecret", "codePepper"];

export function readServerConfig(env: Record<string, string | undefined> = process.env): ServerConfig {
  const entries = Object.entries(REQUIRED_VARIABLES).map(([key, name]) => [key, env[name]?.trim() ?? ""] as const);
  const missing = entries.filter(([, value]) => !value).map(([key]) => REQUIRED_VARIABLES[key as keyof RequiredConfig]);
  if (missing.length > 0) throw new Error(`Missing environment variables: ${missing.join(", ")}. Run "npm run setup-env" for local development.`);
  const config = Object.fromEntries(entries) as unknown as RequiredConfig;
  const weak = SECRET_KEYS.filter((key) => config[key].length < MIN_SECRET_LENGTH).map((key) => REQUIRED_VARIABLES[key]);
  if (weak.length > 0) throw new Error(`Environment variables too short (min ${MIN_SECRET_LENGTH} characters): ${weak.join(", ")}`);
  if (env[HOSTING_MARKER] && config.adminPassword.length < MIN_HOSTED_ADMIN_PASSWORD_LENGTH) {
    throw new Error(`${REQUIRED_VARIABLES.adminPassword} needs at least ${MIN_HOSTED_ADMIN_PASSWORD_LENGTH} characters when hosted.`);
  }
  return { ...config, relaxedCreationLimit: isLocalDevelopment(env) };
}

function isLocalDevelopment(env: Record<string, string | undefined>): boolean {
  return env.NODE_ENV === DEVELOPMENT_ENVIRONMENT && !env[HOSTING_MARKER];
}
