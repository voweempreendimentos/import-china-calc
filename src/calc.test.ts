import { describe, it, expect } from "vitest";
import { calculateImport, defaultInput } from "./calc";

describe("calculateImport", () => {
  it("CIF é FOB + frete + seguro em BRL", () => {
    const r = calculateImport({ ...defaultInput, insurancePct: 0, usdRate: 2, fobUsdPerUnit: 1, quantity: 100, freightUsd: 50 });
    expect(r.fobBrl).toBe(200);
    expect(r.freightBrl).toBe(100);
    expect(r.cifBrl).toBe(300);
  });

  it("II e IPI seguem a alíquota sobre a base correta", () => {
    const r = calculateImport({ ...defaultInput, insurancePct: 0, usdRate: 1, fobUsdPerUnit: 100, quantity: 1, freightUsd: 0, iiPct: 10, ipiPct: 10, seaFreight: false, expensesBrl: 0, iofPct: 0, lossPct: 0 });
    expect(r.ii).toBeCloseTo(10);
    expect(r.ipi).toBeCloseTo(11);
  });

  it("AFRMM só existe em frete marítimo", () => {
    const sea = calculateImport({ ...defaultInput, freightUsd: 1000, usdRate: 1, seaFreight: true });
    const air = calculateImport({ ...defaultInput, freightUsd: 1000, usdRate: 1, seaFreight: false });
    expect(sea.afrmm).toBeCloseTo(250);
    expect(air.afrmm).toBe(0);
  });

  it("ICMS por dentro: ICMS / (base + ICMS) = alíquota", () => {
    const r = calculateImport({ ...defaultInput, lossPct: 0, iofPct: 0 });
    const icmsBase = r.cifBrl + r.ii + r.ipi + r.pis + r.cofins + r.afrmm + r.expensesBrl;
    expect(r.icms / (icmsBase + r.icms)).toBeCloseTo(0.18, 10);
  });

  it("custo unitário e preço mínimo com margem", () => {
    const r = calculateImport({ ...defaultInput, quantity: 10 });
    expect(r.landedPerUnit).toBeCloseTo(r.landedTotal / 10);
    expect(r.minSalePerUnit).toBeCloseTo(r.landedPerUnit / 0.7);
  });
});
