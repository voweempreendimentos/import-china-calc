// Casos de pesquisa de exemplo, para carregar manualmente na aba "Pesquisa de produtos".
// Premissas e preços vêm de buscas na web (anúncios), NÃO de negócios fechados.
import { newProduct, type Product } from "./research";

const common = { seaFreight: true, expensesBrl: 1500, iiPct: 16, ipiPct: 0, pisPct: 2.1, cofinsPct: 9.65, icmsPct: 18 };

export function exampleProducts(): Product[] {
  return [
    {
      ...newProduct("ex-silicone"), ...common, name: "Kit 12 utensílios silicone (exemplo)",
      fobUsdPerUnit: 3.0, moq: 500, freightUsdTotal: 600, packagingBrlPerUnit: 1.5,
      competitorPricesBrl: [24.99, 33.99, 38.99, 39.76], ncmLabel: "verificar",
      notes: "FOB de anúncios Alibaba US$ 2,78–3,38. Preços BR de Mercado Livre, Magalu e cupons. Resultado negativo.",
    },
    {
      ...newProduct("ex-pet"), ...common, name: "Kit 2 tigelas inox pet (exemplo)",
      fobUsdPerUnit: 5.4, moq: 1000, freightUsdTotal: 600, packagingBrlPerUnit: 2,
      competitorPricesBrl: [29.98, 31.98, 44.46], ncmLabel: "verificar",
      notes: "2 × US$ 2,70 (anúncio Global Sources, MOQ 1000). Resultado negativo.",
    },
    {
      ...newProduct("ex-led"), ...common, name: "Luminária LED sobrepor (exemplo, NÃO CONCLUSIVO)",
      fobUsdPerUnit: 6.0, moq: 300, freightUsdTotal: 600, packagingBrlPerUnit: 3,
      competitorPricesBrl: [49.5, 78.99, 119.18, 186.23], ncmLabel: "verificar",
      notes: "FOB de US$ 6 é premissa minha. Preços BR são de plafons e spots, não comparáveis às lâmpadas noturnas do Alibaba.",
    },
    {
      ...newProduct("ex-cadeira"), ...common, name: "Cadeira gamer (exemplo, premissas frágeis)",
      fobUsdPerUnit: 30, moq: 500, freightUsdTotal: 3000, expensesBrl: 2500, packagingBrlPerUnit: 15,
      competitorPricesBrl: [405.55, 599, 670, 774, 838, 858.45, 899.9, 1000, 1100, 1118, 1243, 1377], ncmLabel: "verificar",
      notes: "FOB US$ 25–36 de anúncios (faixa média). Concorrentes de marcas e especificações mistas. Frete estimado por volume. Margem alta, mas sensível ao FOB real.",
    },
    {
      ...newProduct("ex-pistola"), ...common, name: "Pistola massageadora (exemplo)",
      fobUsdPerUnit: 5.99, moq: 500, freightUsdTotal: 600, packagingBrlPerUnit: 3,
      competitorPricesBrl: [98.91, 119, 128, 184.9, 277.39], ncmLabel: "verificar",
      notes: "FOB US$ 5,45–5,99 de anúncios (faixa de 1000+ un. em alguns). Verificar se exige registro ou homologação antes de importar. Margem apertada.",
    },
  ];
}
