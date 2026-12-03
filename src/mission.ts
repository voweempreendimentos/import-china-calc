// Modelo da Missão à Feira de Cantão (fonte: PDF "Missão EITC à China", dez/2026).
// Valores em BRL. Estimativas de planejamento, não orçamento firme.

export type Scenario = "economico" | "base" | "alto";
export type PackageKey = "completo" | "terrestre" | "consultoria";

export interface MissionCostItem {
  label: string;
  economico: number;
  base: number;
  alto: number;
  /** true se o item só existe no pacote completo (passagem) */
  airOnly?: boolean;
}

// Itens por participante. Intérpretes e transporte são recalculados a partir das faixas
// do PDF (2 intérpretes x 5 dias x US$180-230 x R$6, dividido por 10; van 3 dias x US$300-500 x R$6, dividido por 10).
// O PDF usava o limite superior no econômico; aqui o econômico usa o limite inferior.
export const missionCosts: MissionCostItem[] = [
  { label: "Passagem São Paulo–Guangzhou (ida e volta)", economico: 5500, base: 7000, alto: 9000, airOnly: true },
  { label: "Hotel, 7 noites, quarto individual", economico: 5880, base: 7560, alto: 9660 },
  { label: "Intérpretes (2 para o grupo, 5 dias, ÷10)", economico: 1080, base: 1500, alto: 1680 },
  { label: "Transporte local (van 3 dias + traslados, ÷10)", economico: 540, base: 1080, alto: 1320 },
  { label: "Seguro-viagem (10 dias)", economico: 300, base: 400, alto: 600 },
  { label: "Chip ou eSIM com internet", economico: 80, base: 100, alto: 150 },
  { label: "Jantar de boas-vindas, material e workshop", economico: 300, base: 400, alto: 500 },
];

export interface MissionParams {
  participants: number;
  scenario: Scenario;
  feePerParticipant: number; // taxa EITC
  reservePct: number;        // reserva de câmbio sobre o custo direto
  fixedCosts: number;        // custos fixos da EITC (viagem própria + divulgação)
}

/** Itens incluídos em cada pacote. */
export function itemsForPackage(pkg: PackageKey): MissionCostItem[] {
  if (pkg === "consultoria") {
    return missionCosts.filter((i) => ["Intérpretes", "Transporte", "Jantar"].some((k) => i.label.startsWith(k)));
  }
  if (pkg === "terrestre") return missionCosts.filter((i) => !i.airOnly);
  return missionCosts;
}

/** Custo direto do pacote no cenário escolhido. */
export function packageDirectCost(scenario: Scenario, pkg: PackageKey): number {
  return itemsForPackage(pkg).reduce((s, i) => s + i[scenario], 0);
}

export function packagePrice(p: MissionParams, pkg: PackageKey) {
  const direct = packageDirectCost(p.scenario, pkg);
  const reserve = direct * (p.reservePct / 100);
  const total = direct + reserve + p.feePerParticipant;
  return { direct, reserve, fee: p.feePerParticipant, total };
}

/** Resultado da EITC antes de impostos para N participantes. */
export function eitcResult(participants: number, feePerParticipant: number, fixedCosts: number): number {
  return participants * feePerParticipant - fixedCosts;
}

/** Menor número de participantes para não ter prejuízo. */
export function breakEvenParticipants(feePerParticipant: number, fixedCosts: number): number {
  if (feePerParticipant <= 0) return Infinity;
  return Math.ceil(fixedCosts / feePerParticipant);
}
