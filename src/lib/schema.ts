import { z } from "zod";
export const CATEGORIES = ["green", "yellow", "red", "blue"] as const;
export const categorySchema = z.enum(CATEGORIES);
export type Category = z.infer<typeof categorySchema>;

export const CATEGORY_LABEL: Record<Category, string> = {
  green: "Grün",
  yellow: "Gelb",
  red: "Rot",
  blue: "Blau",
};

export const CATEGORY_DESCRIPTION: Record<Category, string> = {
  green: "einfach",
  yellow: "schwieriger",
  red: "schwer",
  blue: "Objekte und Anfahrten",
};
export const DIRECTIONS = ["left", "straight", "right", "uturn"] as const;
export const directionSchema = z.enum(DIRECTIONS);
export type Direction = z.infer<typeof directionSchema>;

export const DIRECTION_LABEL: Record<Direction, string> = {
  left: "links",
  straight: "geradeaus",
  right: "rechts",
  uturn: "180°-Wende",
};

const longitude = z.number().min(-180).max(180);
const latitude = z.number().min(-90).max(90);
const lngLat = z.tuple([longitude, latitude]);
export type LngLat = z.infer<typeof lngLat>;

export const geometrySchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("Point"), coordinates: lngLat }),
  z.object({ type: z.literal("LineString"), coordinates: z.array(lngLat).min(2) }),
  z.object({
    type: z.literal("MultiLineString"),
    coordinates: z.array(z.array(lngLat).min(2)).min(1),
  }),
]);
export type Geometry = z.infer<typeof geometrySchema>;

export const stepSchema = z.object({
  direction: directionSchema,
  label: z.string().trim().min(1, "Ein Schritt braucht eine Bezeichnung."),
  aliases: z.array(z.string()).default([]),
  hint: z.string().optional(),
});
export type Step = z.infer<typeof stepSchema>;

export const approachSchema = z.object({
  id: z.string().min(1),
  source: z.enum(["sheet", "routing", "manual", "demo"]),
  status: z.enum(["unverified", "matched", "verified"]).default("unverified"),
  steps: z.array(stepSchema).min(1, "Eine Anfahrt braucht mindestens einen Schritt."),
  note: z.string().optional(),
  modified: z.string().optional(),
});
export type Approach = z.infer<typeof approachSchema>;

export const entrySchema = z.object({
  id: z.string().min(1),
  number: z.number().int().positive(),
  category: categorySchema,
  name: z.string().trim().min(1, "Bitte einen Namen angeben."),
  sourceName: z.string().optional(),
  officialName: z.string().optional(),
  aliases: z.array(z.string()).default([]),
  district: z.string().optional(),
  street: z.string().optional(),
  geometry: geometrySchema.nullable().default(null),
  targetPoint: lngLat.optional(),
  reviewStatus: z.enum(["ok", "unclear", "missing"]).default("unclear"),
  approaches: z.array(approachSchema).default([]),
});
export type Entry = z.infer<typeof entrySchema>;

const countPerCategory = z.object({
  green: z.number().int().min(0),
  yellow: z.number().int().min(0),
  red: z.number().int().min(0),
  blue: z.number().int().min(0),
});

export const DEFAULT_RULES = {
  minutes: 45,
  count: { green: 8, yellow: 4, red: 4, blue: 2 },
  toPass: { green: 6, yellow: 2, red: 1, blue: 2 },
  maxGap: 2,
};

export const examRulesSchema = z.object({
  minutes: z.number().int().positive().default(DEFAULT_RULES.minutes),
  count: countPerCategory.default(DEFAULT_RULES.count),
  toPass: countPerCategory.default(DEFAULT_RULES.toPass),
  maxGap: z.number().int().min(0).default(DEFAULT_RULES.maxGap),
});
export type ExamRules = z.infer<typeof examRulesSchema>;

export const catalogSchema = z
  .object({
    format: z.literal("ortskunde-catalog", {
      error: 'Das ist keine Katalogdatei (Feld "format" fehlt oder ist falsch).',
    }),
    version: z.literal(1, { error: "Diese Katalogversion wird nicht unterstützt." }),
    name: z.string().min(1, "Bitte einen Namen für den Katalog angeben."),
    asOf: z.string().optional(),
    demo: z.boolean().default(false),
    hint: z.string().optional(),
    start: z.object({
      name: z.string().min(1, "Bitte einen Namen für den Startpunkt angeben."),
      hint: z.string().optional(),
      point: lngLat,
    }),
    rules: examRulesSchema.default(DEFAULT_RULES),
    entries: z.array(entrySchema),
  })
  .superRefine((k, ctx) => {
    const ids = new Set<string>();
    k.entries.forEach((e, i) => {
      if (ids.has(e.id)) {
        ctx.addIssue({ code: "custom", path: ["entries", i, "id"], message: `Die ID "${e.id}" kommt mehrfach vor.` });
      }
      ids.add(e.id);
    });
  });
export type Catalog = z.infer<typeof catalogSchema>;
const MAX_SHOWN_ERRORS = 12;

export function validateCatalog(
  data: unknown,
): { ok: true; catalog: Catalog } | { ok: false; errors: string[] } {
  const r = catalogSchema.safeParse(data);
  if (r.success) return { ok: true, catalog: r.data };
  const errors = r.error.issues.slice(0, MAX_SHOWN_ERRORS).map((iss) => {
    const place = describePath(iss.path, data);
    return place ? `${place}: ${iss.message}` : iss.message;
  });
  const remaining = r.error.issues.length - MAX_SHOWN_ERRORS;
  if (remaining > 0) errors.push(`… und ${remaining} weitere Fehler.`);
  return { ok: false, errors };
}

function describePath(path: PropertyKey[], data: unknown): string {
  if (path.length === 0) return "";
  if (path[0] === "entries" && typeof path[1] === "number") {
    const raw = (data as { entries?: { name?: unknown }[] })?.entries?.[path[1]];
    const name = typeof raw?.name === "string" ? ` „${raw.name}“` : "";
    const rest = path.slice(2).map(String).join(".");
    return `Eintrag ${path[1] + 1}${name}${rest ? `, Feld ${rest}` : ""}`;
  }
  return `Feld ${path.map(String).join(".")}`;
}
