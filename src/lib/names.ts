const STREET_TYPE_ABBREVIATIONS: [RegExp, string][] = [
  [/strasse\b/g, "str"],
  [/str\b/g, "str"],
  [/bruecke\b/g, "br"],
  [/brucke\b/g, "br"],
  [/allee\b/g, "al"],
  [/alle\b/g, "al"],
  [/platz\b/g, "pl"],
  [/pl\b/g, "pl"],
];

const STREET_TYPES = ["steige", "tunnel", "gasse", "graben", "ring", "damm", "steg", "weg", "str", "br", "al", "pl"];

const MAX_LENGTH_NO_TYPO = 4;
const MAX_LENGTH_ONE_TYPO = 9;

export function replaceUmlauts(text: string): string {
  return text
    .replace(/ä/g, "ae")
    .replace(/ö/g, "oe")
    .replace(/ü/g, "ue")
    .replace(/Ä/g, "Ae")
    .replace(/Ö/g, "Oe")
    .replace(/Ü/g, "Ue")
    .replace(/ß/g, "ss");
}

function removeAccents(text: string): string {
  return text.normalize("NFKD").replace(/[̀-ͯ]/g, "");
}

function joinRoadNumbers(text: string): string {
  return text
    .replace(/\bbab\s*(\d+)/g, "a$1")
    .replace(/\ba\s+(\d+)/g, "a$1")
    .replace(/\bb\s+(\d+)/g, "b$1");
}

function removeParentheticals(text: string): string {
  return text.replace(/\([^)]*\)/g, " ");
}

function punctuationToSpaces(text: string): string {
  return text.replace(/\bstr\./g, "str ").replace(/[-–—_.,;:/'"]/g, " ");
}

function abbreviateStreetTypes(text: string): string {
  return STREET_TYPE_ABBREVIATIONS.reduce((s, [pattern, abbreviation]) => s.replace(pattern, abbreviation), text);
}

export function normalize(text: string): string {
  const unified = abbreviateStreetTypes(
    punctuationToSpaces(
      removeParentheticals(joinRoadNumbers(removeAccents(replaceUmlauts(text.toLowerCase().trim())))),
    ),
  );
  return unified.replace(/\s+/g, "");
}

export function damerauLevenshtein(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  if (m === 0) return n;
  if (n === 0) return m;
  const d: number[][] = Array.from({ length: m + 1 }, () => new Array<number>(n + 1).fill(0));
  for (let i = 0; i <= m; i++) d[i][0] = i;
  for (let j = 0; j <= n; j++) d[0][j] = j;
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + cost);
      const transposed = i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1];
      if (transposed) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
    }
  }
  return d[m][n];
}

export function allowedTypos(length: number): number {
  if (length <= MAX_LENGTH_NO_TYPO) return 0;
  if (length <= MAX_LENGTH_ONE_TYPO) return 1;
  return 2;
}

function digitsOnly(s: string): string {
  return s.replace(/\D/g, "");
}

function streetType(s: string): string | undefined {
  return STREET_TYPES.find((kind) => s.endsWith(kind));
}

function sameStreetType(a: string, b: string): boolean {
  const [typeA, typeB] = [streetType(a), streetType(b)];
  return !typeA || !typeB || typeA === typeB;
}

function matchesNormalized(userInput: string, valid: string): boolean {
  if (!valid) return false;
  if (valid === userInput) return true;
  if (digitsOnly(valid) !== digitsOnly(userInput)) return false;
  if (!sameStreetType(valid, userInput)) return false;
  return damerauLevenshtein(userInput, valid) <= allowedTypos(Math.max(valid.length, userInput.length));
}

export function nameMatches(userInput: string, valid: string | string[]): boolean {
  const e = normalize(userInput);
  if (!e) return false;
  const list = Array.isArray(valid) ? valid : [valid];
  return list.some((g) => matchesNormalized(e, normalize(g)));
}
