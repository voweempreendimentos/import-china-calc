import { describe, it, expect } from "vitest";
import { brandNameIdeas, scoreCandidate, repSearchLinks, roadmap, type Candidate } from "./privateLabel";

const base: Candidate = { id: "x", name: "x", demand: 3, marginPct: 20, certRisk: 3, competition: 3, brandRisk: false, supplierReady: false, notes: "" };

describe("pontuação de produto", () => {
  it("pontuação máxima quando tudo é favorável", () => {
    const r = scoreCandidate({ ...base, demand: 5, marginPct: 40, certRisk: 1, competition: 1, supplierReady: true });
    expect(r.score).toBe(100);
  });
  it("margem acima de 40% não aumenta a nota", () => {
    expect(scoreCandidate({ ...base, marginPct: 80 }).score).toBe(scoreCandidate({ ...base, marginPct: 40 }).score);
  });
  it("marca famosa reduz a nota e gera alerta", () => {
    const sem = scoreCandidate(base);
    const com = scoreCandidate({ ...base, brandRisk: true });
    expect(com.score).toBeLessThan(sem.score);
    expect(com.flags.join(" ")).toContain("marca famosa");
  });
  it("sem margem calculada aparece como alerta", () => {
    expect(scoreCandidate({ ...base, marginPct: null }).flags.join(" ")).toContain("Margem não calculada");
  });
});

describe("nomes de marca", () => {
  it("gera nomes sem acento, únicos e com tamanho razoável", () => {
    const n = brandNameIdeas(["Café", "Luz"]);
    expect(n.length).toBeGreaterThan(0);
    expect(new Set(n).size).toBe(n.length);
    expect(n.every((x) => x.length >= 4 && x.length <= 14 && /^[A-Za-z0-9]+$/.test(x))).toBe(true);
    expect(n.some((x) => x.startsWith("Cafe"))).toBe(true);
  });
  it("respeita o limite", () => {
    expect(brandNameIdeas(["alfa", "beta", "gama", "delta"], 5).length).toBeLessThanOrEqual(5);
  });
});

describe("busca de representantes", () => {
  it("gera links de busca codificados", () => {
    const l = repSearchLinks("Fone de ouvido", "SP");
    expect(l.length).toBe(4);
    expect(l[0].url).toContain("Fone%20de%20ouvido");
  });
  it("roteiro tem etapas com identificador único", () => {
    expect(new Set(roadmap.map((s) => s.id)).size).toBe(roadmap.length);
  });
});
