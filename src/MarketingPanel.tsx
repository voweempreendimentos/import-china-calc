import { useEffect, useMemo, useRef, useState } from "react";
import { adCopy, audienceLabels, creativeSizes, keywordIdeas, parseHighlight, type Audience, type CreativeFormat, type Token } from "./marketing";

// "2.499,90" → 2499.9; "79,90" → 79.9; "79.90" → 79.9
const parseBrl = (t: string): number | null => {
  if (!t.trim()) return null;
  const hasComma = t.includes(",");
  const n = Number((hasComma ? t.replace(/\./g, "").replace(",", ".") : t).trim());
  return Number.isFinite(n) ? n : null;
};
const money = (v: number) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const YELLOW = "#f7b500";
const DARK = "#111111";
const font = (weight: number, size: number) => `${weight} ${Math.round(size)}px system-ui, -apple-system, "Segoe UI", Roboto, sans-serif`;

type Model = "destaque" | "caixas" | "faixa" | "azul" | "assessoria";
interface Opts {
  produto: string; titulo: string; selo: string; preco: number | null; marca: string;
  beneficios: string[]; cta: string; fmt: CreativeFormat; modelo: Model; foto: HTMLImageElement | null;
}

// Desenha palavras em sequência, quebrando linha. Palavras marcadas ficam amarelas.
function drawRich(ctx: CanvasRenderingContext2D, tokens: Token[], x: number, y: number, maxW: number, lineH: number, maxY: number, hiColor = YELLOW): number {
  let cx = x;
  let cy = y;
  const space = ctx.measureText(" ").width;
  for (const t of tokens) {
    const ww = ctx.measureText(t.w).width;
    if (cx > x && cx + ww > x + maxW) { cx = x; cy += lineH; }
    if (cy > maxY) break;
    ctx.fillStyle = t.hi ? hiColor : "#ffffff";
    ctx.fillText(t.w, cx, cy);
    cx += ww + space;
  }
  return cy + lineH;
}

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

