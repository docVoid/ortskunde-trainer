import { z } from "zod";

export const SLUG_PATTERN = /^[a-z0-9](?:-?[a-z0-9]){2,39}$/;
export const VISIBILITIES = ["private", "public"] as const;
export type Visibility = (typeof VISIBILITIES)[number];

const MAX_CODE_INPUT_LENGTH = 40;
const MAX_REGION_LENGTH = 80;
const MAX_PUBLISHER_LENGTH = 120;
export const MAX_CHANGE_NOTE_LENGTH = 200;
const MAX_PASSWORD_LENGTH = 200;

export const slugSchema = z
  .string()
  .trim()
  .toLowerCase()
  .regex(SLUG_PATTERN, "Die Kennung braucht 3 bis 40 Zeichen: Kleinbuchstaben, Ziffern und einzelne Bindestriche.");

const codeInputSchema = z.string().trim().min(1, "Bitte den Code eingeben.").max(MAX_CODE_INPUT_LENGTH);

export const createCatalogRequestSchema = z.object({
  slug: slugSchema,
  region: z.string().trim().min(1, "Bitte eine Region angeben.").max(MAX_REGION_LENGTH),
  publisher: z.string().trim().min(1, "Bitte den Herausgeber angeben.").max(MAX_PUBLISHER_LENGTH),
  rightsConfirmed: z.literal(true, { error: "Bitte die Nutzungsrechte bestätigen." }),
  catalog: z.unknown(),
});
export type CreateCatalogRequest = z.infer<typeof createCatalogRequestSchema>;

export const unlockRequestSchema = z.object({ memberCode: codeInputSchema });
export const editorLoginRequestSchema = z.object({ editorCode: codeInputSchema });

export const saveCatalogRequestSchema = z.object({
  catalog: z.unknown(),
  baseVersion: z.number().int().positive(),
  changeNote: z.string().trim().max(MAX_CHANGE_NOTE_LENGTH).optional(),
});
export type SaveCatalogRequest = z.infer<typeof saveCatalogRequestSchema>;

export const rotateMemberCodeRequestSchema = z.object({ signOutDevices: z.boolean() });
export const adminLoginRequestSchema = z.object({ password: z.string().min(1).max(MAX_PASSWORD_LENGTH) });
export const visibilityRequestSchema = z.object({ visibility: z.enum(VISIBILITIES) });

export interface PublicCatalogSummary {
  slug: string;
  name: string;
  region: string;
  publisher: string;
  entryCount: number;
  version: number;
  updatedAt: string;
}

export interface AdminCatalogSummary extends PublicCatalogSummary {
  visibility: Visibility;
  publicationRequestedAt: string | null;
  byteSize: number;
  createdAt: string;
}

export interface EditorCatalogInfo {
  slug: string;
  region: string;
  publisher: string;
  visibility: Visibility;
  publicationRequestedAt: string | null;
  version: number;
}

export interface CatalogResponse {
  slug: string;
  version: number;
  catalog: unknown;
}

export interface CreatedCatalogResponse {
  slug: string;
  memberCode: string;
  editorCode: string;
}

export interface ErrorResponse {
  error: string;
  details?: string[];
  currentVersion?: number;
}

export const ACCESS_TOKEN_HEADER = "authorization";
export const BEARER_PREFIX = "Bearer ";

export function versionEtag(version: number): string {
  return `"v${version}"`;
}
