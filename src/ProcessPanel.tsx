import { useEffect, useMemo, useState } from "react";
import { downloadFile, matchesQuery, toCsv } from "./utils";
import type { FunnelPeriod } from "./salesFunnel";
import {
  advance, costVariancePct, daysInCurrentStage, inStock, missingDocs, newProcess, processStages, requiredDocs, revert,
  stageIndex, type DocKey, type ImportProcess,
} from "./processes";

const KEY = "import-calc-processes";
const today = () => new Date().toISOString().slice(0, 10);
const brl = (v: number) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

function load(): ImportProcess[] {
  try { const r = localStorage.getItem(KEY); return r ? (JSON.parse(r) as ImportProcess[]) : []; } catch { return []; }
}
function save(list: ImportProcess[]) {
  try { localStorage.setItem(KEY, JSON.stringify(list)); } catch { /* indisponível */ }
}

/** Unidades entregues nos períodos do funil de vendas, agrupadas pelo produto vinculado. */
function soldFromFunnelByProduct(): Record<string, number> {
  const out: Record<string, number> = {};
  try {
    const raw = localStorage.getItem("import-calc-funnel");
    const periods = raw ? (JSON.parse(raw) as FunnelPeriod[]) : [];
    for (const p of periods) {
      if (!p.productRef) continue;
      const units = p.counts.entregue * (p.unitsPerOrder || 1);
      out[p.productRef] = (out[p.productRef] ?? 0) + units;
    }
  } catch { /* sem dados */ }
  return out;
}

