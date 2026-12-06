// Marca própria: roteiro, pontuação de produtos, sugestão de nomes e prospecção de clientes e representantes.
// Triagem para decidir o que pesquisar. Não substitui advogado de marcas, despachante ou consultoria regulatória.

export interface RoadmapStep { id: string; area: string; title: string; detail: string }

export const roadmap: RoadmapStep[] = [
  { id: "demanda", area: "1. Validar", title: "Confirmar a demanda do produto", detail: "Use o Radar e a Pesquisa de produtos. Veja concorrentes, preço médio e avaliações. Sem demanda clara, não avance." },
  { id: "regra", area: "2. Regulamentar", title: "Levantar NCM e certificações", detail: "Confirme NCM e alíquotas com o despachante. Verifique Anatel (equipamento com rádio), Inmetro (eletroeletrônicos, brinquedos) e Anvisa (cosméticos, higiene, suplementos)." },
  { id: "marca", area: "3. Marca", title: "Escolher e checar o nome da marca", detail: "Pesquise o nome na base de marcas do INPI, no Google, nos marketplaces e nas redes sociais. Depois, deposite o pedido na classe correta, com apoio de advogado de marcas." },
  { id: "fornecedor", area: "4. Fornecedor", title: "Contratar fabricante (OEM/ODM)", detail: "Peça amostras com a sua marca e embalagem. No contrato, defina exclusividade, prazo de produção e a quem pertencem a arte e os moldes." },
  { id: "rotulo", area: "5. Embalagem", title: "Rotulagem e código de barras", detail: "Rótulo em português com importador, CNPJ, lote e avisos obrigatórios da categoria. Código GTIN/EAN pela GS1 Brasil." },
  { id: "piloto", area: "6. Testar", title: "Lote piloto e teste de mercado", detail: "Compre um lote pequeno, venda em um ou dois canais e meça visitas, conversão e devoluções antes de escalar." },
  { id: "canais", area: "7. Vender", title: "Definir canais e representantes", detail: "Marketplace, loja própria e B2B. Para atacado, use representantes com comissão ou distribuidores com tabela de preço." },
  { id: "pos", area: "8. Manter", title: "Garantia, SAC e reposição", detail: "Defina prazo de garantia e canal de atendimento. Controle o estoque mínimo e reserve caixa para o próximo pedido." },
];

const strip = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]/g, "");
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

// Gera ideias de nome a partir de palavras-chave. Não verifica disponibilidade: isso é feito no INPI e na internet.
export function brandNameIdeas(keywords: string[], max = 24): string[] {
  const words = keywords.map(strip).filter((w) => w.length >= 2);
  const out = new Set<string>();
  for (const w of words) {
    out.add(cap(w));
    for (const suf of ["pro", "max", "plus", "go"]) out.add(cap(w + suf));
  }
  for (let i = 0; i < words.length; i++) {
    for (let j = 0; j < words.length; j++) {
      if (i === j) continue;
      out.add(cap(words[i] + words[j]));
      out.add(cap(words[i].slice(0, 4) + words[j].slice(0, 3)));
    }
  }
  return [...out].filter((n) => n.length >= 4 && n.length <= 14).slice(0, max);
}

export const brandChecks = [
  "Busca de marcas no INPI (classe do seu produto)",
  "Busca no Google pelo nome, com 'marca' e com o nome do segmento",
  "Disponibilidade de @ nas redes sociais e de domínio .com.br",
  "Nome já usado em marketplaces (Mercado Livre, Shopee, Amazon)",
  "Nome não parecido com marca famosa (evita conflito e confusão)",
];

export interface Candidate {
  id: string;
  name: string;
  demand: number;          // 1 a 5: tamanho e clareza da demanda
  marginPct: number | null; // margem estimada na Pesquisa de produtos
  certRisk: number;        // 1 a 5: exigência de certificação (5 = muito exigente)
  competition: number;     // 1 a 5: concorrência (5 = muito concorrido)
  brandRisk: boolean;      // produto de marca famosa, com falsificação
  supplierReady: boolean;  // fornecedor OEM/ODM já cotou e enviou amostra
  notes: string;
}

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

// Pontuação de 0 a 100. Pesos: demanda 25, margem 25, certificação 20, concorrência 15, fornecedor 15.
export function scoreCandidate(c: Candidate): { score: number; flags: string[] } {
  const flags: string[] = [];
  const demand = (clamp(c.demand, 1, 5) - 1) / 4 * 25;
  const margin = c.marginPct === null ? 0 : clamp(c.marginPct, 0, 40) / 40 * 25;
  const cert = (5 - clamp(c.certRisk, 1, 5)) / 4 * 20;
  const comp = (5 - clamp(c.competition, 1, 5)) / 4 * 15;
  const supplier = c.supplierReady ? 15 : 0;
  let score = demand + margin + cert + comp + supplier;
  if (c.brandRisk) { score -= 15; flags.push("Produto de marca famosa: risco de falsificação e de conflito de marca"); }
  if (c.marginPct === null) flags.push("Margem não calculada: use a Pesquisa de produtos");
  if (clamp(c.certRisk, 1, 5) >= 4) flags.push("Certificação exigente: confirme prazo e custo antes");
  if (!c.supplierReady) flags.push("Sem fornecedor cotado");
  return { score: Math.round(clamp(score, 0, 100)), flags };
}

export type ContactKind = "representante" | "distribuidor" | "atacado" | "varejo" | "marketplace";
export const contactKindLabels: Record<ContactKind, string> = {
  representante: "Representante comercial",
  distribuidor: "Distribuidor",
  atacado: "Atacadista",
  varejo: "Varejo / loja",
  marketplace: "Vendedor em marketplace",
};
export const contactStages = ["a contatar", "contatado", "interessado", "negociando", "fechado", "descartado"] as const;
export type ContactStage = (typeof contactStages)[number];

export interface Contact {
  id: string;
  name: string;
  company: string;
  kind: ContactKind;
  region: string;
  product: string;
  phone: string;
  email: string;
  stage: ContactStage;
  nextAction: string;
  nextDate: string;   // AAAA-MM-DD
  notes: string;
}

export function newContact(id: string): Contact {
  return { id, name: "", company: "", kind: "representante", region: "", product: "", phone: "", email: "", stage: "a contatar", nextAction: "", nextDate: "", notes: "" };
}

export function dueContacts(list: Contact[], today: string): Contact[] {
  return list.filter((c) => c.nextDate !== "" && c.nextDate <= today && c.stage !== "fechado" && c.stage !== "descartado");
}

export function countByContactStage(list: Contact[]): Record<ContactStage, number> {
  const out = Object.fromEntries(contactStages.map((s) => [s, 0])) as Record<ContactStage, number>;
  for (const c of list) out[c.stage] += 1;
  return out;
}

// Buscas no Google para achar representantes, distribuidores e fabricantes. Os resultados precisam ser conferidos.
export function repSearchLinks(product: string, region: string): { label: string; url: string }[] {
  const p = product.trim() || "produto";
  const r = region.trim();
  const queries = [
    `representante comercial ${p} ${r}`.trim(),
    `distribuidor ${p} atacado ${r}`.trim(),
    `fabricante ${p} private label Brasil`,
    `importador ${p} marca própria`,
  ];
  return queries.map((q) => ({ label: q, url: `https://www.google.com/search?q=${encodeURIComponent(q)}` }));
}
