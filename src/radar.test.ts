import { describe, it, expect } from "vitest";
import { radarItems, radarCategories, mercadoLivreSalesUrl, shopeeSalesUrl } from "./radar";

describe("radar de produtos", () => {
  it("todo item tem categoria e certificação", () => {
    for (const i of radarItems) {
      expect(i.category.length).toBeGreaterThan(0);
      expect(i.certification.length).toBeGreaterThan(0);
    }
  });

  it("links de vendas apontam para Mercado Livre e Shopee ordenados por vendas", () => {
    expect(mercadoLivreSalesUrl("Fone de ouvido Bluetooth")).toBe("https://lista.mercadolivre.com.br/fone-de-ouvido-bluetooth");
    expect(shopeeSalesUrl("Drone")).toContain("sortBy=sales");
  });

  it("ids são únicos", () => {
    expect(new Set(radarItems.map((i) => i.id)).size).toBe(radarItems.length);
  });

  it("categorias sem repetição", () => {
    expect(new Set(radarCategories).size).toBe(radarCategories.length);
  });
});
