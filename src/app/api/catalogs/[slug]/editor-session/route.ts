import { login, logout, sessionInfo } from "@/server/handlers/editorHandlers";
import { slugRoute } from "@/server/http/routeAdapter";

export const GET = slugRoute(sessionInfo);
export const POST = slugRoute(login);
export const DELETE = slugRoute(logout);
