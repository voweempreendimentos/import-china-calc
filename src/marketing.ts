// Marketing: textos de anúncio, palavras-chave e medidas do criativo. Não publica nada: você revisa e posta.

export type Audience = "consumidor" | "empresas" | "revendedores";
export const audienceLabels: Record<Audience, string> = {
  consumidor: "Consumidor final",
  empresas: "Empresas que querem importar",
  revendedores: "Revendedores e lojistas",
};

export type CreativeFormat = "feed" | "stories";
export const creativeSizes: Record<CreativeFormat, { w: number; h: number; label: string }> = {
  feed: { w: 1080, h: 1080, label: "Feed (1080 × 1080)" },
  stories: { w: 1080, h: 1920, label: "Stories / Reels (1080 × 1920)" },
};

export interface AdInput {
  produto: string;
  preco: number | null;
  marca: string;
  beneficios: string[];
  publico: Audience;
  cta: string;
}

export interface AdCopy { headlines: string[]; texts: string[]; keywords: string[] }

const money = (v: number) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

export function keywordIdeas(produto: string, publico: Audience): string[] {
  const p = produto.trim() || "produto";
  if (publico === "empresas") return [`como importar ${p} da China`, `importadora de ${p}`, `fornecedor de ${p} China`, `${p} atacado importação`, `${p} private label`];
  if (publico === "revendedores") return [`${p} atacado`, `${p} para revenda`, `distribuidor de ${p}`];
  return [`${p} melhor preço`, `comprar ${p}`, `${p} com entrega`, `${p} promoção`];
}

export function adCopy(i: AdInput): AdCopy {
  const p = i.produto.trim() || "seu produto";
  const brand = i.marca.trim();
  const b = i.beneficios.map((x) => x.trim()).filter(Boolean);
  const price = i.preco && i.preco > 0 ? ` por ${money(i.preco)}` : "";
  const bullets = (b.length ? b : ["Preço direto do fabricante", "Entrega acompanhada"]).map((x) => `✔ ${x}`).join("\n");
  const cta = i.cta.trim() || "Chame no WhatsApp";

  if (i.publico === "empresas") {
    return {
      headlines: [`Importe ${p} direto do fabricante`, `${p}: compre com margem de revenda`, `Quer importar ${p} da China? Fale com a gente`],
      texts: [
        `Sua empresa revende ${p}? Importamos direto do fabricante, com custo estimado transparente e lote sob medida.\n${bullets}\n${cta}.`,
        `Compre ${p} com preço de importação, sem intermediário.\n${bullets}\n${cta}.`,
      ],
      keywords: keywordIdeas(p, i.publico),
    };
  }
  return {
    headlines: [`${p}${brand ? ` ${brand}` : ""}${price}`, `${p}: ${b[0] ?? "qualidade e preço direto"}`, `Garanta o seu ${p}`],
    texts: [
      `${p}${brand ? ` ${brand}` : ""}${price}.\n${bullets}\n${cta}!`,
      `Procurando ${p}? Veja o que você leva:\n${bullets}\n${cta}.`,
    ],
    keywords: keywordIdeas(p, i.publico),
  };
}

export interface Token { w: string; hi: boolean }

/** Texto com *palavra* para destacar em amarelo. Retorna palavras já separadas. */
export function parseHighlight(text: string): Token[] {
  const out: Token[] = [];
  text.split("*").forEach((seg, i) => {
    for (const w of seg.split(/\s+/)) if (w) out.push({ w, hi: i % 2 === 1 });
  });
  return out;
}
