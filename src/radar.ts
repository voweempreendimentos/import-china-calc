// Radar de produtos: sinais de tendência de buscas públicas (blogs de plataforma e rankings de 2025/2026).
// NÃO são dados de vendas e NÃO são atualizados automaticamente. Revise a lista manualmente.

export interface RadarSource { id: string; label: string; url: string; note: string }

export const radarSources: Record<string, RadarSource> = {
  mlNuvem: { id: "mlNuvem", label: "Nuvemshop: mais vendidos no Mercado Livre", url: "https://nuvemshop.com.br/blog/produtos-mais-vendidos-no-mercado-livre/", note: "Blog de vendedor, 2026" },
  mlNubi: { id: "mlNubi", label: "Nubimetrics: fevereiro de 2026", url: "https://academia.nubimetrics.com/pt/fevereiro", note: "Análise de dados de mercado" },
  mlJaguar: { id: "mlJaguar", label: "Jaguarsheet: ranking por categoria (dados de agosto)", url: "https://jaguarsheet.com/pt/blog/productos-mas-vendidos-mercado-livre-2026", note: "Ordem de ranking, sem volume" },
  shopeeMapa: { id: "shopeeMapa", label: "Shopee: Mapa Shopee 2026 (por estado)", url: "https://shopee.com.br/blog/", note: "Levantamento da própria plataforma, out/2025 a mar/2026" },
  shopeeNuvem: { id: "shopeeNuvem", label: "Nuvemshop: 40 mais vendidos na Shopee", url: "https://www.nuvemshop.com.br/blog/produtos-mais-vendidos-na-shopee/", note: "Blog de vendedor, 2026" },
  amzNuvem: { id: "amzNuvem", label: "Nuvemshop: mais vendidos na Amazon", url: "https://www.nuvemshop.com.br/blog/produtos-mais-vendidos-na-amazon/", note: "Blog de vendedor, 2026" },
  amzBling: { id: "amzBling", label: "Bling: top 100 mais vendidos na Amazon", url: "https://blog.bling.com.br/produtos-mais-vendidos-amazon/", note: "Blog de vendedor" },
  amzPrime: { id: "amzPrime", label: "Amazon Prime Day 2026 no Brasil (balanço)", url: "https://gironews.com/varejo-digital/amazon-revela-os-produtos-mais-vendidos-no-prime-day-2026-no-brasil/", note: "Notícia sobre balanço da empresa" },
  google: { id: "google", label: "Google Trends BR (buscas de 2026)", url: "https://trends.google.com/trends/explore?geo=BR", note: "Buscas, não vendas" },
};

export interface RadarItem {
  id: string;
  name: string;
  category: string;
  sources: string[];       // chaves de radarSources
  certification: string;   // certificação ou homologação que pode ser exigida (a verificar)
  brandRisk: boolean;      // marca conhecida: risco de falsificação e de direito de marca
  notes: string;
}

