import { describe, it, expect } from "vitest";
import { adCopy, keywordIdeas, creativeSizes } from "./marketing";

const base = { produto: "Suporte para celular", preco: 79.9, marca: "Lumi", beneficios: ["Ajuste 360°", "Alumínio"], publico: "consumidor" as const, cta: "Compre agora" };

describe("textos de anúncio", () => {
  it("consumidor: título traz produto, marca e preço", () => {
    const c = adCopy(base);
    expect(c.headlines[0]).toContain("Suporte para celular");
    expect(c.headlines[0]).toContain("Lumi");
    expect(c.headlines[0]).toContain("79,90");
  });
  it("empresas: texto fala de importação e revenda, sem preço de varejo", () => {
    const c = adCopy({ ...base, publico: "empresas" });
    expect(c.texts[0]).toContain("revende");
    expect(c.headlines.join(" ")).toContain("importar");
  });
  it("usa benefícios e chamada informados", () => {
    const c = adCopy(base);
    expect(c.texts[0]).toContain("✔ Ajuste 360°");
    expect(c.texts[0]).toContain("Compre agora");
  });
  it("sem benefícios usa frases padrão", () => {
    expect(adCopy({ ...base, beneficios: [] }).texts[0]).toContain("Preço direto do fabricante");
  });
});

describe("palavras-chave e formatos", () => {
  it("palavras-chave para empresas falam de importação", () => {
    expect(keywordIdeas("scooter", "empresas").some((k) => k.includes("importar"))).toBe(true);
  });
  it("tamanhos corretos para feed e stories", () => {
    expect(creativeSizes.feed.w).toBe(1080);
    expect(creativeSizes.stories.h).toBe(1920);
  });
});

import { parseHighlight } from "./marketing";

describe("destaque em amarelo", () => {
  it("marca como destaque o texto entre asteriscos", () => {
    const t = parseHighlight("Margem de *61%* e você nunca pensou");
    expect(t.map((x) => x.hi)).toEqual([false, false, true, false, false, false, false]);
    expect(t[2].w).toBe("61%");
  });
  it("texto sem asterisco não tem destaque", () => {
    expect(parseHighlight("Suporte para celular").every((x) => !x.hi)).toBe(true);
  });
});
