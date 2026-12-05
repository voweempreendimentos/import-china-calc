import { useEffect, useMemo, useState } from "react";
import { downloadFile, matchesQuery, toCsv } from "./utils";
import { analyzeFunnel, emptyCounts, salesStages, unitsToRecover, type FunnelPeriod, type StageKey } from "./salesFunnel";

const KEY = "import-calc-funnel";
const brl = (v: number | null) => (v === null ? "—" : v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" }));
const pct = (v: number | null) => (v === null ? "—" : `${v.toLocaleString("pt-BR", { maximumFractionDigits: 1 })}%`);

function load(): FunnelPeriod[] {
  try { const r = localStorage.getItem(KEY); return r ? (JSON.parse(r) as FunnelPeriod[]) : []; } catch { return []; }
}
function save(list: FunnelPeriod[]) {
  try { localStorage.setItem(KEY, JSON.stringify(list)); } catch { /* indisponível */ }
}
const newPeriod = (): FunnelPeriod => ({
  id: crypto.randomUUID(), label: "", counts: emptyCounts(), avgTicketBrl: 0, profitPerUnitBrl: 0, unitsPerOrder: 1, investmentBrl: 0,
});

export default function SalesFunnelPanel() {
  const [periods, setPeriods] = useState<FunnelPeriod[]>(load);
  const [selId, setSelId] = useState<string | null>(null);
  const [q, setQ] = useState("");
  useEffect(() => save(periods), [periods]);

  const exportCsv = () => {
    const rows = periods.map((p) => {
      const r = analyzeFunnel(p);
      return [p.label, p.productRef ?? "", p.counts.visitas, p.counts.interesse, p.counts.carrinho, p.counts.pedido, p.counts.pago, p.counts.entregue, r.overallPct?.toFixed(2) ?? "", r.revenueBrl.toFixed(2), r.profitBrl.toFixed(2), p.investmentBrl, r.netProfitBrl.toFixed(2)];
    });
    downloadFile("funil.csv", toCsv(["Período", "Produto", "Visitas", "Interesse", "Carrinho", "Pedido", "Pago", "Entregue", "Conversão total %", "Receita", "Lucro bruto", "Investimento", "Lucro líquido"], rows));
  };

  const sel = periods.find((p) => p.id === selId) ?? null;
  const update = (patch: Partial<FunnelPeriod>) => setPeriods((ps) => ps.map((p) => (p.id === selId ? { ...p, ...patch } : p)));
  const setCount = (k: StageKey, v: number) => sel && update({ counts: { ...sel.counts, [k]: v } });
  const num = (v: string) => (v === "" ? 0 : Number(v));

  const totals = useMemo(() => periods.map((p) => ({ p, r: analyzeFunnel(p) })), [periods]);

  return (
    <>
      <p className="muted">
        Acompanhe o funil de vendas dos produtos: do anúncio até a entrega. Informe a quantidade em cada etapa por período.
        O sistema mostra onde você perde clientes e quanto lucro esperado o volume gera. Os números são os que você registra manualmente.
      </p>

      {!sel && (
        <div className="card">
          <h2>Períodos ({periods.length})</h2>
          <button onClick={() => { const p = newPeriod(); setPeriods((ps) => [...ps, p]); setSelId(p.id); }}>+ Novo período</button>{" "}
          <button onClick={exportCsv} disabled={periods.length === 0}>Exportar CSV</button>
          <input placeholder="Buscar por período ou produto" value={q} onChange={(e) => setQ(e.target.value)} style={{ marginTop: 12 }} />
          {totals.length > 0 && (
            <table className="responsive" style={{ marginTop: 12 }}>
              <thead><tr><td>Período</td><td className="v">Visitas</td><td className="v">Entregues</td><td className="v">Conv. total</td><td className="v">Lucro líquido</td></tr></thead>
              <tbody>
                {totals.filter(({ p }) => matchesQuery(q, [p.label, p.productRef])).map(({ p, r }) => (
                  <tr key={p.id}>
                    <td><button className="link" onClick={() => setSelId(p.id)}>{p.label || "(sem nome)"}</button></td>
                    <td className="v">{p.counts.visitas}</td>
                    <td className="v">{p.counts.entregue}</td>
                    <td className="v">{pct(r.overallPct)}</td>
                    <td className="v">{brl(r.netProfitBrl)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}

      {sel && (() => {
        const r = analyzeFunnel(sel);
        const maxCount = Math.max(1, ...salesStages.map((s) => sel.counts[s.key]));
        const recover = unitsToRecover(sel.investmentBrl, sel.profitPerUnitBrl);
        return (
          <div className="grid">
            <div className="card">
              <button className="link" onClick={() => setSelId(null)}>← voltar</button>
              <h2>{sel.label || "Novo período"}</h2>
              <label>Nome do período<input value={sel.label} onChange={(e) => update({ label: e.target.value })} /></label>
              <label>Produto (para ligar ao estoque do processo, mesmo nome)<input value={sel.productRef ?? ""} onChange={(e) => update({ productRef: e.target.value })} /></label>
              <h3>Quantidade por etapa</h3>
              {salesStages.map((s) => (
                <label key={s.key}>{s.label}
                  <input type="number" min={0} value={sel.counts[s.key]} onChange={(e) => setCount(s.key, num(e.target.value))} />
                </label>
              ))}
              <h3>Números do produto</h3>
              <div className="row">
                <label>Preço médio de venda (R$)<input type="number" step="any" value={sel.avgTicketBrl} onChange={(e) => update({ avgTicketBrl: num(e.target.value) })} /></label>
                <label>Lucro por unidade (R$)<input type="number" step="any" value={sel.profitPerUnitBrl} onChange={(e) => update({ profitPerUnitBrl: num(e.target.value) })} /></label>
              </div>
              <div className="row">
                <label>Unidades por pedido<input type="number" min={1} value={sel.unitsPerOrder} onChange={(e) => update({ unitsPerOrder: Math.max(1, num(e.target.value)) })} /></label>
                <label>Investimento em anúncios no período (R$)<input type="number" step="any" value={sel.investmentBrl} onChange={(e) => update({ investmentBrl: num(e.target.value) })} /></label>
              </div>
              <p><button className="danger" onClick={() => { if (confirm("Excluir este período?")) { setPeriods((ps) => ps.filter((p) => p.id !== sel.id)); setSelId(null); } }}>Excluir período</button></p>
            </div>

            <div className="card">
              <h2>Funil</h2>
              {r.stageRates.map((s) => (
                <div key={s.key} style={{ marginBottom: 8 }}>
                  <div className="muted">{s.label}: <b>{s.count}</b> · vs etapa anterior {pct(s.fromPrev)} · vs visitas {pct(s.fromTop)}</div>
                  <div className="bar"><div style={{ width: `${(s.count / maxCount) * 100}%` }} /></div>
                </div>
              ))}
              <p className="warn">Maior perda: {r.bottleneck ? `${r.bottleneck.label} (${pct(r.bottleneck.fromPrev)} de conversão)` : "sem dados suficientes"}</p>

              <h2 style={{ marginTop: 16 }}>Resultado do período</h2>
              <table className="responsive">
                <tbody>
                  <tr><td>Pedidos feitos</td><td className="v">{r.orders}</td></tr>
                  <tr><td>Receita (entregues)</td><td className="v">{brl(r.revenueBrl)}</td></tr>
                  <tr><td>Lucro bruto (entregues)</td><td className="v">{brl(r.profitBrl)}</td></tr>
                  <tr><td>Investimento em anúncios</td><td className="v">{brl(sel.investmentBrl)}</td></tr>
                  <tr className="total"><td>Lucro líquido</td><td className="v">{brl(r.netProfitBrl)}</td></tr>
                  <tr><td>Retorno sobre anúncios (receita ÷ investimento)</td><td className="v">{r.roasX === null ? "—" : `${r.roasX.toFixed(2)}x`}</td></tr>
                </tbody>
              </table>
              <p className="muted">Unidades a vender para recuperar o investimento: {recover ?? "—"}.</p>
            </div>
          </div>
        );
      })()}
    </>
  );
}
