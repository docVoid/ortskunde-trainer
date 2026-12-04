import { remove, updateVisibility } from "@/server/handlers/adminHandlers";
import { slugRoute } from "@/server/http/routeAdapter";

export const PATCH = slugRoute(updateVisibility);
export const DELETE = slugRoute(remove);
