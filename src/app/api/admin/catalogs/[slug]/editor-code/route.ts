import { newEditorCode } from "@/server/handlers/adminHandlers";
import { slugRoute } from "@/server/http/routeAdapter";

export const POST = slugRoute(newEditorCode);
