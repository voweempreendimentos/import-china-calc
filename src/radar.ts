// Radar de produtos: categorias e pontos de atenção (certificação, risco de marca).
// NÃO traz dados de vendas. Os números de vendas devem ser conferidos direto no Mercado Livre e na Shopee,
// pelos links de busca ordenada por mais vendidos que aparecem em cada item.

export interface RadarItem {
  id: string;
  name: string;
  category: string;
  certification: string;   // certificação ou homologação que pode ser exigida (a verificar)
  brandRisk: boolean;      // marca conhecida: risco de falsificação e de direito de marca
  notes: string;           // observação de importação (não é dado de vendas)
}

export const radarItems: RadarItem[] = [
  { id: "eletronicos-baratos", name: "Eletrônicos de baixo custo (acessórios)", category: "Eletrônicos", certification: "Anatel: homologação obrigatória para equipamento com rádio", brandRisk: false, notes: "Verifique se o acessório tem rádio (Bluetooth/Wi-Fi) antes de importar." },
  { id: "fone", name: "Fone de ouvido Bluetooth", category: "Eletrônicos", certification: "Anatel: homologação obrigatória para equipamento com rádio", brandRisk: true, notes: "Muitas marcas conhecidas e falsificações." },
  { id: "smartphone", name: "Smartphones", category: "Eletrônicos", certification: "Anatel: homologação obrigatória. Alto risco regulatório para importação individual", brandRisk: true, notes: "Não recomendado sem homologação." },
  { id: "drone", name: "Drone", category: "Eletrônicos", certification: "Anatel e regras de aviação civil (ANAC): verificar", brandRisk: false, notes: "Verifique a regulação de voo antes de importar." },
  { id: "ssd", name: "SSD e acessórios de informática", category: "Informática", certification: "Verificar exigências de importação para informática", brandRisk: true, notes: "Verificar falsificação de marca." },
  { id: "lampada-smart", name: "Lâmpadas inteligentes", category: "Eletrônicos", certification: "Anatel: verificar se há rádio (Wi-Fi/Bluetooth)", brandRisk: false, notes: "" },
  { id: "robo-aspirador", name: "Robô aspirador", category: "Casa e cozinha", certification: "Inmetro e Anatel (se tiver rádio): verificar", brandRisk: true, notes: "Marcas conhecidas e preço alto." },
  { id: "eletrodomestico", name: "Eletrodomésticos pequenos (air fryer, liquidificador, sanduicheira)", category: "Casa e cozinha", certification: "Inmetro e tomada/voltagem: verificar caso a caso", brandRisk: false, notes: "" },
  { id: "utilidades", name: "Utilidades domésticas", category: "Casa e cozinha", certification: "Sem certificação específica identificada", brandRisk: false, notes: "" },
  { id: "lencol", name: "Jogo de lençol", category: "Casa e cozinha", certification: "Têxtil: sem certificação específica identificada", brandRisk: false, notes: "" },
  { id: "tapete", name: "Tapete de sala", category: "Casa e cozinha", certification: "Sem certificação específica identificada", brandRisk: false, notes: "" },
  { id: "torneira", name: "Torneira para pia de cozinha", category: "Casa e cozinha", certification: "Verificar normas de metais hidráulicos (ABNT)", brandRisk: false, notes: "" },
  { id: "copo-termico", name: "Copo térmico de marca famosa", category: "Casa e cozinha", certification: "Sem certificação específica identificada", brandRisk: true, notes: "Marca muito falsificada. Risco de direito de marca alto." },
  { id: "ventilador", name: "Ventilador", category: "Casa e cozinha", certification: "Inmetro: verificar", brandRisk: false, notes: "" },
  { id: "fralda", name: "Fraldas", category: "Bebês", certification: "Anvisa: produto higiênico, verificar regularização", brandRisk: true, notes: "Marcas grandes dominam." },
  { id: "beleza", name: "Beleza e cuidados pessoais", category: "Beleza e cuidados", certification: "Cosméticos: possível regularização Anvisa (verificar)", brandRisk: false, notes: "" },
  { id: "aparador", name: "Aparador de pelos (barbearia)", category: "Beleza e cuidados", certification: "Eletrodoméstico: verificar exigência de certificação Inmetro", brandRisk: false, notes: "" },
  { id: "body-splash", name: "Body splash (perfume corporal)", category: "Beleza e cuidados", certification: "Cosméticos: possível regularização Anvisa (verificar)", brandRisk: true, notes: "Verificar perfumes de marca que são copiados." },
  { id: "fantasia", name: "Fantasias", category: "Brinquedos e festas", certification: "Sem certificação específica identificada (verificar tecidos e acessórios)", brandRisk: false, notes: "Forte sazonalidade (ex.: Halloween, carnaval)." },
  { id: "squishy", name: "Squishies", category: "Brinquedos e festas", certification: "Brinquedo: exige certificação Inmetro para o mercado brasileiro (verificar)", brandRisk: false, notes: "" },
  { id: "suplemento", name: "Suplementos", category: "Saúde e esporte", certification: "Anvisa: suplementos têm regras específicas. Alto risco regulatório", brandRisk: false, notes: "" },
  { id: "calcado-roupa", name: "Calçados e roupas", category: "Moda", certification: "Sem certificação específica (verificar tamanhos e etiquetagem)", brandRisk: true, notes: "Muitas marcas falsificadas." },
  { id: "bota-coturno", name: "Bota coturno masculina", category: "Moda", certification: "Sem certificação específica identificada", brandRisk: false, notes: "" },
  { id: "bandagem", name: "Bandagens para muay thai e boxe", category: "Saúde e esporte", certification: "Sem certificação específica identificada", brandRisk: false, notes: "" },
  { id: "livro", name: "Livros de desenvolvimento pessoal", category: "Livros e papelaria", certification: "Sem certificação específica identificada", brandRisk: false, notes: "Importação de livro tem regra tributária própria." },
];

export const radarCategories = Array.from(new Set(radarItems.map((i) => i.category))).sort();

// Links de busca ordenada por mais vendidos. O número de vendas precisa ser conferido na própria plataforma.
export function mercadoLivreSalesUrl(name: string): string {
  const slug = name.trim().toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  return `https://lista.mercadolivre.com.br/${slug}`;
}

export function shopeeSalesUrl(name: string): string {
  return `https://shopee.com.br/search?keyword=${encodeURIComponent(name)}&sortBy=sales`;
}

export const RADAR_PICK_KEY = "import-calc-radar-pick";

export function sendToResearch(item: RadarItem): void {
  try { localStorage.setItem(RADAR_PICK_KEY, JSON.stringify({ name: item.name, category: item.category, notes: item.notes, certification: item.certification })); } catch { /* indisponível */ }
}
