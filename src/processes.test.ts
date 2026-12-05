import { describe, it, expect } from "vitest";
import { newProcess, advance, revert, missingDocs, daysInCurrentStage, inStock, costVariancePct, stageIndex } from "./processes";

describe("processos de importação", () => {
  it("avança uma etapa por vez e registra a data", () => {
    const p1 = advance(newProcess("1"), "2026-12-01");
    expect(p1.currentStage).toBe("producao");
    expect(p1.stageDates[p1.stageDates.length - 1]).toEqual({ stage: "producao", date: "2026-12-01" });
  });

  it("não avança além da última etapa", () => {
    let p = newProcess("1");
    for (let i = 0; i < 20; i++) p = advance(p, "2026-12-01");
    expect(p.currentStage).toBe("estoque");
  });

  it("desfaz a última etapa", () => {
    const p = revert(advance(newProcess("1"), "2026-12-01"));
    expect(p.currentStage).toBe("pedido");
    expect(p.stageDates).toEqual([]);
  });

  it("DI e NF só são cobradas a partir da etapa certa", () => {
    const early = newProcess("1");
    expect(missingDocs(early)).not.toContain("Declaração de Importação (DI)");
    let p = newProcess("1");
    p = { ...p, currentStage: "di" };
    expect(missingDocs(p)).toContain("Declaração de Importação (DI)");
    expect(missingDocs(p)).not.toContain("Nota fiscal de entrada");
  });

  it("dias na etapa atual", () => {
    const p = { ...advance(newProcess("1"), "2026-12-01") };
    expect(daysInCurrentStage(p, "2026-12-05")).toBe(4);
  });

  it("estoque e variação de custo", () => {
    expect(inStock({ ...newProcess("1"), delivered: 100, sold: 30 })).toBe(70);
    expect(costVariancePct({ ...newProcess("1"), estimatedLandedTotalBrl: 1000, actualLandedTotalBrl: 1100 })).toBeCloseTo(10);
    expect(stageIndex("entregue")).toBeGreaterThan(stageIndex("di"));
  });
});
