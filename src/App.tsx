import { useMemo, useState } from "react";
import { calculateImport, defaultInput, type ImportInput } from "./calc";
import { presets, type TaxFields } from "./presets";
import SupplierPanel from "./SupplierPanel";
import MissionPanel from "./MissionPanel";
import ResearchPanel from "./ResearchPanel";
import ProspectPanel from "./ProspectPanel";
import SalesFunnelPanel from "./SalesFunnelPanel";
import ProcessPanel from "./ProcessPanel";
import RadarPanel from "./RadarPanel";
import Overview from "./Overview";
import PrivateLabelPanel from "./PrivateLabelPanel";
import MarketingPanel from "./MarketingPanel";
import { sendToResearch } from "./radar";
import { downloadFile } from "./utils";
import { exportBackup, importBackup } from "./utils";

const brl = (v: number) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const num = (v: number) => v.toLocaleString("pt-BR", { maximumFractionDigits: 2 });

type NumKey = Exclude<keyof ImportInput, "seaFreight">;
type Tab = "visao" | "calc" | "fornecedores" | "missao" | "pesquisa" | "prospeccao" | "funil" | "processos" | "radar" | "marca" | "marketing";

const navGroups: { label: string; items: { key: Tab; label: string }[] }[] = [
  { label: "Painel", items: [{ key: "visao", label: "Visão geral" }] },
  { label: "Operação", items: [{ key: "processos", label: "Processos" }, { key: "fornecedores", label: "Fornecedores" }, { key: "missao", label: "Missão China" }] },
  { label: "Comercial", items: [{ key: "radar", label: "Radar de produtos" }, { key: "pesquisa", label: "Pesquisa de produtos" }, { key: "prospeccao", label: "Prospecção" }, { key: "funil", label: "Funil de vendas" }, { key: "marketing", label: "Marketing" }] },
  { label: "Marca própria", items: [{ key: "marca", label: "Marca própria" }] },
  { label: "Ferramentas", items: [{ key: "calc", label: "Calculadora de custo" }] },
];
const pageTitle: Record<Tab, [string, string]> = {
  visao: ["Visão geral", "Resumo da operação, vendas e prospecção"],
  calc: ["Calculadora de custo", "Custo landed: produto, impostos e frete"],
  fornecedores: ["Fornecedores", "Cadastro, cotações e checklist de homologação"],
  missao: ["Missão China", "Custos e calendário da missão"],
  pesquisa: ["Pesquisa de produtos", "Custo na China × preço no Brasil × lucro estimado"],
  radar: ["Radar de produtos", "Sinais de tendência em marketplaces"],
  prospeccao: ["Prospecção", "Empresas que importam ou querem importar"],
  funil: ["Funil de vendas", "Conversão por etapa e resultado por produto"],
  marketing: ["Marketing", "Textos, palavras-chave e criativos para anúncios"],
  marca: ["Marca própria", "Roteiro, produtos, nomes de marca e representantes"],
  processos: ["Processos de importação", "Etapas, documentos e estoque por lote"],
};

function Field({ label, value, onChange, step = "any" }: {
  label: string; value: number; onChange: (v: number) => void; step?: string;
}) {
  return (
    <label>
      {label}
      <input type="number" step={step} value={Number.isFinite(value) ? value : 0}
        onChange={(e) => onChange(e.target.value === "" ? 0 : Number(e.target.value))} />
    </label>
  );
}

