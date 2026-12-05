import { defaultServices } from "@/server/defaultServices";
import type { Services } from "@/server/services";
import { serverErrorResponse } from "./responses";

type Handler = (request: Request, services: Services) => Promise<Response>;
type SlugHandler = (request: Request, services: Services, slug: string) => Promise<Response>;
type SlugContext = { params: Promise<{ slug: string }> };

async function guarded(run: () => Promise<Response>): Promise<Response> {
  try {
    return await run();
  } catch (error) {
    console.error("Unhandled API error", error);
    return serverErrorResponse();
  }
}

export function route(handler: Handler) {
  return (request: Request) => guarded(() => handler(request, defaultServices()));
}

export function slugRoute(handler: SlugHandler) {
  return (request: Request, context: SlugContext) =>
    guarded(async () => handler(request, defaultServices(), (await context.params).slug.toLowerCase()));
}
