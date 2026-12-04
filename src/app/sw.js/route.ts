import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { OFFLINE_ROUTES } from "@/lib/appRoutes";

export const dynamic = "force-static";

const TEMPLATE_PATH = path.join(process.cwd(), "src", "service-worker", "sw-template.js");
const PUBLIC_DIR = path.join(process.cwd(), "public");
const BUILD_VERSION_RADIX = 36;
const PUBLIC_FILES_NOT_PRECACHED = [/^offline-map\//, /^sw\.js/, /\.map$/];

async function filesBelow(dir: string, prefix = ""): Promise<string[]> {
  const entries = await readdir(dir, { withFileTypes: true });
  const nested = await Promise.all(
    entries.map((entry) => {
      const relative = prefix ? `${prefix}/${entry.name}` : entry.name;
      return entry.isDirectory() ? filesBelow(path.join(dir, entry.name), relative) : Promise.resolve([relative]);
    }),
  );
  return nested.flat();
}

async function precachedPublicFiles(): Promise<string[]> {
  const files = await filesBelow(PUBLIC_DIR);
  return files
    .filter((file) => !PUBLIC_FILES_NOT_PRECACHED.some((pattern) => pattern.test(file)))
    .sort()
    .map((file) => `/${file}`);
}

function deploymentVersion(): string {
  return process.env.VERCEL_DEPLOYMENT_ID ?? process.env.VERCEL_GIT_COMMIT_SHA ?? Date.now().toString(BUILD_VERSION_RADIX);
}

export async function GET() {
  const template = await readFile(TEMPLATE_PATH, "utf8");
  const source = template
    .replace("__VERSION__", deploymentVersion())
    .replace("__APP_ROUTES__", JSON.stringify(OFFLINE_ROUTES))
    .replace("__STATIC_FILES__", JSON.stringify(await precachedPublicFiles()));
  return new Response(source, {
    headers: { "Content-Type": "application/javascript; charset=utf-8", "Cache-Control": "no-cache" },
  });
}
