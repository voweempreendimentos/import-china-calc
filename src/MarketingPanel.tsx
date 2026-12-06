import { useEffect, useMemo, useRef, useState } from "react";
import { adCopy, audienceLabels, creativeSizes, keywordIdeas, type Audience, type CreativeFormat } from "./marketing";

const money = (v: number) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

function wrapText(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, maxW: number, lineH: number, maxY: number): number {
  const words = text.split(/\s+/);
  let line = "";
  let cy = y;
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width > maxW && line) {
      if (cy > maxY) return cy;
      ctx.fillText(line, x, cy);
      cy += lineH;
      line = w;
    } else {
      line = test;
    }
  }
  if (line && cy <= maxY) { ctx.fillText(line, x, cy); cy += lineH; }
  return cy;
}

function drawCreative(c: HTMLCanvasElement, o: { produto: string; preco: number | null; marca: string; beneficios: string[]; cta: string; fmt: CreativeFormat }) {
  const { w, h } = creativeSizes[o.fmt];
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d");
  if (!ctx) return;
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, "#0f2540");
  g.addColorStop(1, "#1e4a7a");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);

  const pad = Math.round(w * 0.08);
  const font = (weight: number, size: number) => `${weight} ${Math.round(size)}px system-ui, -apple-system, "Segoe UI", Roboto, sans-serif`;
  const ctaH = Math.round(w * 0.11);
  const maxY = h - pad - ctaH - 30;

  ctx.fillStyle = "#9fc2ea";
  ctx.font = font(600, w * 0.035);
  ctx.fillText((o.marca.trim() || "SUA MARCA").toUpperCase(), pad, pad + w * 0.03);

  ctx.fillStyle = "#ffffff";
  ctx.font = font(800, w * 0.085);
  let y = wrapText(ctx, o.produto.trim() || "Seu produto", pad, pad + w * 0.18, w - pad * 2, w * 0.1, maxY * 0.6);
  y += w * 0.02;

  if (o.preco && o.preco > 0) {
    ctx.fillStyle = "#ffd166";
    ctx.font = font(800, w * 0.075);
    ctx.fillText(money(o.preco), pad, y + w * 0.02);
    y += w * 0.1;
  }

  ctx.fillStyle = "#e6eefa";
  ctx.font = font(500, w * 0.04);
  for (const b of o.beneficios.map((x) => x.trim()).filter(Boolean).slice(0, 4)) {
    y = wrapText(ctx, `✔ ${b}`, pad, y + w * 0.01, w - pad * 2, w * 0.056, maxY) + w * 0.012;
  }

  const btnY = h - pad - ctaH;
  ctx.fillStyle = "#25d366";
  ctx.fillRect(pad, btnY, w - pad * 2, ctaH);
  ctx.fillStyle = "#0a1628";
  ctx.font = font(800, w * 0.045);
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(o.cta.trim() || "Chame no WhatsApp", w / 2, btnY + ctaH / 2);
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
}

