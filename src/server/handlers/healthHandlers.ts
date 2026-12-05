import { jsonResponse } from "@/server/http/responses";
import type { Services } from "@/server/services";

const DATABASE_PROBE = "select 1";

export async function health(_request: Request, services: Services): Promise<Response> {
  await services.sql.query(DATABASE_PROBE);
  return jsonResponse({ status: "ok" });
}
