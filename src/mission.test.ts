import { describe, it, expect } from "vitest";
import { packageDirectCost, packagePrice, breakEvenParticipants, eitcResult, missionCosts } from "./mission";

describe("missão China", () => {
  it("total base com passagem bate com o PDF (18.040)", () => {
    expect(packageDirectCost("base", "completo")).toBe(18040);
  });

  it("total base terrestre sem passagem bate com o PDF (11.040)", () => {
    expect(packageDirectCost("base", "terrestre")).toBe(11040);
  });

  it("econômico corrigido: intérpretes e transporte pelo limite inferior das faixas", () => {
    const interp = missionCosts.find((i) => i.label.startsWith("Intérpretes"))!;
    const van = missionCosts.find((i) => i.label.startsWith("Transporte"))!;
    expect(interp.economico).toBe(1080);
    expect(van.economico).toBe(540);
  });

  it("consultoria: intérpretes + transporte + jantar (bate com o PDF, 2.980)", () => {
    expect(packageDirectCost("base", "consultoria")).toBe(2980);
  });

  it("preço completo com reserva de 8% e taxa", () => {
    const p = packagePrice({ participants: 10, scenario: "base", feePerParticipant: 5500, reservePct: 8, fixedCosts: 19000 }, "completo");
    expect(p.total).toBeCloseTo(18040 * 1.08 + 5500);
  });

  it("ponto de equilíbrio com taxa 5.500 e custos fixos 19.000 é 4", () => {
    expect(breakEvenParticipants(5500, 19000)).toBe(4);
    expect(eitcResult(4, 5500, 19000)).toBe(3000);
    expect(eitcResult(10, 5500, 19000)).toBe(36000);
  });
});
