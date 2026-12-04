import { create, listPublic } from "@/server/handlers/catalogHandlers";
import { route } from "@/server/http/routeAdapter";

export const GET = route(listPublic);
export const POST = route(create);
