import { useMemo } from "react";
import { processStages, missingDocs, inStock, daysInCurrentStage, type ImportProcess } from "./processes";
import { stages as leadStages, countByStage, dueFollowUps, type Lead } from "./prospects";
import { type Supplier } from "./suppliers";

function read<T>(key: string): T[] {
  try { const r = localStorage.getItem(key); return r ? (JSON.parse(r) as T[]) : []; } catch { return []; }
}

const brDate = (iso: string) => (iso ? iso.split("-").reverse().join("/") : "—");

export default function Overview() {
  const today = new Date().toISOString().slice(0, 10);
  const processes = useMemo(() => read<ImportProcess>("import-calc-processes"), []);
  const leads = useMemo(() => read<Lead>("import-calc-leads"), []);
  const suppliers = useMemo(() => read<Supplier>("import-calc-suppliers"), []);

  const active = processes.filter((p) => p.currentStage !== "estoque");
  const pendingDocs = processes.reduce((n, p) => n + missingDocs(p).length, 0);
  const stock = processes.reduce((n, p) => n + inStock(p), 0);
  const due = dueFollowUps(leads, today);
  const byStage = countByStage(leads);
  const maxStage = Math.max(1, ...leadStages.map((s) => byStage[s.key]));
  const stageLabel = (key: string) => processStages.find((s) => s.key === key)?.label ?? key;

  return (
    <div>
      <div className="kpis">
        <div className="kpi"><span className="kpi-label">Processos em andamento</span><span className="kpi-value">{active.length}</span><span className="kpi-sub">{processes.length} no total</span></div>
        <div className="kpi"><span className="kpi-label">Documentos pendentes</span><span className="kpi-value">{pendingDocs}</span><span className="kpi-sub">DI e NF conforme a etapa</span></div>
        <div className="kpi"><span className="kpi-label">Estoque disponível</span><span className="kpi-value">{stock}</span><span className="kpi-sub">unidades, descontando vendas</span></div>
        <div className="kpi"><span className="kpi-label">Follow-ups vencidos</span><span className="kpi-value">{due.length}</span><span className="kpi-sub">{leads.length} leads na prospecção</span></div>
        <div className="kpi"><span className="kpi-label">Fornecedores</span><span className="kpi-value">{suppliers.length}</span><span className="kpi-sub">cadastrados</span></div>
      </div>

      <div className="grid">
        <div className="card">
          <h2>Processos de importação</h2>
          {active.length === 0 ? <p className="muted">Nenhum processo em andamento. Cadastre em Operação &gt; Processos.</p> : (
            <table className="responsive">
              <thead><tr><td>Lote</td><td>Etapa</td><td className="v">Dias na etapa</td><td className="v">Docs</td></tr></thead>
              <tbody>
                {active.map((p) => (
                  <tr key={p.id}>
                    <td><strong>{p.reference || "(sem código)"}</strong><div className="muted">{p.product}</div></td>
                    <td>{stageLabel(p.currentStage)}</td>
                    <td className="v">{daysInCurrentStage(p, today) ?? "—"}</td>
                    <td className="v">{missingDocs(p).length === 0 ? <span className="badge ok">completos</span> : <span className="badge warn">{missingDocs(p).length} faltando</span>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        <div className="card">
          <h2>Próximas ações de prospecção</h2>
          {due.length === 0 ? <p className="muted">Nenhum follow-up vencido.</p> : (
            <ul className="list">
              {due.map((l) => (
                <li key={l.id}><strong>{l.company || l.name || "(sem nome)"}</strong> · {l.nextAction || "contato"}<div className="muted">{brDate(l.nextDate)}</div></li>
              ))}
            </ul>
          )}
          <h3>Funil de prospecção</h3>
          {leadStages.map((s) => (
            <div key={s.key} style={{ marginBottom: 10 }}>
              <div className="muted" style={{ display: "flex", justifyContent: "space-between" }}><span>{s.label}</span><span>{byStage[s.key]}</span></div>
              <div className="bar"><div style={{ width: `${(byStage[s.key] / maxStage) * 100}%` }} /></div>
            </div>
          ))}
        </div>
      </div>

      <p className="muted" style={{ marginTop: 8 }}>Os números vêm dos dados salvos neste navegador. Use Exportar backup para guardar uma cópia.</p>
    </div>
  );
}
