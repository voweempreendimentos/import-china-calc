// Funil de vendas de produtos: volume por etapa -> conversões, gargalo, receita e lucro esperado.

export const salesStages = [
  { key: "visitas", label: "Visitas ao anúncio" },
  { key: "interesse", label: "Interesse (clique ou pergunta)" },
  { key: "carrinho", label: "Carrinho" },
  { key: "pedido", label: "Pedido feito" },
  { key: "pago", label: "Pago" },
  { key: "entregue", label: "Entregue" },
] as const;

export type StageKey = (typeof salesStages)[number]["key"];
export type StageCounts = Record<StageKey, number>;

export interface FunnelPeriod {
  id: string;
  label: string;       // ex.: "Semana 49" ou "Dez/2026"
  counts: StageCounts;
  avgTicketBrl: number;     // preço médio de venda
  profitPerUnitBrl: number; // lucro por unidade (da pesquisa de produtos)
  unitsPerOrder: number;
  investmentBrl: number;    // investimento em mídia/anúncios no período
  productRef?: string;      // nome do produto, para ligar ao estoque do processo
}

export function emptyCounts(): StageCounts {
  return Object.fromEntries(salesStages.map((s) => [s.key, 0])) as StageCounts;
}

export interface FunnelResult {
  stageRates: { key: StageKey; label: string; count: number; fromPrev: number | null; fromTop: number | null }[];
  overallPct: number | null;     // entregues / visitas
  bottleneck: { key: StageKey; label: string; fromPrev: number } | null;
  orders: number;
  revenueBrl: number;
  profitBrl: number;             // lucro bruto do período (já descontando mídia)
  netProfitBrl: number;          // após investimento em mídia
  roasX: number | null;          // receita / investimento
}

export function analyzeFunnel(p: FunnelPeriod): FunnelResult {
  const top = p.counts.visitas;
  let prev: number | null = null;
  let worst: { key: StageKey; label: string; fromPrev: number } | null = null;
  const stageRates = salesStages.map((s) => {
    const count = p.counts[s.key];
    const fromPrev = prev !== null && prev > 0 ? (count / prev) * 100 : null;
    const fromTop = top > 0 ? (count / top) * 100 : null;
    if (prev !== null && prev > 0 && fromPrev !== null && (worst === null || fromPrev < worst.fromPrev)) {
      worst = { key: s.key, label: s.label, fromPrev };
    }
    prev = count;
    return { key: s.key, label: s.label, count, fromPrev, fromTop };
  });
  const delivered = p.counts.entregue;
  const orders = p.counts.pedido;
  const units = delivered * p.unitsPerOrder;
  const revenueBrl = delivered * p.unitsPerOrder * p.avgTicketBrl;
  const profitBrl = units * p.profitPerUnitBrl;
  return {
    stageRates,
    overallPct: top > 0 ? (delivered / top) * 100 : null,
    bottleneck: worst,
    orders,
    revenueBrl,
    profitBrl,
    netProfitBrl: profitBrl - p.investmentBrl,
    roasX: p.investmentBrl > 0 ? revenueBrl / p.investmentBrl : null,
  };
}

/** Quantas unidades vender para recuperar o investimento no lote. */
export function unitsToRecover(investmentBrl: number, profitPerUnitBrl: number): number | null {
  if (profitPerUnitBrl <= 0) return null;
  return Math.ceil(investmentBrl / profitPerUnitBrl);
}
