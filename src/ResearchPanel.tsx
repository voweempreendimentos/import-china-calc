import { useEffect, useMemo, useState } from "react";
import { alibabaSearchUrl, analyzeProduct, newProduct, parseListingLines, parsePrices, parseProductPageText, type Product, type SaleChannel } from "./research";
import { exampleProducts } from "./examples";
import { downloadFile, matchesQuery, toCsv } from "./utils";

const KEY = "import-calc-products";
const brl = (v: number | null) => (v === null ? "—" : v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" }));
const pct = (v: number | null) => (v === null ? "—" : `${v.toLocaleString("pt-BR", { maximumFractionDigits: 1 })}%`);

function load(): Product[] {
  try { const r = localStorage.getItem(KEY); return r ? (JSON.parse(r) as Product[]) : []; } catch { return []; }
}
function save(list: Product[]) {
  try { localStorage.setItem(KEY, JSON.stringify(list)); } catch { /* indisponível */ }
}

export default function ResearchPanel() {
  const [list, setList] = useState<Product[]>(load);
  const [selId, setSelId] = useState<string | null>(null);
  const [usdRate, setUsdRate] = useState(5.87);
  const [lossPct, setLossPct] = useState(1);
  const [iofPct, setIofPct] = useState(0.38);
  const [insurancePct, setInsurancePct] = useState(0.5);
  const [channel, setChannel] = useState<SaleChannel>({ name: "Mercado Livre", feePct: 14, adsPct: 5 });
  const [priceText, setPriceText] = useState("");
  const [q, setQ] = useState("");
  const [pasteText, setPasteText] = useState("");
  const [linkProduct, setLinkProduct] = useState("");
  const [pageText, setPageText] = useState("");
  const [pageUrl, setPageUrl] = useState("");

  // Cria um produto a partir do texto copiado da página do fornecedor. Só preenche o que foi encontrado.
  const importPageText = () => {
    const found = parseProductPageText(pageText);
    const missing = [found.fobUsdPerUnit === undefined ? "preço FOB" : null, found.moq === undefined ? "pedido mínimo" : null].filter(Boolean);
    const p: Product = {
      ...newProduct(crypto.randomUUID()),
      name: found.name ?? "Produto do Alibaba",
      alibabaUrl: pageUrl.trim(),
      fobUsdPerUnit: found.fobUsdPerUnit ?? 0,
      moq: found.moq ?? 1,
      notes: missing.length ? `Não encontrado no texto colado: ${missing.join(" e ")}. Preencha antes de decidir.` : "Conferir FOB, MOQ e frete com o fornecedor.",
    };
    setList((l) => [...l, p]);
    setSelId(p.id);
    setPageText("");
    setPageUrl("");
  };

  const importListings = () => {
    const parsed = parseListingLines(pasteText);
    if (parsed.length === 0) return;
    const created = parsed.map((p) => ({ ...newProduct(crypto.randomUUID()), ...p }));
    setList((l) => [...l, ...created]);
    setPasteText("");
    alert(`${created.length} produto(s) criados. Revise moq, frete e impostos antes de decidir.`);
  };

  const exportCsv = () => {
    const rows = analyses.map(({ p, a }) => [p.name, p.alibabaUrl, p.fobUsdPerUnit, p.moq, a.landedPerUnit.toFixed(2), a.medianPriceBrl?.toFixed(2) ?? "", a.netPerUnit?.toFixed(2) ?? "", a.marginPct?.toFixed(1) ?? "", a.roiPct?.toFixed(1) ?? "", a.lotInvestment.toFixed(2), a.lotProfit?.toFixed(2) ?? ""]);
    downloadFile("pesquisa-produtos.csv", toCsv(["Produto", "Link", "FOB USD", "Lote", "Custo/un", "Preço mediano", "Lucro/un", "Margem %", "ROI %", "Investimento lote", "Lucro lote"], rows));
  };

  useEffect(() => save(list), [list]);

  // Recebe um item enviado pelo Radar de produtos (uma vez, ao abrir a aba)
  useEffect(() => {
    let raw: string | null = null;
    try { raw = localStorage.getItem("import-calc-radar-pick"); localStorage.removeItem("import-calc-radar-pick"); } catch { return; }
    if (!raw) return;
    try {
      const pick = JSON.parse(raw) as { name: string; category: string; notes: string; certification: string };
      const p: Product = {
        ...newProduct(crypto.randomUUID()),
        name: pick.name,
        notes: `Vindo do Radar (${pick.category}). ${pick.notes} Certificação: ${pick.certification}. Preencha FOB, lote, frete e preços de venda antes de decidir.`,
      };
      setList((l) => [...l, p]);
      setSelId(p.id);
    } catch { /* dado inválido: ignora */ }
  }, []);

  const sel = list.find((p) => p.id === selId) ?? null;
  const update = (patch: Partial<Product>) => setList((l) => l.map((p) => (p.id === selId ? { ...p, ...patch } : p)));
  const analyses = useMemo(
    () => list.map((p) => ({ p, a: analyzeProduct(p, usdRate, channel, lossPct, iofPct, insurancePct) })),
    [list, usdRate, channel, lossPct, iofPct, insurancePct],
  );
  const ranking = [...analyses].filter(({ p }) => matchesQuery(q, [p.name, p.ncmLabel, p.notes])).sort((x, y) => (y.a.roiPct ?? -Infinity) - (x.a.roiPct ?? -Infinity));
  const maxRoi = Math.max(1, ...ranking.map(({ a }) => Math.max(0, a.roiPct ?? 0)));

  const add = () => { const p = newProduct(crypto.randomUUID()); setList((l) => [...l, p]); setSelId(p.id); };
  const loadExamples = () => { setList((l) => [...l, ...exampleProducts().map((p) => ({ ...p, id: crypto.randomUUID() }))]); };
  const remove = (id: string) => { if (!confirm("Excluir este produto da pesquisa?")) return; setList((l) => l.filter((p) => p.id !== id)); setSelId(null); };

  const num = (v: string) => (v === "" ? 0 : Number(v));

  return (
    <>
      <p className="muted">
        Cole os dados que você coletar: preço e pedido mínimo do Alibaba e preços de concorrentes no Brasil (Mercado Livre, Shopee, Amazon etc.).
        O sistema calcula o custo de importação e a estimativa de lucro. Não há coleta automática: o Alibaba exige login e preços mudam com frequência.
      </p>

      <div className="card" style={{ marginBottom: 16 }}>
        <h2>Criar produto a partir da página do Alibaba</h2>
        <p className="muted">Abra o produto no Alibaba, copie o texto da página (título, preço e pedido mínimo) e cole abaixo. O sistema preenche o que encontrar. Não acessamos o site automaticamente.</p>
        <label>Link do produto (opcional)<input value={pageUrl} onChange={(e) => setPageUrl(e.target.value)} placeholder="https://www.alibaba.com/..." /></label>
        <label>Texto copiado da página<textarea value={pageText} onChange={(e) => setPageText(e.target.value)} placeholder="Cole aqui o título, o preço e o pedido mínimo" /></label>
        <button className="primary" onClick={importPageText} disabled={!pageText.trim()}>Criar produto</button>
      </div>

      <div className="card" style={{ marginBottom: 16 }}>
        <h2>Premissas gerais</h2>
        <div className="row">
          <label>Câmbio (BRL por USD)<input type="number" step="any" value={usdRate} onChange={(e) => setUsdRate(num(e.target.value))} /></label>
          <label>Seguro (% do FOB)<input type="number" step="any" value={insurancePct} onChange={(e) => setInsurancePct(num(e.target.value))} /></label>
        </div>
        <div className="row">
          <label>IOF câmbio (%)<input type="number" step="any" value={iofPct} onChange={(e) => setIofPct(num(e.target.value))} /></label>
          <label>Perda/avaria (%)<input type="number" step="any" value={lossPct} onChange={(e) => setLossPct(num(e.target.value))} /></label>
        </div>
        <div className="row">
          <label>Canal de venda<input value={channel.name} onChange={(e) => setChannel({ ...channel, name: e.target.value })} /></label>
          <label>Comissão do canal (%)<input type="number" step="any" value={channel.feePct} onChange={(e) => setChannel({ ...channel, feePct: num(e.target.value) })} /></label>
        </div>
        <label>Mídia/anúncios sobre a venda (%)<input type="number" step="any" value={channel.adsPct} onChange={(e) => setChannel({ ...channel, adsPct: num(e.target.value) })} /></label>
        <p className="muted">Comissão e mídia são estimativas: confira a tabela atual do canal antes de decidir.</p>
      </div>

      <div className="card" style={{ marginBottom: 16 }}>
        <h2>Importar anúncios do Alibaba (colar)</h2>
        <p className="muted">Copie as linhas da página do Alibaba e cole aqui, uma por linha, nesta ordem: nome; preço FOB (USD); pedido mínimo; prazo em dias; fornecedor; link. Campos separados por ponto e vírgula ou tab.</p>
        <textarea value={pasteText} onChange={(e) => setPasteText(e.target.value)} placeholder={"Kit silicone 12 peças;US$ 2,78-3,38;100;15;Ningbo X;https://www.alibaba.com/product-detail/..."} />
        <p><button onClick={importListings} disabled={!pasteText.trim()}>Criar produtos a partir das linhas</button></p>
        <h3>Buscar no Alibaba (abre no seu navegador)</h3>
        <div className="row">
          <label>Produto<input value={linkProduct} onChange={(e) => setLinkProduct(e.target.value)} placeholder="ex.: kit silicone utensílios" /></label>
          <label>&nbsp;<a href={linkProduct.trim() ? alibabaSearchUrl(linkProduct) : undefined} target="_blank" rel="noreferrer" aria-disabled={!linkProduct.trim()}>Abrir busca no Alibaba.com</a></label>
        </div>
      </div>

      {!sel && (
        <div className="card">
          <h2>Produtos analisados ({list.length})</h2>
          <button onClick={add}>+ Novo produto</button>{" "}
          <button onClick={loadExamples}>Carregar 5 exemplos desta pesquisa</button>{" "}
          <button onClick={exportCsv} disabled={list.length === 0}>Exportar CSV</button>
          <input placeholder="Buscar por produto, NCM ou notas" value={q} onChange={(e) => setQ(e.target.value)} style={{ marginTop: 12 }} />
          <p className="muted">Os exemplos são anúncios e premissas, não preços confirmados. Edite antes de decidir.</p>
          {ranking.length > 0 && (
            <table className="responsive" style={{ marginTop: 12 }}>
              <thead><tr><td>Produto (ordenado por ROI)</td><td className="v">Custo/un.</td><td className="v">Preço mediano</td><td className="v">Lucro/un.</td><td className="v">ROI</td></tr></thead>
              <tbody>
                {ranking.map(({ p, a }) => (
                  <tr key={p.id}>
                    <td><button className="link" onClick={() => setSelId(p.id)}>{p.name || "(sem nome)"}</button></td>
                    <td className="v">{brl(a.landedPerUnit)}</td>
                    <td className="v">{brl(a.medianPriceBrl)}</td>
                    <td className="v">{brl(a.netPerUnit)}</td>
                    <td className="v">{pct(a.roiPct)}
                      <div className="bar"><div style={{ width: `${Math.max(0, a.roiPct ?? 0) / maxRoi * 100}%` }} /></div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}

      {sel && (() => {
        const a = analyzeProduct(sel, usdRate, channel, lossPct, iofPct, insurancePct);
        return (
          <div className="grid">
            <div className="card">
              <button className="link" onClick={() => setSelId(null)}>← voltar</button>
              <h2>{sel.name || "Novo produto"}</h2>
              <label>Nome<input value={sel.name} onChange={(e) => update({ name: e.target.value })} /></label>
              <label>Link do anúncio no Alibaba<input value={sel.alibabaUrl} onChange={(e) => update({ alibabaUrl: e.target.value })} /></label>
              <div className="row">
                <label>Preço FOB por unidade (USD)<input type="number" step="any" value={sel.fobUsdPerUnit} onChange={(e) => update({ fobUsdPerUnit: num(e.target.value) })} /></label>
                <label>Pedido mínimo / lote (un.)<input type="number" value={sel.moq} onChange={(e) => update({ moq: num(e.target.value) })} /></label>
              </div>
              <div className="row">
                <label>Frete do lote (USD)<input type="number" step="any" value={sel.freightUsdTotal} onChange={(e) => update({ freightUsdTotal: num(e.target.value) })} /></label>
                <label>Despesas aduaneiras do lote (BRL)<input type="number" step="any" value={sel.expensesBrl} onChange={(e) => update({ expensesBrl: num(e.target.value) })} /></label>
              </div>
              <label className="check"><input type="checkbox" checked={sel.seaFreight} onChange={(e) => update({ seaFreight: e.target.checked })} />Marítimo (aplica AFRMM)</label>
              <label>NCM (referência)<input value={sel.ncmLabel} onChange={(e) => update({ ncmLabel: e.target.value })} /></label>
              <div className="row">
                <label>II (%)<input type="number" step="any" value={sel.iiPct} onChange={(e) => update({ iiPct: num(e.target.value) })} /></label>
                <label>IPI (%)<input type="number" step="any" value={sel.ipiPct} onChange={(e) => update({ ipiPct: num(e.target.value) })} /></label>
              </div>
              <div className="row">
                <label>PIS (%)<input type="number" step="any" value={sel.pisPct} onChange={(e) => update({ pisPct: num(e.target.value) })} /></label>
                <label>COFINS (%)<input type="number" step="any" value={sel.cofinsPct} onChange={(e) => update({ cofinsPct: num(e.target.value) })} /></label>
              </div>
              <div className="row">
                <label>ICMS do estado (%)<input type="number" step="any" value={sel.icmsPct} onChange={(e) => update({ icmsPct: num(e.target.value) })} /></label>
                <label>Embalagem/etiqueta por unidade (BRL)<input type="number" step="any" value={sel.packagingBrlPerUnit} onChange={(e) => update({ packagingBrlPerUnit: num(e.target.value) })} /></label>
              </div>
              <label>Imposto sobre a venda (%)<input type="number" step="any" value={sel.taxOnSalePct} onChange={(e) => update({ taxOnSalePct: num(e.target.value) })} /></label>
              <label>Notas<textarea value={sel.notes} onChange={(e) => update({ notes: e.target.value })} /></label>
              <p><button className="danger" onClick={() => remove(sel.id)}>Excluir produto</button></p>
            </div>

            <div className="card">
              <h2>Preços no Brasil</h2>
              <label>Cole os preços dos concorrentes (um por linha, em R$)
                <textarea value={priceText} onChange={(e) => setPriceText(e.target.value)} placeholder={"R$ 89,90\nR$ 99,00\n119,90"} />
              </label>
              <button onClick={() => { update({ competitorPricesBrl: [...sel.competitorPricesBrl, ...parsePrices(priceText)] }); setPriceText(""); }}>Adicionar preços</button>
              <p className="muted">{sel.competitorPricesBrl.length} preço(s): {sel.competitorPricesBrl.map((v) => brl(v)).join(" · ") || "nenhum"}</p>
              {sel.competitorPricesBrl.length > 0 && <button className="link" onClick={() => update({ competitorPricesBrl: [] })}>limpar preços</button>}

              <h2 style={{ marginTop: 16 }}>Estimativa</h2>
              <table className="responsive">
                <tbody>
                  <tr><td>Custo de importação por unidade</td><td className="v">{brl(a.landedPerUnit)}</td></tr>
                  <tr><td>Preço mínimo encontrado</td><td className="v">{brl(a.minPriceBrl)}</td></tr>
                  <tr><td>Preço mediano</td><td className="v">{brl(a.medianPriceBrl)}</td></tr>
                  <tr><td>Preço máximo encontrado</td><td className="v">{brl(a.maxPriceBrl)}</td></tr>
                  <tr><td>Taxas do canal e imposto por unidade</td><td className="v">{brl(a.feesPerUnit)}</td></tr>
                  <tr className="total"><td>Lucro estimado por unidade</td><td className="v">{brl(a.netPerUnit)}</td></tr>
                  <tr><td>Margem sobre o preço</td><td className="v">{pct(a.marginPct)}</td></tr>
                  <tr><td>ROI sobre o custo</td><td className="v">{pct(a.roiPct)}</td></tr>
                  <tr><td>Investimento no lote</td><td className="v">{brl(a.lotInvestment)}</td></tr>
                  <tr><td>Lucro se vender o lote inteiro</td><td className="v">{brl(a.lotProfit)}</td></tr>
                </tbody>
              </table>
              <p className="muted">Estimativa: supõe que o lote inteiro é vendido ao preço mediano. Não considera giro, devoluções, estoque parado ou variação de câmbio.</p>
            </div>
          </div>
        );
      })()}
    </>
  );
}
