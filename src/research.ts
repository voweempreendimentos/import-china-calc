// Pesquisa de produto: custo de importação + preço de venda no Brasil -> estimativa de lucro.
// Os dados de entrada (preço Alibaba, concorrentes BR) são informados pelo usuário.
import { calculateImport, type ImportInput } from "./calc";

export interface SaleChannel {
  name: string;
  feePct: number; // comissão do marketplace
  adsPct: number; // mídia/anúncios sobre a venda
}

export interface Product {
  id: string;
  name: string;
  alibabaUrl: string;
  fobUsdPerUnit: number;
  moq: number;               // pedido mínimo = lote analisado
  freightUsdTotal: number;   // frete do lote
  ncmLabel: string;
  iiPct: number;
  ipiPct: number;
  pisPct: number;
  cofinsPct: number;
  icmsPct: number;
  seaFreight: boolean;
  expensesBrl: number;       // despesas aduaneiras do lote
  packagingBrlPerUnit: number;
  taxOnSalePct: number;      // imposto sobre a venda (ex.: Simples), estimado
  competitorPricesBrl: number[]; // preços coletados manualmente no Brasil
  notes: string;
}

export interface Analysis {
  landedPerUnit: number;
  medianPriceBrl: number | null;
  minPriceBrl: number | null;
  maxPriceBrl: number | null;
  feesPerUnit: number;
  netPerUnit: number | null;     // lucro por unidade
  marginPct: number | null;      // lucro / preço de venda
  roiPct: number | null;         // lucro / custo landed
  lotProfit: number | null;      // lucro se vender o lote inteiro
  lotInvestment: number;         // custo total do lote
}

export function median(values: number[]): number | null {
  if (values.length === 0) return null;
  const s = [...values].sort((a, b) => a - b);
  const mid = Math.floor(s.length / 2);
  return s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2;
}

export function analyzeProduct(p: Product, usdRate: number, channel: SaleChannel, lossPct: number, iofPct: number, insurancePct: number): Analysis {
  const input: ImportInput = {
    fobUsdPerUnit: p.fobUsdPerUnit,
    quantity: Math.max(1, p.moq),
    freightUsd: p.freightUsdTotal,
    insurancePct,
    usdRate,
    iiPct: p.iiPct,
    ipiPct: p.ipiPct,
    pisPct: p.pisPct,
    cofinsPct: p.cofinsPct,
    icmsPct: p.icmsPct,
    seaFreight: p.seaFreight,
    expensesBrl: p.expensesBrl,
    iofPct,
    lossPct,
    marginPct: 0,
  };
  const r = calculateImport(input);
  const landedPerUnit = r.landedPerUnit + p.packagingBrlPerUnit;
  const medianPrice = median(p.competitorPricesBrl);
  const prices = p.competitorPricesBrl;
  const minP = prices.length ? Math.min(...prices) : null;
  const maxP = prices.length ? Math.max(...prices) : null;

  const lotInvestment = landedPerUnit * Math.max(1, p.moq);
  if (medianPrice === null) {
    return { landedPerUnit, medianPriceBrl: null, minPriceBrl: minP, maxPriceBrl: maxP, feesPerUnit: 0, netPerUnit: null, marginPct: null, roiPct: null, lotProfit: null, lotInvestment };
  }
  const feesPct = (channel.feePct + channel.adsPct + p.taxOnSalePct) / 100;
  const feesPerUnit = medianPrice * feesPct;
  const netPerUnit = medianPrice - feesPerUnit - landedPerUnit;
  return {
    landedPerUnit,
    medianPriceBrl: medianPrice,
    minPriceBrl: minP,
    maxPriceBrl: maxP,
    feesPerUnit,
    netPerUnit,
    marginPct: (netPerUnit / medianPrice) * 100,
    roiPct: (netPerUnit / landedPerUnit) * 100,
    lotProfit: netPerUnit * Math.max(1, p.moq),
    lotInvestment,
  };
}

/** Lê preços colados (um por linha ou separados por ;). Aceita "R$ 1.299,90" e "1299.90". */
export function parsePrices(text: string): number[] {
  return text
    .split(/[\n;]+/)
    .map((t) => t.trim())
    .filter(Boolean)
    .map((t) => {
      const clean = t.replace(/R\$\s?/i, "").replace(/\./g, "").replace(",", ".");
      return Number(clean);
    })
    .filter((n) => Number.isFinite(n) && n > 0);
}

