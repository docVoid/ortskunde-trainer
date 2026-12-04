import { newEditorCode } from "@/server/handlers/editorHandlers";
import { slugRoute } from "@/server/http/routeAdapter";

export const POST = slugRoute(newEditorCode);
