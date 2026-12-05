import { describe, it, expect } from "vitest";
import { analyzeFunnel, emptyCounts, unitsToRecover, type FunnelPeriod } from "./salesFunnel";

const base: FunnelPeriod = {
  id: "1", label: "Dez",
  counts: { ...emptyCounts(), visitas: 1000, interesse: 200, carrinho: 60, pedido: 20, pago: 18, entregue: 15 },
  avgTicketBrl: 100, profitPerUnitBrl: 30, unitsPerOrder: 1, investmentBrl: 300,
};

describe("funil de vendas", () => {
  it("calcula conversão entre etapas e no topo", () => {
    const r = analyzeFunnel(base);
    expect(r.stageRates[1].fromPrev).toBeCloseTo(20);
    expect(r.stageRates[1].fromTop).toBeCloseTo(20);
    expect(r.overallPct).toBeCloseTo(1.5);
  });

  it("aponta o gargalo como a etapa com menor conversão", () => {
    const r = analyzeFunnel(base);
    // carrinho/interesse = 30%, pedido/carrinho = 33%, entregue/pago = 83%, pago/pedido = 90%
    expect(r.bottleneck?.key).toBe("interesse");
  });

  it("receita, lucro e ROAS", () => {
    const r = analyzeFunnel(base);
    expect(r.revenueBrl).toBe(1500);
    expect(r.profitBrl).toBe(450);
    expect(r.netProfitBrl).toBe(150);
    expect(r.roasX).toBeCloseTo(5);
  });

  it("sem visitas não divide por zero", () => {
    const r = analyzeFunnel({ ...base, counts: emptyCounts() });
    expect(r.overallPct).toBeNull();
    expect(r.bottleneck).toBeNull();
  });

  it("unidades para recuperar investimento", () => {
    expect(unitsToRecover(18000, 30)).toBe(600);
    expect(unitsToRecover(1000, 0)).toBeNull();
  });
});
