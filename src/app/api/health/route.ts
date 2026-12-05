import { health } from "@/server/handlers/healthHandlers";
import { route } from "@/server/http/routeAdapter";

export const GET = route(health);
