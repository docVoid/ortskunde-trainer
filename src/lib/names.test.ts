import { describe, expect, it } from "@jest/globals";
import { damerauLevenshtein, nameMatches, normalize } from "./names";

describe("normalize", () => {
  it("unifies Straße, Str. and Strasse", () => {
    expect(normalize("Lindenstraße")).toBe(normalize("Lindenstr."));
    expect(normalize("Lindenstrasse")).toBe(normalize("Lindenstr"));
    expect(normalize("Linden Straße")).toBe(normalize("Lindenstraße"));
  });
  it("handles umlauts and hyphens", () => {
    expect(normalize("Mühlen-Weg")).toBe(normalize("Muehlenweg"));
    expect(normalize("Graf-Musterer-Straße")).toBe(normalize("Graf Musterer Str."));
  });
  it("unifies motorway and federal road numbers", () => {
    expect(normalize("BAB 99")).toBe(normalize("A99"));
    expect(normalize("A 99")).toBe(normalize("A99"));
    expect(normalize("B 77")).toBe(normalize("B77"));
  });
  it("ignores parenthesized suffixes", () => {
    expect(normalize("Beispielbrücke (Fußgänger)")).toBe(normalize("Beispielbrücke"));
  });
});

describe("damerauLevenshtein", () => {
  it("counts transpositions as one error", () => {
    expect(damerauLevenshtein("ahornweg", "ahronweg")).toBe(1);
    expect(damerauLevenshtein("abc", "abc")).toBe(0);
    expect(damerauLevenshtein("", "abc")).toBe(3);
  });
});

describe("nameMatches", () => {
  it("tolerates small typos", () => {
    expect(nameMatches("Ahornalle", "Ahornallee")).toBe(true);
    expect(nameMatches("Kastanienweeg", "Kastanienweg")).toBe(true);
    expect(nameMatches("Bismarkring", "Bismarckring")).toBe(true);
  });
  it("rejects other streets", () => {
    expect(nameMatches("Ahornweg", "Birkenweg")).toBe(false);
    expect(nameMatches("Lindenstraße", "Lindenplatz")).toBe(false);
  });
  it("distinguishes numbers strictly", () => {
    expect(nameMatches("B77", "B71")).toBe(false);
    expect(nameMatches("B 77", "B77")).toBe(true);
    expect(nameMatches("A9", "A8")).toBe(false);
  });
  it("checks against aliases", () => {
    expect(nameMatches("Alte Brücke", ["Neue Brücke", "Alte Brücke"])).toBe(true);
  });
  it("treats empty input as wrong", () => {
    expect(nameMatches("", "Ahornweg")).toBe(false);
    expect(nameMatches("  ", "Ahornweg")).toBe(false);
  });

  it("distinguishes the street type (Straße, Brücke, Weg, Gasse)", () => {
    expect(nameMatches("Musterbergstraße", "Musterbergbrücke")).toBe(false);
    expect(nameMatches("Lindenstraße", "Lindenweg")).toBe(false);
    expect(nameMatches("Mustrbergbrücke", "Musterbergbrücke")).toBe(true);
  });
});
