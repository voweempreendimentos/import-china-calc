import type { ImportInput } from "./calc";

// PRESETS DE EXEMPLO. As alíquotas abaixo NÃO são confirmadas.
// Substitua pelos valores validados pelo despachante para cada NCM
// e marque confirmed: true. O código NCM também deve ser confirmado.
export type TaxFields = Pick<ImportInput, "iiPct" | "ipiPct" | "pisPct" | "cofinsPct" | "icmsPct">;

export interface Preset {
  id: string;
  name: string;
  ncm: string;
  taxes: TaxFields;
  confirmed: boolean;
  notes: string;
}

export const presets: Preset[] = [
  {
    id: "scooter-eletrica",
    name: "Scooter elétrica (exemplo)",
    ncm: "8711.60 (verificar subposição)",
    taxes: { iiPct: 16, ipiPct: 0, pisPct: 2.1, cofinsPct: 9.65, icmsPct: 18 },
    confirmed: false,
    notes: "Valores de exemplo. Confirmar NCM e alíquotas com o despachante.",
  },
  {
    id: "bateria-litio",
    name: "Bateria de lítio (exemplo)",
    ncm: "8507.60 (verificar subposição)",
    taxes: { iiPct: 14, ipiPct: 0, pisPct: 2.1, cofinsPct: 9.65, icmsPct: 18 },
    confirmed: false,
    notes: "Baterias costumam exigir UN38.3 e regras extras de transporte. Confirmar tudo.",
  },
  {
    id: "pecas-acessorios",
    name: "Peças e acessórios (exemplo)",
    ncm: "8714.10 (verificar subposição)",
    taxes: { iiPct: 14, ipiPct: 5, pisPct: 2.1, cofinsPct: 9.65, icmsPct: 18 },
    confirmed: false,
    notes: "Valores de exemplo. Peças podem ter alíquotas diferentes por subposição.",
  },
];