function drawFoto(ctx: CanvasRenderingContext2D, img: HTMLImageElement, w: number, h: number) {
  const s = Math.max(w / img.width, h / img.height);
  const dw = img.width * s;
  const dh = img.height * s;
  // Realce leve: mais contraste e cor, para a foto ficar nítida em anúncio
  ctx.filter = "contrast(1.12) saturate(1.18) brightness(0.98)";
  ctx.drawImage(img, (w - dw) / 2, (h - dh) / 2, dw, dh);
  ctx.filter = "none";
  const g = ctx.createLinearGradient(0, h * 0.3, 0, h);
  g.addColorStop(0, "rgba(17,17,17,0)");
  g.addColorStop(0.55, "rgba(17,17,17,0.85)");
  g.addColorStop(1, "rgba(17,17,17,0.97)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
}

// Modelo "destaque": fundo escuro, selo amarelo, título em caixa-alta com palavras amarelas, barra lateral, chamada no rodapé.
function drawDestaque(c: HTMLCanvasElement, o: Opts) {
  const { w, h } = creativeSizes[o.fmt];
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d");
  if (!ctx) return;
  const pad = Math.round(w * 0.075);

  if (o.foto) drawFoto(ctx, o.foto, w, h);
  else { ctx.fillStyle = DARK; ctx.fillRect(0, 0, w, h); }

  // Marca no topo: quadrado amarelo com iniciais + nome
  const mark = Math.round(w * 0.09);
  ctx.fillStyle = YELLOW;
  ctx.fillRect(pad, pad, mark, mark);
  ctx.fillStyle = DARK;
  ctx.font = font(900, mark * 0.4);
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText((o.marca.trim() || "MK").slice(0, 2).toUpperCase(), pad + mark / 2, pad + mark / 2);
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
  ctx.fillStyle = "#ffffff";
  ctx.font = font(800, w * 0.04);
  ctx.fillText((o.marca.trim() || "SUA MARCA").toUpperCase(), pad + mark + 20, pad + mark * 0.62);

  // Bloco de texto na parte de baixo
  const x = pad + 30;
  const maxW = w - x - pad;
  const footerY = h - pad;
  const maxY = footerY - w * 0.1;
  let y = h * (o.fmt === "stories" ? 0.43 : 0.3);
  const top = y;

  if (o.selo.trim()) {
    ctx.font = font(800, w * 0.03);
    const tw = ctx.measureText(o.selo.trim().toUpperCase()).width;
    ctx.fillStyle = YELLOW;
    ctx.fillRect(x, y, tw + 34, w * 0.058);
    ctx.fillStyle = DARK;
    ctx.fillText(o.selo.trim().toUpperCase(), x + 17, y + w * 0.04);
    y += w * 0.1;
  }

  const titulo = (o.titulo.trim() || o.produto.trim() || "Seu produto").toUpperCase();
  ctx.font = font(900, w * 0.072);
  // Sombra no título: continua legível sobre foto clara
  ctx.shadowColor = "rgba(0,0,0,0.55)";
  ctx.shadowBlur = w * 0.014;
  ctx.shadowOffsetY = w * 0.004;
  y = drawRich(ctx, parseHighlight(titulo), x, y + w * 0.07, maxW, w * 0.082, maxY) + w * 0.01;
  ctx.shadowColor = "transparent";
  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;

  if (o.preco && o.preco > 0) {
    ctx.fillStyle = YELLOW;
    ctx.font = font(900, w * 0.07);
    ctx.fillText(money(o.preco), x, y + w * 0.01);
    y += w * 0.085;
  }

  ctx.fillStyle = "#e9e9e9";
  ctx.font = font(500, w * 0.037);
  const bl = o.beneficios.map((t) => t.trim()).filter(Boolean).slice(0, 3);
  if (bl.length) y = wrapText(ctx, bl.join("   •   "), x, y + w * 0.01, maxW, w * 0.048, footerY - w * 0.005) + w * 0.005;

  // Barra lateral amarela acompanha o bloco de texto
  ctx.fillStyle = YELLOW;
  ctx.fillRect(pad, top, 10, Math.max(40, y - top));

  // Chamada no rodapé
  ctx.fillStyle = "#ffffff";
  ctx.font = font(700, w * 0.034);
  ctx.fillText(`${o.cta.trim() || "Chame no WhatsApp"} →`, x, footerY);
}

// Modelo "azul": degradê azul-marinho, botão verde de chamada.
function drawAzul(c: HTMLCanvasElement, o: Opts) {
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

// Quebra o texto em linhas que cabem em maxW (usa a fonte já definida no contexto).
function wrapLines(ctx: CanvasRenderingContext2D, text: string, maxW: number): string[] {
  const out: string[] = [];
  let line = "";
  for (const w of text.replace(/\*/g, "").split(/\s+/).filter(Boolean)) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width > maxW && line) { out.push(line); line = w; } else { line = test; }
  }
  if (line) out.push(line);
  return out;
}

// Caixas de texto sobre a foto: cada linha com fundo próprio, como nos anúncios de caixa.
function stackBoxes(ctx: CanvasRenderingContext2D, lines: string[], cx: number, y: number, lineH: number, bg: string, fg: string): number {
  const padX = lineH * 0.4;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  for (const ln of lines) {
    const tw = ctx.measureText(ln).width;
    ctx.fillStyle = bg;
    ctx.fillRect(cx - tw / 2 - padX, y, tw + padX * 2, lineH);
    ctx.fillStyle = fg;
    ctx.fillText(ln, cx, y + lineH / 2);
    y += lineH;
  }
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
  return y;
}

function paintBase(ctx: CanvasRenderingContext2D, o: Opts, w: number, h: number) {
  if (o.foto) drawFoto(ctx, o.foto, w, h);
  else { ctx.fillStyle = DARK; ctx.fillRect(0, 0, w, h); }
}

