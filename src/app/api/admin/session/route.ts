import { login, logout, session } from "@/server/handlers/adminHandlers";
import { route } from "@/server/http/routeAdapter";

export const GET = route(session);
export const POST = route(login);
export const DELETE = route(logout);