export function newProduct(id: string): Product {
  return {
    id, name: "", alibabaUrl: "", fobUsdPerUnit: 0, moq: 1, freightUsdTotal: 0, ncmLabel: "",
    iiPct: 16, ipiPct: 0, pisPct: 2.1, cofinsPct: 9.65, icmsPct: 18, seaFreight: false,
    expensesBrl: 0, packagingBrlPerUnit: 0, taxOnSalePct: 0, competitorPricesBrl: [], notes: "",
  };
}

/** Primeiro número de um texto de preço: "US$ 2,78", "$2.78-3.38", "2,78". Retorna o menor valor da faixa. */
export function firstPrice(text: string): number | null {
  const m = text.replace(/US\$|\$|R\$/gi, "").match(/\d+(?:[.,]\d+)?/g);
  if (!m) return null;
  const raw = m[0];
  // Se houver ponto e vírgula, o último é o decimal. Se houver só um, ele é o decimal.
  const num = raw.includes(",") && raw.includes(".")
    ? Number(raw.replace(/\./g, "").replace(",", "."))
    : Number(raw.replace(",", "."));
  return Number.isFinite(num) ? num : null;
}

/** Lê anúncios colados, uma linha por anúncio, campos separados por ; ou tab:
 *  nome; preço FOB (USD); pedido mínimo; prazo (dias); fornecedor; link
 */
export function parseListingLines(text: string): Partial<Product>[] {
  return text
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean)
    .map((line) => {
      const parts = line.split(/\t|;/).map((x) => x.trim());
      const [name = "", fob = "", moq = "", lead = "", supplier = "", link = ""] = parts;
      const moqNum = Number((moq.match(/\d+/) ?? ["1"])[0]);
      const leadNum = (lead.match(/\d+/) ?? [""])[0];
      return {
        name,
        fobUsdPerUnit: firstPrice(fob) ?? 0,
        moq: Number.isFinite(moqNum) && moqNum > 0 ? moqNum : 1,
        alibabaUrl: /^https?:\/\//.test(link) ? link : "",
        notes: [supplier && `Fornecedor: ${supplier}`, leadNum && `Prazo: ${leadNum} dias`].filter(Boolean).join(" · "),
      };
    })
    .filter((p) => p.name);
}

/** Link de busca pública no Alibaba.com para um produto. Abrir manualmente; não faz coleta. */
export function alibabaSearchUrl(product: string): string {
  return "https://www.alibaba.com/trade/search?SearchText=" + encodeURIComponent(product.trim());
}

// Converte número escrito em inglês ("1,250.50") ou português ("1.250,50") ou simples ("10.50").
export function parseNumber(raw: string): number | null {
  let t = raw.trim();
  if (!t) return null;
  if (t.includes(",") && t.includes(".")) {
    t = t.lastIndexOf(",") > t.lastIndexOf(".") ? t.replace(/\./g, "").replace(",", ".") : t.replace(/,/g, "");
  } else if (t.includes(",")) {
    t = /,\d{3}$/.test(t) ? t.replace(/,/g, "") : t.replace(",", ".");
  }
  const n = Number(t);
  return Number.isFinite(n) ? n : null;
}

// Lê o texto copiado de uma página de produto do Alibaba (ou similar).
// Preenche só o que encontrar: nome, preço FOB (menor faixa) e pedido mínimo. O resto fica para você revisar.
export function parseProductPageText(text: string): { name?: string; fobUsdPerUnit?: number; moq?: number } {
  const out: { name?: string; fobUsdPerUnit?: number; moq?: number } = {};
  const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const name = lines.find((l) => l.length >= 8 && !/[$]/.test(l) && !/\bmin\.?\s*order|\bpedido\b|\bmoq\b|\bminimum order\b/i.test(l));
  if (name) out.name = name.slice(0, 120);

  const price = text.match(/(?:US\s*)?\$\s*([\d][\d.,]*)/i);
  if (price) {
    const n = parseNumber(price[1]);
    if (n !== null && n > 0) out.fobUsdPerUnit = n;
  }

  const moq = text.match(/(?:min\.?\s*order|minimum order|pedido\s+m[ií]nimo|moq|quantidade\s+m[ií]nima)[^\d\n]{0,25}([\d][\d.,]*)/i);
  if (moq) {
    const n = parseNumber(moq[1]);
    if (n !== null && n > 0) out.moq = Math.round(n);
  }
  return out;
}
