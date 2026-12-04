import { list } from "@/server/handlers/adminHandlers";
import { route } from "@/server/http/routeAdapter";

export const GET = route(list);
