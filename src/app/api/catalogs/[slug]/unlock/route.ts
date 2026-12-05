import { unlock } from "@/server/handlers/catalogHandlers";
import { slugRoute } from "@/server/http/routeAdapter";

export const POST = slugRoute(unlock);
