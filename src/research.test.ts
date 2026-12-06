import { describe, it, expect } from "vitest";
import { analyzeProduct, median, parsePrices, newProduct } from "./research";

const channel = { name: "ML", feePct: 14, adsPct: 5 };

describe("pesquisa de produto", () => {
  it("mediana de lista par e ímpar", () => {
    expect(median([1, 3, 2])).toBe(2);
    expect(median([1, 2, 3, 4])).toBe(2.5);
    expect(median([])).toBeNull();
  });

  it("lê preços brasileiros colados em formatos diferentes", () => {
    expect(parsePrices("R$ 1.299,90\n89,90;120")).toEqual([1299.9, 89.9, 120]);
  });

  it("sem preço de venda, não estima lucro", () => {
    const p = { ...newProduct("1"), fobUsdPerUnit: 5, moq: 100 };
    const a = analyzeProduct(p, 6, channel, 0, 0, 0);
    expect(a.netPerUnit).toBeNull();
    expect(a.landedPerUnit).toBeGreaterThan(0);
  });

  it("lucro = preço - taxas - custo landed", () => {
    const p = { ...newProduct("1"), fobUsdPerUnit: 5, moq: 100, freightUsdTotal: 0, competitorPricesBrl: [200], iiPct: 0, ipiPct: 0, pisPct: 0, cofinsPct: 0, icmsPct: 0, expensesBrl: 0 };
    const a = analyzeProduct(p, 6, channel, 0, 0, 0);
    // landed = 5 * 6 = 30 ; taxas = 200 * 19% = 38 ; lucro = 200 - 38 - 30 = 132
    expect(a.landedPerUnit).toBeCloseTo(30);
    expect(a.netPerUnit).toBeCloseTo(132);
    expect(a.lotProfit).toBeCloseTo(132 * 100);
  });
});

import { firstPrice, parseListingLines, alibabaSearchUrl } from "./research";

describe("anúncios colados", () => {
  it("lê preço em formatos diferentes e pega o menor da faixa", () => {
    expect(firstPrice("US$ 2,78")).toBeCloseTo(2.78);
    expect(firstPrice("$2.78-3.38")).toBeCloseTo(2.78);
    expect(firstPrice("2,78")).toBeCloseTo(2.78);
    expect(firstPrice("sem preço")).toBeNull();
  });

  it("cria produtos a partir de linhas com ; ou tab", () => {
    const [a, b] = parseListingLines("Kit silicone 12 peças;US$ 2,78-3,38;100;15;Ningbo X;https://www.alibaba.com/product-detail/x\nTigela inox\t$2.70\t1000\t\t\t");
    expect(a.name).toBe("Kit silicone 12 peças");
    expect(a.fobUsdPerUnit).toBeCloseTo(2.78);
    expect(a.moq).toBe(100);
    expect(a.alibabaUrl).toContain("alibaba.com");
    expect(a.notes).toContain("Prazo: 15 dias");
    expect(b.moq).toBe(1000);
    expect(b.fobUsdPerUnit).toBeCloseTo(2.7);
  });

  it("gera link de busca codificado", () => {
    expect(alibabaSearchUrl("scooter elétrica")).toBe("https://www.alibaba.com/trade/search?SearchText=scooter%20el%C3%A9trica");
  });
});

import { parseNumber, parseProductPageText } from "./research";

describe("texto colado de página de produto", () => {
  it("lê números em formato inglês e português", () => {
    expect(parseNumber("1,250.50")).toBe(1250.5);
    expect(parseNumber("1.250,50")).toBe(1250.5);
    expect(parseNumber("10.50")).toBe(10.5);
    expect(parseNumber("1,250")).toBe(1250);
  });
  it("pega a menor faixa de preço e o pedido mínimo", () => {
    const r = parseProductPageText("Portable Mini Fan Handheld\nUS $10.50 - 12.00 / Piece\nMin. order: 100 pieces");
    expect(r.fobUsdPerUnit).toBe(10.5);
    expect(r.moq).toBe(100);
    expect(r.name).toBe("Portable Mini Fan Handheld");
  });
  it("aceita pedido mínimo em português", () => {
    expect(parseProductPageText("Ventilador\nUS$ 2,35\nPedido mínimo: 50 unidades").moq).toBe(50);
  });
  it("texto sem preço não inventa valores", () => {
    const r = parseProductPageText("Produto sem preço visível");
    expect(r.fobUsdPerUnit).toBeUndefined();
    expect(r.moq).toBeUndefined();
  });
});