// Modelo "caixas": frase em caixas sobre a foto, sugestão em caixa branca e chamada em pílula azul.
function drawCaixas(c: HTMLCanvasElement, o: Opts) {
  const { w, h } = creativeSizes[o.fmt];
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d");
  if (!ctx) return;
  paintBase(ctx, o, w, h);
  const cx = w / 2;
  const maxW = w * 0.8;

  ctx.fillStyle = "#ffffff";
  ctx.font = font(700, w * 0.034);
  ctx.textAlign = "center";
  ctx.fillText((o.marca.trim() || "SUA MARCA").toUpperCase(), cx, h * 0.1);
  ctx.textAlign = "left";

  const lineH1 = w * 0.082;
  ctx.font = font(600, w * 0.052);
  const l1 = wrapLines(ctx, o.titulo.trim() || o.produto.trim() || "Seu produto", maxW);
  let y = stackBoxes(ctx, l1, cx, h * 0.3, lineH1, "#000000", "#ffffff");

  const sub = o.beneficios.map((b) => b.trim()).filter(Boolean).join(" · ") || "Veja custo, lote e margem antes de investir";
  const lineH2 = w * 0.072;
  ctx.font = font(500, w * 0.046);
  const l2 = wrapLines(ctx, sub, maxW);
  y = stackBoxes(ctx, l2, cx, y + w * 0.04, lineH2, "#ffffff", "#000000");

  // Pílula de chamada
  const label = (o.selo.trim() ? `${o.selo.trim()} · ` : "") + (o.cta.trim() || "Saiba mais");
  ctx.font = font(700, w * 0.042);
  const tw = ctx.measureText(label + " →").width;
  const ph = w * 0.1;
  const px = cx - tw / 2 - w * 0.05;
  ctx.fillStyle = "#3d5bdc";
  ctx.fillRect(px, y + w * 0.05, tw + w * 0.1, ph);
  ctx.fillStyle = "#ffffff";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(label + " →", cx, y + w * 0.05 + ph / 2);
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
}

// Modelo "faixa": manchete em faixa de cor cheia sobre a foto e chamada no rodapé.
function drawFaixa(c: HTMLCanvasElement, o: Opts) {
  const { w, h } = creativeSizes[o.fmt];
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d");
  if (!ctx) return;
  paintBase(ctx, o, w, h);
  const pad = Math.round(w * 0.07);

  ctx.font = font(900, w * 0.062);
  const lines = wrapLines(ctx, (o.titulo.trim() || o.produto.trim() || "Seu produto").toUpperCase(), w - pad * 2).slice(0, 4);
  const lineH = w * 0.075;
  const bandPadY = w * 0.035;
  const bandH = lines.length * lineH + bandPadY * 2;
  const bandY = h * (o.fmt === "stories" ? 0.4 : 0.36);
  ctx.fillStyle = "#e11d2e";
  ctx.fillRect(0, bandY, w, bandH);
  ctx.fillStyle = "#ffffff";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  lines.forEach((ln, i) => ctx.fillText(ln, w / 2, bandY + bandPadY + lineH * i + lineH / 2));
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";

  const bl = o.beneficios.map((t) => t.trim()).filter(Boolean).slice(0, 2);
  if (bl.length) {
    ctx.font = font(600, w * 0.04);
    ctx.fillStyle = "#ffffff";
    ctx.textAlign = "center";
    let by = bandY + bandH + w * 0.07;
    for (const b of bl) {
      for (const ln of wrapLines(ctx, b, w - pad * 2)) { ctx.fillText(ln, w / 2, by); by += w * 0.055; }
      by += w * 0.01;
    }
    ctx.textAlign = "left";
  }

  const ctaH = Math.round(w * 0.1);
  const label = (o.cta.trim() || "Inscreva-se agora") + " →";
  ctx.font = font(800, w * 0.04);
  const tw = ctx.measureText(label).width;
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 4;
  const bx = w / 2 - tw / 2 - w * 0.05;
  const by = h - pad - ctaH;
  ctx.strokeRect(bx, by, tw + w * 0.1, ctaH);
  ctx.fillStyle = "#ffffff";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(label, w / 2, by + ctaH / 2);
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
}