export default function App() {
  const [tab, setTab] = useState<Tab>("visao");
  const [input, setInput] = useState<ImportInput>(defaultInput);
  const [presetId, setPresetId] = useState<string>("");
  const [compare, setCompare] = useState(false);
  const [inputB, setInputB] = useState<ImportInput>({ ...defaultInput, fobUsdPerUnit: 8 });
  const rB = useMemo(() => calculateImport(inputB), [inputB]);
  const setB = (key: NumKey) => (v: number) => setInputB((st) => ({ ...st, [key]: v }));
  const set = (key: NumKey) => (v: number) => setInput((s) => ({ ...s, [key]: v }));
  const r = useMemo(() => calculateImport(input), [input]);

  const preset = presets.find((p) => p.id === presetId);
  const applyPreset = (id: string) => {
    setPresetId(id);
    const p = presets.find((x) => x.id === id);
    if (p) setInput((s) => ({ ...s, ...(p.taxes as TaxFields) }));
  };

  return (
    <div className="app">
      <aside className="side">
        <div className="side-brand"><span className="logo" />Importação China<small>Trading e assessoria de importação</small></div>
        {navGroups.map((g) => (
          <div className="side-group" key={g.label}>
            <div className="side-label">{g.label}</div>
            {g.items.map((it) => (
              <button key={it.key} className={`side-link ${tab === it.key ? "on" : ""}`} onClick={() => setTab(it.key)}>{it.label}</button>
            ))}
          </div>
        ))}
        <div className="side-foot">Dados ficam neste navegador. Use Exportar backup para guardar uma cópia.</div>
      </aside>
      <div className="main">
      <header className="topbar">
        <div>
          <h1>{pageTitle[tab][0]}</h1>
          <p className="muted">{pageTitle[tab][1]}</p>
        </div>
        <div className="actions">
          <button onClick={() => downloadFile("backup-importacao.json", exportBackup(), "application/json")}>Exportar backup</button>
          <label className="file-btn">Importar backup
            <input type="file" accept="application/json" style={{ display: "none" }} onChange={(e) => {
              const f = e.target.files?.[0];
              if (!f) return;
              f.text().then((t) => { const n = importBackup(t); alert(`Backup restaurado: ${n} conjunto(s) de dados. A página será recarregada.`); location.reload(); })
                .catch((err: unknown) => alert("Não foi possível restaurar: " + (err instanceof Error ? err.message : "arquivo inválido")));
            }} />
          </label>
          <button onClick={() => window.print()}>Imprimir / salvar PDF</button>
        </div>
      </header>
      <div className="wrap">

      {tab === "visao" ? <Overview /> : tab === "marca" ? <PrivateLabelPanel /> : tab === "marketing" ? <MarketingPanel /> : tab === "missao" ? <MissionPanel /> : tab === "pesquisa" ? <ResearchPanel /> : tab === "prospeccao" ? <ProspectPanel /> : tab === "funil" ? <SalesFunnelPanel /> : tab === "processos" ? <ProcessPanel /> : tab === "radar" ? <RadarPanel onAnalyze={(item) => { sendToResearch(item); setTab("pesquisa"); }} /> : tab === "fornecedores" ? <SupplierPanel /> : (
      <>
      <p className="muted">Estimativa de custo landed. Confirme alíquotas por NCM e ICMS por estado com seu despachante ou contador.</p>

      <div className="card" style={{ marginBottom: 16 }}>
        <label>Preset de tributos (exemplo, não confirmado)
          <select value={presetId} onChange={(e) => applyPreset(e.target.value)}>
            <option value="">— manual —</option>
            {presets.map((p) => <option key={p.id} value={p.id}>{p.name} · NCM {p.ncm}</option>)}
          </select>
        </label>
        {preset && (
          <p className="warn">
            Valores de exemplo: {preset.notes} {preset.confirmed ? "" : "Não confirmado."}
          </p>
        )}
      </div>

      <div className="card" style={{ marginBottom: 16 }}>
        <label className="check"><input type="checkbox" checked={compare} onChange={(e) => setCompare(e.target.checked)} />Comparar com um segundo cenário</label>
        {compare && (
          <div className="row">
            <Field label="B: FOB por unidade (USD)" value={inputB.fobUsdPerUnit} onChange={setB("fobUsdPerUnit")} />
            <Field label="B: quantidade" value={inputB.quantity} onChange={setB("quantity")} step="1" />
            <Field label="B: frete total (USD)" value={inputB.freightUsd} onChange={setB("freightUsd")} />
            <Field label="B: câmbio (BRL por USD)" value={inputB.usdRate} onChange={setB("usdRate")} />
            <Field label="B: II (%)" value={inputB.iiPct} onChange={setB("iiPct")} />
            <Field label="B: ICMS (%)" value={inputB.icmsPct} onChange={setB("icmsPct")} />
          </div>
        )}
        {compare && (
          <table className="responsive" style={{ marginTop: 12 }}>
            <thead><tr><td>Resultado</td><td className="v">Cenário atual</td><td className="v">Cenário B</td></tr></thead>
            <tbody>
              <tr><td>Custo landed por unidade</td><td className="v">{brl(r.landedPerUnit)}</td><td className="v">{brl(rB.landedPerUnit)}</td></tr>
              <tr><td>Custo total do lote</td><td className="v">{brl(r.landedTotal)}</td><td className="v">{brl(rB.landedTotal)}</td></tr>
              <tr><td>Preço mínimo de venda</td><td className="v">{Number.isFinite(r.minSalePerUnit) ? brl(r.minSalePerUnit) : "—"}</td><td className="v">{Number.isFinite(rB.minSalePerUnit) ? brl(rB.minSalePerUnit) : "—"}</td></tr>
            </tbody>
          </table>
        )}
      </div>

      <div className="grid">
        <div className="card">
          <h2>Produto e lote</h2>
          <Field label="Preço FOB por unidade (USD)" value={input.fobUsdPerUnit} onChange={set("fobUsdPerUnit")} />
          <Field label="Quantidade" value={input.quantity} onChange={set("quantity")} step="1" />
          <Field label="Frete internacional total (USD)" value={input.freightUsd} onChange={set("freightUsd")} />
          <label className="check">
            <input type="checkbox" checked={input.seaFreight}
              onChange={(e) => setInput((s) => ({ ...s, seaFreight: e.target.checked }))} />
            Transporte marítimo (aplica AFRMM)
          </label>
          <Field label="Seguro (% do FOB)" value={input.insurancePct} onChange={set("insurancePct")} />
          <Field label="Câmbio (BRL por USD)" value={input.usdRate} onChange={set("usdRate")} />
          <Field label="IOF câmbio (%)" value={input.iofPct} onChange={set("iofPct")} />
        </div>

        <div className="card">
          <h2>Tributos (NCM e estado)</h2>
          <Field label="II - Imposto de importação (%)" value={input.iiPct} onChange={set("iiPct")} />
          <Field label="IPI (%)" value={input.ipiPct} onChange={set("ipiPct")} />
          <Field label="PIS (%)" value={input.pisPct} onChange={set("pisPct")} />
          <Field label="COFINS (%)" value={input.cofinsPct} onChange={set("cofinsPct")} />
          <Field label="ICMS do estado de destino (%)" value={input.icmsPct} onChange={set("icmsPct")} />
        </div>

        <div className="card">
          <h2>Despesas e margem</h2>
          <Field label="Despesas em BRL (Siscomex, despachante, porto, armazenagem, transporte)" value={input.expensesBrl} onChange={set("expensesBrl")} />
          <Field label="Perda/avaria esperada (%)" value={input.lossPct} onChange={set("lossPct")} />
          <Field label="Margem alvo sobre o preço de venda (%)" value={input.marginPct} onChange={set("marginPct")} />
        </div>

        <div className="card">
          <h2>Resultado</h2>
          <div className="muted">Custo landed por unidade</div>
          <div className="big">{brl(r.landedPerUnit)}</div>
          <div className="muted">Preço mínimo de venda (margem {num(input.marginPct)}%)</div>
          <div className="big">{Number.isFinite(r.minSalePerUnit) ? brl(r.minSalePerUnit) : "margem inválida"}</div>
          <table className="responsive">
            <tbody>
              <tr><td>FOB (BRL)</td><td className="v">{brl(r.fobBrl)}</td></tr>
              <tr><td>Frete (BRL)</td><td className="v">{brl(r.freightBrl)}</td></tr>
              <tr><td>Seguro (BRL)</td><td className="v">{brl(r.insuranceBrl)}</td></tr>
              <tr><td>CIF / valor aduaneiro</td><td className="v">{brl(r.cifBrl)}</td></tr>
              <tr><td>II</td><td className="v">{brl(r.ii)}</td></tr>
              <tr><td>IPI</td><td className="v">{brl(r.ipi)}</td></tr>
              <tr><td>PIS</td><td className="v">{brl(r.pis)}</td></tr>
              <tr><td>COFINS</td><td className="v">{brl(r.cofins)}</td></tr>
              <tr><td>AFRMM</td><td className="v">{brl(r.afrmm)}</td></tr>
              <tr><td>ICMS</td><td className="v">{brl(r.icms)}</td></tr>
              <tr><td>Despesas</td><td className="v">{brl(r.expensesBrl)}</td></tr>
              <tr><td>IOF</td><td className="v">{brl(r.iof)}</td></tr>
              <tr><td>Perda/avaria</td><td className="v">{brl(r.lossBrl)}</td></tr>
              <tr className="total"><td>Custo total do lote</td><td className="v">{brl(r.landedTotal)}</td></tr>
            </tbody>
          </table>
        </div>
      </div>

      <p className="warn" style={{ marginTop: 16 }}>
        Simplificações: PIS/COFINS com base "por dentro" incluindo II e IPI; Remessa Conforme não implementada; ICMS sem benefícios fiscais.
      </p>
      </>
      )}
      </div>
      </div>
    </div>
  );
}