export default function ProcessPanel() {
  const [list, setList] = useState<ImportProcess[]>(load);
  const [selId, setSelId] = useState<string | null>(null);
  const [q, setQ] = useState("");
  const fromFunnel = useMemo(() => soldFromFunnelByProduct(), [list]);
  const soldFor = (p: ImportProcess) => fromFunnel[p.product] ?? 0;
  useEffect(() => save(list), [list]);

  const exportCsv = () => {
    const rows = list.map((p) => [p.reference, p.supplier, p.product, p.ncm, p.ncmConfirmed ? "sim" : "não", p.quantity, p.unitFobUsd, p.estimatedLandedTotalBrl, p.actualLandedTotalBrl, processStages[stageIndex(p.currentStage)].label, p.delivered, p.sold, soldFor(p), inStock(p, soldFor(p))]);
    downloadFile("processos.csv", toCsv(["Ref.", "Fornecedor", "Produto", "NCM", "NCM confirmado", "Quantidade", "FOB USD", "Landed estimado", "Landed real", "Etapa", "Entregues", "Vendidas (manual)", "Vendidas (funil)", "Em estoque"], rows));
  };

  const sel = list.find((p) => p.id === selId) ?? null;
  const update = (patch: Partial<ImportProcess>) => setList((ls) => ls.map((p) => (p.id === selId ? { ...p, ...patch } : p)));
  const num = (v: string) => (v === "" ? 0 : Number(v));

  const alerts = useMemo(() => list.flatMap((p) => {
    const out: string[] = [];
    const d = daysInCurrentStage(p, today());
    if (d !== null && d > 15 && p.currentStage !== "estoque") out.push(`${p.reference || "(sem ref.)"}: ${d} dias em "${processStages[stageIndex(p.currentStage)].label}"`);
    const miss = missingDocs(p);
    if (miss.length) out.push(`${p.reference || "(sem ref.)"}: documentos pendentes (${miss.join(", ")})`);
    if (!p.ncmConfirmed) out.push(`${p.reference || "(sem ref.)"}: NCM não confirmado pelo despachante`);
    return out;
  }), [list]);

  const add = () => { const p = newProcess(crypto.randomUUID()); setList((ls) => [...ls, p]); setSelId(p.id); };

  return (
    <>
      <p className="muted">Acompanhe cada lote de importação, do pedido ao estoque. Os alertas aparecem aqui e na ficha de cada processo.</p>

      {alerts.length > 0 && (
        <div className="card warn" style={{ marginBottom: 16 }}>
          <b>Atenção ({alerts.length})</b>
          <ul>{alerts.map((a, i) => <li key={i}>{a}</li>)}</ul>
        </div>
      )}

      {!sel && (
        <div className="card">
          <h2>Processos ({list.length})</h2>
          <button onClick={add}>+ Novo processo</button>{" "}
          <button onClick={exportCsv} disabled={list.length === 0}>Exportar CSV</button>
          <input placeholder="Buscar por referência, fornecedor ou produto" value={q} onChange={(e) => setQ(e.target.value)} style={{ marginTop: 12 }} />
          <table className="responsive" style={{ marginTop: 12 }}>
            <thead><tr><td>Ref.</td><td>Produto</td><td>Etapa</td><td className="v">Em estoque</td></tr></thead>
            <tbody>
              {list.filter((p) => matchesQuery(q, [p.reference, p.supplier, p.product, p.ncm])).map((p) => (
                <tr key={p.id}>
                  <td><button className="link" onClick={() => setSelId(p.id)}>{p.reference || "(sem ref.)"}</button></td>
                  <td>{p.product}</td>
                  <td>{processStages[stageIndex(p.currentStage)].label}</td>
                  <td className="v">{inStock(p, soldFor(p))}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {sel && (() => {
        const variance = costVariancePct(sel);
        const miss = missingDocs(sel);
        const idx = stageIndex(sel.currentStage);
        return (
          <div className="grid">
            <div className="card">
              <button className="link" onClick={() => setSelId(null)}>← voltar</button>
              <h2>{sel.reference || "Novo processo"}</h2>
              <div className="row">
                <label>Referência do lote<input value={sel.reference} onChange={(e) => update({ reference: e.target.value })} /></label>
                <label>Fornecedor<input value={sel.supplier} onChange={(e) => update({ supplier: e.target.value })} /></label>
              </div>
              <label>Produto<input value={sel.product} onChange={(e) => update({ product: e.target.value })} /></label>
              <div className="row">
                <label>NCM<input value={sel.ncm} onChange={(e) => update({ ncm: e.target.value })} /></label>
                <label className="check"><input type="checkbox" checked={sel.ncmConfirmed} onChange={(e) => update({ ncmConfirmed: e.target.checked })} />NCM confirmado pelo despachante</label>
              </div>
              <div className="row">
                <label>Quantidade<input type="number" value={sel.quantity} onChange={(e) => update({ quantity: num(e.target.value) })} /></label>
                <label>FOB por unidade (USD)<input type="number" step="any" value={sel.unitFobUsd} onChange={(e) => update({ unitFobUsd: num(e.target.value) })} /></label>
              </div>
              <div className="row">
                <label>Custo landed estimado do lote (R$)<input type="number" step="any" value={sel.estimatedLandedTotalBrl} onChange={(e) => update({ estimatedLandedTotalBrl: num(e.target.value) })} /></label>
                <label>Custo landed real do lote (R$)<input type="number" step="any" value={sel.actualLandedTotalBrl} onChange={(e) => update({ actualLandedTotalBrl: num(e.target.value) })} /></label>
              </div>
              {variance !== null && <p className={variance > 5 ? "warn" : "muted"}>Variação real vs estimado: {variance.toFixed(1)}%</p>}
              <div className="row">
                <label>Unidades entregues ao estoque<input type="number" value={sel.delivered} onChange={(e) => update({ delivered: num(e.target.value) })} /></label>
                <label>Unidades já vendidas<input type="number" value={sel.sold} onChange={(e) => update({ sold: num(e.target.value) })} /></label>
              </div>
              <p>Vendidas no funil para este produto: <b>{soldFor(sel)}</b>. Em estoque: <b>{inStock(sel, soldFor(sel))}</b></p>
              <label>Observações<textarea value={sel.notes} onChange={(e) => update({ notes: e.target.value })} /></label>
              <p><button className="danger" onClick={() => { if (confirm("Excluir este processo?")) { setList((ls) => ls.filter((p) => p.id !== sel.id)); setSelId(null); } }}>Excluir processo</button></p>
            </div>

            <div className="card">
              <h2>Etapa</h2>
              <p><b>{processStages[idx].label}</b> {daysInCurrentStage(sel, today()) !== null && <span className="muted">· {daysInCurrentStage(sel, today())} dia(s) nesta etapa</span>}</p>
              <div className="row">
                <button onClick={() => setList((ls) => ls.map((p) => (p.id === sel.id ? advance(p, today()) : p)))} disabled={idx >= processStages.length - 1}>Avançar etapa</button>
                <button className="link" onClick={() => setList((ls) => ls.map((p) => (p.id === sel.id ? revert(p) : p)))} disabled={idx <= 0}>Desfazer última etapa</button>
              </div>
              <ol className="stages">
                {processStages.map((s, i) => {
                  const entry = sel.stageDates.find((d) => d.stage === s.key);
                  return <li key={s.key} className={i <= idx ? "done" : ""}>{s.label}{entry ? <span className="muted"> · {entry.date}</span> : ""}</li>;
                })}
              </ol>

              <h2 style={{ marginTop: 16 }}>Documentos</h2>
              {requiredDocs.map((d) => (
                <label key={d.key} className="check">
                  <input type="checkbox" checked={sel.docs[d.key as DocKey]} onChange={(e) => update({ docs: { ...sel.docs, [d.key]: e.target.checked } })} />
                  {d.label}
                </label>
              ))}
              {miss.length > 0 && <p className="warn">Faltam para a etapa atual: {miss.join(", ")}</p>}
            </div>
          </div>
        );
      })()}
    </>
  );
}
