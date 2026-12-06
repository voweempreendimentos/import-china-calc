import { describe, it, expect } from "vitest";
import { radarItems, radarCategories, googleSearchUrl } from "./radar";

describe("radar de produtos", () => {
  it("todo item tem fonte e categoria", () => {
    for (const i of radarItems) {
      expect(i.sources.length).toBeGreaterThan(0);
      expect(i.category.length).toBeGreaterThan(0);
    }
  });

  it("ids são únicos", () => {
    expect(new Set(radarItems.map((i) => i.id)).size).toBe(radarItems.length);
  });

  it("categorias sem repetição", () => {
    expect(new Set(radarCategories).size).toBe(radarCategories.length);
  });

  it("link de busca é codificado", () => {
    expect(googleSearchUrl("Fone de ouvido")).toContain("Fone%20de%20ouvido");
  });
});