export default function MarketingPanel() {
  const [produto, setProduto] = useState("");
  const [preco, setPreco] = useState("");
  const [marca, setMarca] = useState("");
  const [beneficios, setBeneficios] = useState("");
  const [publico, setPublico] = useState<Audience>("consumidor");
  const [cta, setCta] = useState("Chame no WhatsApp");
  const [fmt, setFmt] = useState<CreativeFormat>("feed");
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const benefitList = useMemo(() => beneficios.split("\n"), [beneficios]);
  const precoNum = preco.trim() === "" ? null : Number(preco.replace(",", "."));
  const copy = useMemo(
    () => adCopy({ produto, preco: precoNum, marca, beneficios: benefitList, publico, cta }),
    [produto, precoNum, marca, benefitList, publico, cta],
  );

  useEffect(() => {
    if (canvasRef.current) drawCreative(canvasRef.current, { produto, preco: precoNum, marca, beneficios: benefitList, cta, fmt });
  }, [produto, precoNum, marca, benefitList, cta, fmt]);

  const download = () => {
    const c = canvasRef.current;
    if (!c) return;
    c.toBlob((blob) => {
      if (!blob) return;
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `criativo-${(produto || "produto").toLowerCase().replace(/[^a-z0-9]+/g, "-")}-${fmt}.png`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    }, "image/png");
  };
  const copyText = (t: string) => { navigator.clipboard?.writeText(t).then(() => alert("Texto copiado.")).catch(() => alert("Não foi possível copiar. Selecione o texto manualmente.")); };

  return (
    <div className="grid">
      <div className="card">
        <h2>Criativo do anúncio</h2>
        <label>Produto<input value={produto} onChange={(e) => setProduto(e.target.value)} placeholder="ex.: suporte para celular" /></label>
        <div className="row">
          <label>Preço de venda (R$)<input value={preco} onChange={(e) => setPreco(e.target.value)} placeholder="ex.: 79,90" /></label>
          <label>Marca (opcional)<input value={marca} onChange={(e) => setMarca(e.target.value)} placeholder="ex.: Lumi" /></label>
        </div>
        <label>Benefícios (um por linha)<textarea value={beneficios} onChange={(e) => setBeneficios(e.target.value)} placeholder={"Ajuste 360°\nAlumínio resistente"} /></label>
        <div className="row">
          <label>Público
            <select value={publico} onChange={(e) => setPublico(e.target.value as Audience)}>
              {(Object.keys(audienceLabels) as Audience[]).map((a) => <option key={a} value={a}>{audienceLabels[a]}</option>)}
            </select>
          </label>
          <label>Formato
            <select value={fmt} onChange={(e) => setFmt(e.target.value as CreativeFormat)}>
              {(Object.keys(creativeSizes) as CreativeFormat[]).map((f) => <option key={f} value={f}>{creativeSizes[f].label}</option>)}
            </select>
          </label>
        </div>
        <label>Chamada para ação<input value={cta} onChange={(e) => setCta(e.target.value)} /></label>
        <div className="actions">
          <button className="primary" onClick={download} disabled={!produto.trim()}>Baixar criativo (PNG)</button>
        </div>
        {!produto.trim() && <p className="muted">Digite o produto para liberar o download.</p>}
      </div>

      <div className="card">
        <h2>Pré-visualização</h2>
        <canvas ref={canvasRef} style={{ width: "100%", maxWidth: 360, height: "auto", borderRadius: 10, border: "1px solid var(--border)" }} />
      </div>

      <div className="card">
        <h2>Textos para o anúncio</h2>
        <h3>Títulos</h3>
        <ul className="list">
          {copy.headlines.map((t) => (
            <li key={t} style={{ display: "flex", justifyContent: "space-between", gap: 8, alignItems: "center" }}>
              <span>{t}</span><button onClick={() => copyText(t)}>copiar</button>
            </li>
          ))}
        </ul>
        <h3>Textos</h3>
        {copy.texts.map((t, i) => (
          <div key={i} style={{ marginBottom: 12 }}>
            <pre style={{ whiteSpace: "pre-wrap", margin: 0, font: "inherit", background: "var(--surface-2)", padding: 10, borderRadius: 8, border: "1px solid var(--border)" }}>{t}</pre>
            <button onClick={() => copyText(t)} style={{ marginTop: 6 }}>copiar texto</button>
          </div>
        ))}
      </div>

      <div className="card">
        <h2>Palavras-chave e onde anunciar</h2>
        <ul className="list">
          {keywordIdeas(produto, publico).map((k) => <li key={k}>{k}</li>)}
        </ul>
        {publico === "empresas" ? (
          <p className="muted">Para empresas: busca no Google (palavras como "importar da China"), LinkedIn, grupos de importação e a aba Prospecção para contatos. Confirme o CNPJ antes de contatar.</p>
        ) : (
          <p className="muted">Para o consumidor: Instagram e Facebook (Meta Ads), TikTok e anúncios no próprio marketplace. Comece com um orçamento pequeno e troque o criativo se a taxa de cliques ficar baixa.</p>
        )}
      </div>
    </div>
  );
}
