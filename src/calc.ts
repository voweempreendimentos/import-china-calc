// Motor de cálculo de custo landed para importação formal (DI).
// Todas as alíquotas são entradas. Os valores padrão são EXEMPLOS e devem
// ser confirmados por despachante/contador para cada NCM e estado.

export interface ImportInput {
  /** Valor FOB unitário em USD */
  fobUsdPerUnit: number;
  quantity: number;
  /** Frete internacional total em USD (rateado no lote) */
  freightUsd: number;
  /** Seguro em percentual do valor FOB total */
  insurancePct: number;
  /** Taxa de câmbio BRL por USD (PTAX ou cotação usada) */
  usdRate: number;
  /** Alíquotas do NCM, em percentual */
  iiPct: number;
  ipiPct: number;
  pisPct: number;
  cofinsPct: number;
  /** ICMS do estado de destino, em percentual */
  icmsPct: number;
  /** Frete marítimo? Se sim, aplica AFRMM de 25% sobre o frete */
  seaFreight: boolean;
  /** Despesas em BRL (Siscomex, despachante, porto, armazenagem, transporte interno...) */
  expensesBrl: number;
  /** IOF sobre câmbio, em percentual sobre o valor FOB em BRL */
  iofPct: number;
  /** Perda/avaria esperada, em percentual do custo total */
  lossPct: number;
  /** Margem alvo sobre o preço de venda, em percentual */
  marginPct: number;
}

export interface ImportResult {
  fobBrl: number;
  freightBrl: number;
  insuranceBrl: number;
  cifBrl: number;
  ii: number;
  ipi: number;
  pis: number;
  cofins: number;
  afrmm: number;
  icms: number;
  totalTaxes: number;
  expensesBrl: number;
  iof: number;
  lossBrl: number;
  landedTotal: number;
  landedPerUnit: number;
  minSalePerUnit: number;
}

const pct = (v: number) => v / 100;

export function calculateImport(input: ImportInput): ImportResult {
  const fobUsd = input.fobUsdPerUnit * input.quantity;
  const fobBrl = fobUsd * input.usdRate;
  const freightBrl = input.freightUsd * input.usdRate;
  const insuranceBrl = fobBrl * pct(input.insurancePct);

  // Valor aduaneiro (CIF)
  const cifBrl = fobBrl + freightBrl + insuranceBrl;

  // Tributos federais
  const ii = cifBrl * pct(input.iiPct);
  const ipi = (cifBrl + ii) * pct(input.ipiPct);

  // PIS/COFINS na importação: base "por dentro" (inclui os próprios tributos)
  const pisCofinsRate = pct(input.pisPct + input.cofinsPct);
  const pisCofinsBase = (cifBrl + ii + ipi) / (1 - pisCofinsRate);
  const pis = pisCofinsBase * pct(input.pisPct);
  const cofins = pisCofinsBase * pct(input.cofinsPct);

  // AFRMM (adicional ao frete para renovação da marinha mercante, só por mar)
  const afrmm = input.seaFreight ? freightBrl * 0.25 : 0;

  // ICMS "por dentro": base inclui federais, AFRMM e despesas aduaneiras
  const icmsBase = cifBrl + ii + ipi + pis + cofins + afrmm + input.expensesBrl;
  const icmsRate = pct(input.icmsPct);
  const icms = (icmsBase / (1 - icmsRate)) * icmsRate;

  const totalTaxes = ii + ipi + pis + cofins + afrmm + icms;
  const iof = fobBrl * pct(input.iofPct);

  const beforeLoss = cifBrl + totalTaxes + input.expensesBrl + iof;
  const lossBrl = beforeLoss * pct(input.lossPct);
  const landedTotal = beforeLoss + lossBrl;
  const landedPerUnit = input.quantity > 0 ? landedTotal / input.quantity : 0;

  // Preço mínimo de venda para atingir a margem sobre o preço (markup por margem)
  const marginRate = pct(input.marginPct);
  const minSalePerUnit = marginRate < 1 ? landedPerUnit / (1 - marginRate) : Infinity;

  return {
    fobBrl,
    freightBrl,
    insuranceBrl,
    cifBrl,
    ii,
    ipi,
    pis,
    cofins,
    afrmm,
    icms,
    totalTaxes,
    expensesBrl: input.expensesBrl,
    iof,
    lossBrl,
    landedTotal,
    landedPerUnit,
    minSalePerUnit,
  };
}

export const defaultInput: ImportInput = {
  fobUsdPerUnit: 10,
  quantity: 1000,
  freightUsd: 2500,
  insurancePct: 0.5,
  usdRate: 5.5,
  iiPct: 16,
  ipiPct: 0,
  pisPct: 2.1,
  cofinsPct: 9.65,
  icmsPct: 18,
  seaFreight: true,
  expensesBrl: 3000,
  iofPct: 0.38,
  lossPct: 1,
  marginPct: 30,
};