// Modelo "assessoria": para anúncio de serviço. Título com destaque azul, caixa de promessa,
// serviços numerados e botão de WhatsApp.
function drawAssessoria(c: HTMLCanvasElement, o: Opts) {
  const { w, h } = creativeSizes[o.fmt];
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d");
  if (!ctx) return;
  paintBase(ctx, o, w, h);
  const pad = Math.round(w * 0.07);
  const x = pad;
  const maxW = w - pad * 2;

  ctx.fillStyle = "#ffffff";
  ctx.font = font(800, w * 0.04);
  ctx.fillText((o.marca.trim() || "SUA MARCA").toUpperCase(), x, pad + w * 0.04);

  let y = h * (o.fmt === "stories" ? 0.2 : 0.17);
  ctx.font = font(900, w * 0.068);
  const titulo = (o.titulo.trim() || o.produto.trim() || "Quer importar?").toUpperCase();
  y = drawRich(ctx, parseHighlight(titulo), x, y, maxW, w * 0.078, h * 0.5, "#3b82f6") + w * 0.01;

  // Caixa de promessa
  const promise = (o.selo.trim() || "Assessoria completa em importação").toUpperCase();
  ctx.font = font(900, w * 0.036);
  const lines = wrapLines(ctx, promise, maxW * 0.9);
  const lh = w * 0.052;
  const boxH = lines.length * lh + w * 0.04;
  ctx.fillStyle = "#0b2a6b";
  ctx.fillRect(x, y, maxW, boxH);
  ctx.strokeStyle = "#3b82f6";
  ctx.lineWidth = 4;
  ctx.strokeRect(x, y, maxW, boxH);
  ctx.fillStyle = "#ffffff";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  lines.forEach((ln, i) => ctx.fillText(ln, w / 2, y + w * 0.02 + lh * i + lh / 2));
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
  y += boxH + w * 0.035;

  // Serviços numerados em uma linha: número em cima, descrição embaixo
  const servicos = o.beneficios.map((t) => t.trim()).filter(Boolean).slice(0, 4);
  const gap = w * 0.02;
  const cellW = (maxW - gap * (Math.max(servicos.length, 1) - 1)) / Math.max(servicos.length, 1);
  servicos.forEach((sv, i) => {
    const cx = x + i * (cellW + gap);
    const mid = cx + cellW / 2;
    ctx.fillStyle = "#3b82f6";
    ctx.beginPath();
    ctx.arc(mid, y + w * 0.028, w * 0.028, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.font = font(800, w * 0.03);
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(String(i + 1), mid, y + w * 0.028);
    ctx.font = font(700, w * 0.032);
    ctx.textBaseline = "alphabetic";
    wrapLines(ctx, sv, cellW).slice(0, 3).forEach((ln, j) => ctx.fillText(ln, mid, y + w * 0.09 + j * w * 0.038));
    ctx.textAlign = "left";
  });
  y += w * 0.2;

  // Botão de WhatsApp
  const btnH = Math.round(w * 0.11);
  const btnY = h - pad - btnH;
  const label = `${o.cta.trim() || "Fale no WhatsApp"} →`;
  ctx.fillStyle = "#25d366";
  ctx.fillRect(x, btnY, maxW, btnH);
  ctx.fillStyle = "#0a1628";
  ctx.font = font(900, w * 0.045);
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(label, w / 2, btnY + btnH / 2);
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
}

function drawCreative(c: HTMLCanvasElement, o: Opts) {
  if (o.modelo === "assessoria") { drawAssessoria(c, o); return; }
  if (o.modelo === "azul") drawAzul(c, o);
  else if (o.modelo === "caixas") drawCaixas(c, o);
  else if (o.modelo === "faixa") drawFaixa(c, o);
  else drawDestaque(c, o);
}

export default function MarketingPanel() {
  const [produto, setProduto] = useState("");
  const [titulo, setTitulo] = useState("");
  const [selo, setSelo] = useState("IMPORTAÇÃO");
  const [preco, setPreco] = useState("");
  const [marca, setMarca] = useState("");
  const [beneficios, setBeneficios] = useState("");
  const [publico, setPublico] = useState<Audience>("consumidor");
  const [cta, setCta] = useState("Arraste e entenda");
  const [fmt, setFmt] = useState<CreativeFormat>("feed");
  const [modelo, setModelo] = useState<Model>("destaque");
  const [foto, setFoto] = useState<HTMLImageElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const benefitList = useMemo(() => beneficios.split("\n"), [beneficios]);
  const precoNum = parseBrl(preco);
  const copy = useMemo(
    () => adCopy({ produto, preco: precoNum, marca, beneficios: benefitList, publico, cta: "Chame no WhatsApp" }),
    [produto, precoNum, marca, benefitList, publico],
  );

  useEffect(() => {
    if (canvasRef.current) drawCreative(canvasRef.current, { produto, titulo, selo, preco: precoNum, marca, beneficios: benefitList, cta, fmt, modelo, foto });
  }, [produto, titulo, selo, precoNum, marca, benefitList, cta, fmt, modelo, foto]);

  const onPhoto = (f: File | undefined) => {
    if (!f) { setFoto(null); return; }
    const url = URL.createObjectURL(f);
    const im = new Image();
    im.onload = () => { setFoto(im); URL.revokeObjectURL(url); };
    im.src = url;
  };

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
  // Exemplos prontos: preenchem o formulário com modelo e formato já escolhidos. Troque pelos seus dados.
  const examples: { label: string; v: { produto: string; titulo: string; selo: string; preco: string; beneficios: string; cta: string; fmt: CreativeFormat; modelo: Model } }[] = [
    { label: "Faixa (stories)", v: { produto: "Scooter elétrica", titulo: "Comece importar direto da fábrica livre de intermediários", selo: "", preco: "", beneficios: "Autonomia de 40 km\nMotor 500 W", cta: "Inscreva-se agora", fmt: "stories", modelo: "faixa" } },
    { label: "Caixas de texto (feed)", v: { produto: "Scooter elétrica", titulo: "Para quem tem R$ 100 mil e medo de investir no produto errado", selo: "PLANEJE 2027", preco: "", beneficios: "Custo, lote e margem estimados antes de comprometer o capital", cta: "Saiba mais", fmt: "feed", modelo: "caixas" } },
    { label: "Assessoria (feed)", v: { produto: "Importação de máquinas", titulo: "Quer importar *máquinas* e equipamentos da China?", selo: "Economize importando com a sua assessoria", preco: "", beneficios: "Fornecedores verificados\nNegociação de preços\nFrete e logística\nAssessoria documental", cta: "Fale no WhatsApp", fmt: "feed", modelo: "assessoria" } },
    { label: "Destaque amarelo (feed)", v: { produto: "Scooter elétrica", titulo: "Margem de *61%* e você nunca pensou em importar", selo: "IMPORTAÇÃO", preco: "2.499,90", beneficios: "Autonomia de 40 km\nMotor 500 W\nGarantia de 6 meses", cta: "Arraste e entenda", fmt: "feed", modelo: "destaque" } },
  ];
  const applyExample = (v: (typeof examples)[number]["v"]) => {
    setProduto(v.produto); setTitulo(v.titulo); setSelo(v.selo); setPreco(v.preco);
    setBeneficios(v.beneficios.replace(/\\n/g, "\n")); setCta(v.cta); setFmt(v.fmt); setModelo(v.modelo);
  };

  const copyText = (t: string) => { navigator.clipboard?.writeText(t).then(() => alert("Texto copiado.")).catch(() => alert("Não foi possível copiar. Selecione o texto manualmente.")); };

  return (
    <div className="grid">
      <div className="card">
        <h2>Criativo do anúncio</h2>
        <p className="muted" style={{ marginTop: 0 }}>Comece por um exemplo e troque os dados:</p>
        <div className="actions" style={{ marginTop: 0, marginBottom: 14 }}>
          {examples.map((ex) => <button key={ex.label} onClick={() => applyExample(ex.v)}>{ex.label}</button>)}
        </div>
        <div className="row">
          <label>Produto<input value={produto} onChange={(e) => setProduto(e.target.value)} placeholder="ex.: suporte para celular" /></label>
          <label>Marca (sua marca)<input value={marca} onChange={(e) => setMarca(e.target.value)} placeholder="ex.: Minha Marca" /></label>
        </div>
        <label>Título do criativo (use *palavra* para destacar em amarelo)
          <input value={titulo} onChange={(e) => setTitulo(e.target.value)} placeholder="ex.: Margem de *61%* e você nunca pensou" />
        </label>
        <div className="row">
          <label>Selo (pequeno, acima do título)<input value={selo} onChange={(e) => setSelo(e.target.value)} placeholder="ex.: IMPORTAÇÃO" /></label>
          <label>Preço de venda (R$, opcional)<input value={preco} onChange={(e) => setPreco(e.target.value)} placeholder="ex.: 79,90" /></label>
        </div>
        <label>Benefícios (um por linha, até 3 no modelo destaque)<textarea value={beneficios} onChange={(e) => setBeneficios(e.target.value)} placeholder={"Ajuste 360°\nAlumínio resistente"} /></label>
        <div className="row">
          <label>Modelo
            <select value={modelo} onChange={(e) => setModelo(e.target.value as Model)}>
              <option value="destaque">Destaque amarelo (fundo escuro)</option>
              <option value="caixas">Caixas de texto sobre foto</option>
              <option value="faixa">Faixa de manchete sobre foto</option>
              <option value="azul">Azul-marinho com botão verde</option>
              <option value="assessoria">Assessoria (serviços e WhatsApp)</option>
            </select>
          </label>
          <label>Formato
            <select value={fmt} onChange={(e) => setFmt(e.target.value as CreativeFormat)}>
              {(Object.keys(creativeSizes) as CreativeFormat[]).map((f) => <option key={f} value={f}>{creativeSizes[f].label}</option>)}
            </select>
          </label>
        </div>
        <label>Foto do produto (opcional, fica ao fundo)
          <input type="file" accept="image/*" onChange={(e) => onPhoto(e.target.files?.[0])} />
        </label>
        <div className="row">
          <label>Público
            <select value={publico} onChange={(e) => setPublico(e.target.value as Audience)}>
              {(Object.keys(audienceLabels) as Audience[]).map((a) => <option key={a} value={a}>{audienceLabels[a]}</option>)}
            </select>
          </label>
          <label>Chamada no rodapé<input value={cta} onChange={(e) => setCta(e.target.value)} /></label>
        </div>
        <div className="actions">
          <button className="primary" onClick={download} disabled={!produto.trim() && !titulo.trim()}>Baixar criativo (PNG)</button>
        </div>
        {!produto.trim() && !titulo.trim() && <p className="muted">Digite o produto ou o título para liberar o download.</p>}
      </div>

      <div className="card">
        <h2>Pré-visualização</h2>
        <canvas ref={canvasRef} style={{ width: "100%", maxWidth: 360, height: "auto", borderRadius: 10, border: "1px solid var(--border)" }} />
        <p className="muted" style={{ marginTop: 10 }}>Modelo inspirado na linguagem visual de criativos de importação: fundo escuro, amarelo de destaque, título em caixa-alta e chamada no rodapé. Use a sua marca, o seu produto e as suas fotos.</p>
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
        <label>Público
          <select value={publico} onChange={(e) => setPublico(e.target.value as Audience)} style={{ width: "auto" }}>
            {(Object.keys(audienceLabels) as Audience[]).map((a) => <option key={a} value={a}>{audienceLabels[a]}</option>)}
          </select>
        </label>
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
