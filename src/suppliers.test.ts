import { describe, it, expect } from "vitest";
import { newSupplier, canApprove, emptyChecklist, minimumForApproval } from "./suppliers";
import { presets } from "./presets";

describe("fornecedores", () => {
  it("não aprova sem o checklist mínimo", () => {
    const s = newSupplier("1");
    expect(canApprove(s)).toBe(false);
  });

  it("aprova quando o checklist mínimo está completo", () => {
    const s = newSupplier("1");
    for (const k of minimumForApproval) s.checklist[k] = true;
    expect(canApprove(s)).toBe(true);
  });

  it("checklist vazio tem todos os itens falsos", () => {
    expect(Object.values(emptyChecklist()).every((v) => v === false)).toBe(true);
  });
});

describe("presets", () => {
  it("todo preset tem NCM e começa como não confirmado", () => {
    for (const p of presets) {
      expect(p.ncm.length).toBeGreaterThan(0);
      expect(p.confirmed).toBe(false);
    }
  });
});
