import { describe, expect, it } from "@jest/globals";
import { isExternalHref, operatorEmail, parseInline } from "./legal";
import { IMPRINT, PRIVACY } from "./legalTexts";

describe("parseInline", () => {
  it("splits text and markdown links", () => {
    expect(parseInline("Siehe [BKG](https://www.bkg.bund.de) und [Impressum](/impressum/).")).toEqual([
      { text: "Siehe " },
      { text: "BKG", href: "https://www.bkg.bund.de" },
      { text: " und " },
      { text: "Impressum", href: "/impressum/" },
      { text: "." },
    ]);
  });

  it("keeps mailto links", () => {
    expect(parseInline("[a@b.de](mailto:a@b.de)")).toEqual([{ text: "a@b.de", href: "mailto:a@b.de" }]);
  });

  it("leaves plain text alone", () => {
    expect(parseInline("ohne Link")).toEqual([{ text: "ohne Link" }]);
  });
});

describe("legal texts", () => {
  it("decodes a plausible operator email", () => {
    expect(operatorEmail()).toMatch(/^[^@\s]+@[^@\s]+\.[a-z]+$/);
  });

  it("uses unique section ids per document", () => {
    for (const document of [IMPRINT, PRIVACY]) {
      const ids = document.sections.map((section) => section.id);
      expect(new Set(ids).size).toBe(ids.length);
    }
  });

  const texts = [IMPRINT, PRIVACY].flatMap((document) =>
    document.sections.flatMap((section) =>
      section.blocks.flatMap((block) => (block.kind === "paragraph" ? [block.text] : block.kind === "list" ? block.items : [])),
    ),
  );

  it("keeps the email address out of the prerendered texts", () => {
    for (const text of texts) expect(text).not.toContain(operatorEmail());
  });

  it("shows the email block in both documents", () => {
    for (const document of [IMPRINT, PRIVACY]) {
      expect(document.sections.some((section) => section.blocks.some((block) => block.kind === "email"))).toBe(true);
    }
  });

  it("only links to https or internal paths", () => {
    const hrefs = texts.flatMap((text) => parseInline(text).flatMap((part) => (part.href ? [part.href] : [])));
    expect(hrefs.length).toBeGreaterThan(0);
    for (const href of hrefs) expect(href.startsWith("https://") || (!isExternalHref(href) && href.startsWith("/"))).toBe(true);
  });
});
