import { read } from "@/server/handlers/catalogHandlers";
import { save } from "@/server/handlers/editorHandlers";
import { slugRoute } from "@/server/http/routeAdapter";

export const GET = slugRoute(read);
export const PUT = slugRoute(save);
