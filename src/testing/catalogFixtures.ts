import demo from "@/data/demo-catalog.json";
import { catalogSchema, type Catalog } from "@/lib/schema";

export function sampleCatalog(overrides: Partial<Catalog> = {}): Catalog {
  return { ...catalogSchema.parse(demo), demo: false, name: "Testkatalog", ...overrides };
}
