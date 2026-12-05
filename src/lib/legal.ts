export const OPERATOR = {
  brand: "p n g r t z",
  name: "Jannik Pongratz",
  street: "Grafensteinerweg 7",
  city: "89079 Ulm",
  country: "Deutschland",
  contactUrl: "https://pngrtz.com/contact",
  homeUrl: "https://pngrtz.com",
  homeLabel: "pngrtz.com",
} as const;

export const LEGAL_UPDATED = "2026-12-05";

const EMAIL_CHAR_CODES = [
  99, 111, 110, 116, 97, 99, 116, 64, 106, 110, 110, 107, 112, 110, 103, 114, 116, 122, 46, 99, 111, 109,
];

export function operatorEmail(): string {
  return String.fromCharCode(...EMAIL_CHAR_CODES);
}

export function operatorAddress(): string[] {
  return [OPERATOR.brand, OPERATOR.name, OPERATOR.street, OPERATOR.city, OPERATOR.country];
}

export type LegalBlock =
  | { kind: "paragraph"; text: string }
  | { kind: "list"; items: string[] }
  | { kind: "address"; lines: string[] }
  | { kind: "email" };

export interface LegalSection {
  id: string;
  title: string;
  blocks: LegalBlock[];
}

export interface LegalDocument {
  title: string;
  lead: string;
  showUpdated: boolean;
  sections: LegalSection[];
}

export type InlinePart = { text: string; href?: undefined } | { text: string; href: string };

const MARKDOWN_LINK = /\[([^\]]+)\]\((https?:\/\/[^)\s]+|mailto:[^)\s]+|\/[^)\s]*)\)/g;

export function parseInline(text: string): InlinePart[] {
  const parts: InlinePart[] = [];
  let last = 0;
  for (const match of text.matchAll(MARKDOWN_LINK)) {
    if (match.index > last) parts.push({ text: text.slice(last, match.index) });
    parts.push({ text: match[1], href: match[2] });
    last = match.index + match[0].length;
  }
  if (last < text.length) parts.push({ text: text.slice(last) });
  return parts;
}

export function isExternalHref(href: string): boolean {
  return /^https?:\/\//.test(href);
}
