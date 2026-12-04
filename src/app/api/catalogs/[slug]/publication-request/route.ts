import { requestPublication, withdrawPublication } from "@/server/handlers/editorHandlers";
import { slugRoute } from "@/server/http/routeAdapter";

export const PUT = slugRoute(requestPublication);
export const DELETE = slugRoute(withdrawPublication);