export const radarItems: RadarItem[] = [
  { id: "eletronicos-baratos", name: "Eletrônicos de baixo custo (acessórios)", category: "Eletrônicos", sources: ["shopeeNuvem", "amzNuvem"], certification: "Anatel: homologação obrigatória para equipamento com rádio", brandRisk: false, notes: "Citados como tendência em blogs da Shopee e da Amazon para 2026." },
  { id: "fone", name: "Fone de ouvido Bluetooth", category: "Eletrônicos", sources: ["mlNubi", "amzNuvem"], certification: "Anatel: homologação obrigatória para equipamento com rádio", brandRisk: true, notes: "Aparece em rankings do Mercado Livre e da Amazon. Muitas marcas conhecidas." },
  { id: "smartphone", name: "Smartphones", category: "Eletrônicos", sources: ["mlNuvem", "amzPrime"], certification: "Anatel: homologação obrigatória. Alto risco regulatório para importação individual", brandRisk: true, notes: "Categoria líder em vários rankings. Não recomendado sem homologação." },
  { id: "drone", name: "Drone", category: "Eletrônicos", sources: ["shopeeMapa"], certification: "Anatel e regras de aviação civil (ANAC): verificar", brandRisk: false, notes: "Destaque em Mato Grosso no Mapa Shopee 2026." },
  { id: "ssd", name: "SSD e acessórios de informática", category: "Informática", sources: ["mlNuvem", "shopeeMapa"], certification: "Verificar exigências de importação para informática", brandRisk: true, notes: "Muitas marcas conhecidas. Verificar falsificação." },
  { id: "lampada-smart", name: "Lâmpadas inteligentes", category: "Eletrônicos", sources: ["amzNuvem"], certification: "Anatel: verificar se há rádio (Wi-Fi/Bluetooth)", brandRisk: false, notes: "Citadas como destaque de eletrônicos na Amazon." },
  { id: "robo-aspirador", name: "Robô aspirador", category: "Casa e cozinha", sources: ["amzNuvem"], certification: "Inmetro e Anatel (se tiver rádio): verificar", brandRisk: true, notes: "Citado em ranking de eletrônicos da Amazon. Preço alto, marcas conhecidas." },
  { id: "eletrodomestico", name: "Eletrodomésticos pequenos (air fryer, liquidificador, sanduicheira)", category: "Casa e cozinha", sources: ["mlNuvem", "amzNuvem", "shopeeNuvem"], certification: "Inmetro e tomada/voltagem: verificar caso a caso", brandRisk: false, notes: "Recorrente nos rankings de Mercado Livre, Amazon e Shopee." },
  { id: "utilidades", name: "Utilidades domésticas (life hack)", category: "Casa e cozinha", sources: ["shopeeNuvem"], certification: "Sem certificação específica identificada", brandRisk: false, notes: "Citadas como tendência de baixo custo e compra por impulso." },
  { id: "lencol", name: "Jogo de lençol casal 400 fios", category: "Casa e cozinha", sources: ["shopeeNuvem"], certification: "Têxtil: sem certificação específica identificada", brandRisk: false, notes: "Citado em listas de tendência da Shopee (dado de blog, não verificado)." },
  { id: "tapete", name: "Tapete de sala", category: "Casa e cozinha", sources: ["shopeeNuvem"], certification: "Sem certificação específica identificada", brandRisk: false, notes: "Citado em listas de tendência da Shopee." },
  { id: "torneira", name: "Torneira para pia de cozinha", category: "Casa e cozinha", sources: ["shopeeNuvem"], certification: "Verificar normas de metais hidráulicos (ABNT)", brandRisk: false, notes: "Citada em listas de tendência da Shopee." },
  { id: "copo-termico", name: "Copo térmico de marca famosa", category: "Casa e cozinha", sources: ["google", "amzPrime"], certification: "Sem certificação específica identificada", brandRisk: true, notes: "Marca muito falsificada. Risco de direito de marca alto." },
  { id: "ventilador", name: "Ventilador", category: "Casa e cozinha", sources: ["amzNuvem"], certification: "Inmetro: verificar", brandRisk: false, notes: "Citado em ranking de itens recorrentes da Amazon." },
  { id: "fralda", name: "Fraldas", category: "Bebês", sources: ["amzNuvem"], certification: "Anvisa: produto higiênico, verificar regularização", brandRisk: true, notes: "Consumo recorrente. Marcas grandes dominam." },
  { id: "beleza", name: "Beleza e cuidados pessoais", category: "Beleza e cuidados", sources: ["amzNuvem", "amzBling", "mlNubi"], certification: "Cosméticos: possível regularização Anvisa (verificar)", brandRisk: false, notes: "Categoria em destaque na Amazon e no Mercado Livre." },
  { id: "aparador", name: "Aparador de pelos (barbearia)", category: "Beleza e cuidados", sources: ["mlNubi"], certification: "Eletrodoméstico: verificar exigência de certificação Inmetro", brandRisk: false, notes: "Citado na Nubimetrics em fevereiro de 2026." },
  { id: "body-splash", name: "Body splash (perfume corporal)", category: "Beleza e cuidados", sources: ["google"], certification: "Cosméticos: possível regularização Anvisa (verificar)", brandRisk: true, notes: "Apareceu no ranking de buscas do Google em 2026." },
  { id: "fantasia", name: "Fantasias", category: "Brinquedos e festas", sources: ["mlNubi"], certification: "Sem certificação específica identificada (verificar tecidos e acessórios)", brandRisk: false, notes: "Forte sazonalidade (ex.: Halloween, carnaval)." },
  { id: "squishy", name: "Squishies", category: "Brinquedos e festas", sources: ["google"], certification: "Brinquedo: exige certificação Inmetro para o mercado brasileiro (verificar)", brandRisk: false, notes: "Apareceu no ranking de buscas do Google em 2026." },
  { id: "suplemento", name: "Suplementos", category: "Saúde e esporte", sources: ["mlJaguar"], certification: "Anvisa: suplementos têm regras específicas. Alto risco regulatório", brandRisk: false, notes: "Categoria mais concentrada no Mercado Livre (dado de agosto)." },
  { id: "calcado-roupa", name: "Calçados e roupas", category: "Moda", sources: ["mlNuvem", "shopeeMapa"], certification: "Sem certificação específica (verificar tamanhos e etiquetagem)", brandRisk: true, notes: "Moda acessível em destaque. Muitas marcas falsificadas." },
  { id: "bota-coturno", name: "Bota coturno masculina", category: "Moda", sources: ["shopeeMapa"], certification: "Sem certificação específica identificada", brandRisk: false, notes: "Destaque em Goiás no Mapa Shopee 2026." },
  { id: "bandagem", name: "Bandagens para muay thai e boxe", category: "Saúde e esporte", sources: ["shopeeMapa"], certification: "Sem certificação específica identificada", brandRisk: false, notes: "Destaque no Rio de Janeiro no Mapa Shopee 2026." },
  { id: "livro", name: "Livros de desenvolvimento pessoal", category: "Livros e papelaria", sources: ["amzBling"], certification: "Sem certificação específica identificada", brandRisk: false, notes: "Títulos como Hábitos Atômicos aparecem no topo. Importação de livro tem regra própria." },
];

export const radarCategories = Array.from(new Set(radarItems.map((i) => i.category))).sort();

export function googleSearchUrl(name: string): string {
  return `https://www.google.com/search?q=${encodeURIComponent(name + " mais vendidos Brasil")}`;
}

export const RADAR_PICK_KEY = "import-calc-radar-pick";

export function sendToResearch(item: RadarItem): void {
  try { localStorage.setItem(RADAR_PICK_KEY, JSON.stringify({ name: item.name, category: item.category, notes: item.notes, certification: item.certification })); } catch { /* indisponível */ }
}
