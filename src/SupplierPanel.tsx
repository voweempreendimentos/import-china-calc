import { useEffect, useState } from "react";
import { downloadFile, matchesQuery, toCsv } from "./utils";
import {
  checklistItems, newSupplier, canApprove, pendingChecks,
  type Supplier, type SupplierStatus, type SupplierType, type PaymentTerm, type Quote, type Incoterm,
} from "./suppliers";

const KEY = "import-calc-suppliers";
const paymentOptions: PaymentTerm[] = ["T/T", "L/C", "Alibaba Trade Assurance", "outro"];
const incoterms: Incoterm[] = ["EXW", "FOB", "CIF", "DDP", "outro"];

function load(): Supplier[] {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as Supplier[]) : [];
  } catch {
    return [];
  }
}
function save(list: Supplier[]) {
  try { localStorage.setItem(KEY, JSON.stringify(list)); } catch { /* armazenamento indisponível */ }
}

export default function SupplierPanel() {
  const [list, setList] = useState<Supplier[]>(load);
  const [selId, setSelId] = useState<string | null>(null);
  const [q, setQ] = useState("");

  useEffect(() => save(list), [list]);

  const exportCsv = () => {
    const rows = list.map((x) => [x.tradeName, x.legalName, x.type, x.city, x.province, x.status, x.products, x.certifications, x.quotes.length, x.quotes[x.quotes.length - 1]?.unitPriceUsd ?? "", x.quotes[x.quotes.length - 1]?.moq ?? "", x.quotes[x.quotes.length - 1]?.incoterm ?? ""]);
    downloadFile("fornecedores.csv", toCsv(["Nome", "Razão social", "Tipo", "Cidade", "Província", "Status", "Produtos", "Certificações", "Nº cotações", "Último preço USD", "Último MOQ", "Último incoterm"], rows));
  };

  const sel = list.find((s) => s.id === selId) ?? null;
  const update = (patch: Partial<Supplier>) =>
    setList((l) => l.map((s) => (s.id === selId ? { ...s, ...patch } : s)));

  const add = () => {
    const s = newSupplier(crypto.randomUUID());
    setList((l) => [...l, s]);
    setSelId(s.id);
  };
  const remove = (id: string) => {
    if (!confirm("Excluir este fornecedor?")) return;
    setList((l) => l.filter((s) => s.id !== id));
    setSelId(null);
  };

  if (!sel) {
    return (
      <div className="card">
        <h2>Fornecedores ({list.length})</h2>
        <button onClick={add}>+ Novo fornecedor</button>{" "}
        <button onClick={exportCsv} disabled={list.length === 0}>Exportar CSV</button>
        <input placeholder="Buscar por nome, produto, cidade ou status" value={q} onChange={(e) => setQ(e.target.value)} style={{ marginTop: 12 }} />
        {list.length === 0 && <p className="muted">Nenhum fornecedor cadastrado.</p>}
        <ul className="list">
          {list.filter((s) => matchesQuery(q, [s.tradeName, s.legalName, s.products, s.city, s.province, s.status, s.type])).map((s) => (
            <li key={s.id}>
              <button className="link" onClick={() => setSelId(s.id)}>
                {s.tradeName || s.legalName || "(sem nome)"}
              </button>
              <span className="muted"> · {s.status} · {s.quotes.length} cotação(ões)</span>
            </li>
          ))}
        </ul>
      </div>
    );
  }

  const approvable = canApprove(sel);
  const pending = pendingChecks(sel);

  return (
    <div className="card">
      <button className="link" onClick={() => setSelId(null)}>← voltar à lista</button>
      <h2>{sel.tradeName || sel.legalName || "Novo fornecedor"}</h2>

      <h3>Identificação</h3>
      <Text label="Razão social (chinês e inglês)" value={sel.legalName} onChange={(v) => update({ legalName: v })} />
      <Text label="Nome comercial" value={sel.tradeName} onChange={(v) => update({ tradeName: v })} />
      <label>Tipo
        <select value={sel.type} onChange={(e) => update({ type: e.target.value as SupplierType })}>
          <option value="fabricante">Fabricante</option>
          <option value="trading">Trading / exportadora</option>
          <option value="intermediario">Intermediário</option>
          <option value="desconhecido">Não sabe ainda</option>
        </select>
      </label>
      <div className="row">
        <Text label="Cidade" value={sel.city} onChange={(v) => update({ city: v })} />
        <Text label="Província" value={sel.province} onChange={(v) => update({ province: v })} />
      </div>
      <Text label="Site ou perfil (Alibaba, Made-in-China, etc.)" value={sel.website} onChange={(v) => update({ website: v })} />

      <h3>Contato</h3>
      <div className="row">
        <Text label="Pessoa de contato" value={sel.contactName} onChange={(v) => update({ contactName: v })} />
        <Text label="Canal (WeChat, WhatsApp, e-mail)" value={sel.contactChannel} onChange={(v) => update({ contactChannel: v })} />
      </div>

      <h3>Produto e condições</h3>
      <Text label="Produtos (modelos e especificações principais)" value={sel.products} onChange={(v) => update({ products: v })} />
      <Text label="Certificações declaradas (CE, RoHS, EMC, UN38.3...)" value={sel.certifications} onChange={(v) => update({ certifications: v })} />
      <label>Garantia (meses)
        <input type="number" min={0} value={sel.warrantyMonths}
          onChange={(e) => update({ warrantyMonths: Number(e.target.value) })} />
      </label>
      <fieldset>
        <legend>Formas de pagamento aceitas</legend>
        {paymentOptions.map((p) => (
          <label key={p} className="check">
            <input type="checkbox" checked={sel.paymentTerms.includes(p)}
              onChange={(e) => update({
                paymentTerms: e.target.checked
                  ? [...sel.paymentTerms, p]
                  : sel.paymentTerms.filter((x) => x !== p),
              })} />
            {p}
          </label>
        ))}
      </fieldset>

      <h3>Cotações</h3>
      {sel.quotes.map((q, i) => (
        <div key={i} className="quote">
          <div className="row">
            <Text label="Data" value={q.date} type="date" onChange={(v) => updateQuote(i, { date: v })} />
            <NumField label="Preço unitário (USD)" value={q.unitPriceUsd} onChange={(v) => updateQuote(i, { unitPriceUsd: v })} />
          </div>
          <div className="row">
            <NumField label="Pedido mínimo (un.)" value={q.moq} onChange={(v) => updateQuote(i, { moq: v })} />
            <NumField label="Prazo de produção (dias)" value={q.leadTimeDays} onChange={(v) => updateQuote(i, { leadTimeDays: v })} />
          </div>
          <label>Incoterm
            <select value={q.incoterm} onChange={(e) => updateQuote(i, { incoterm: e.target.value as Incoterm })}>
              {incoterms.map((x) => <option key={x} value={x}>{x}</option>)}
            </select>
          </label>
          <Text label="Observações (o que inclui e o que não inclui)" value={q.notes} onChange={(v) => updateQuote(i, { notes: v })} />
          <button className="link" onClick={() => update({ quotes: sel.quotes.filter((_, j) => j !== i) })}>remover cotação</button>
        </div>
      ))}
      <button onClick={() => update({ quotes: [...sel.quotes, emptyQuote()] })}>+ Nova cotação</button>

      <h3>Verificação</h3>
      {checklistItems.map((item) => (
        <label key={item.key} className="check">
          <input type="checkbox" checked={sel.checklist[item.key]}
            onChange={(e) => update({ checklist: { ...sel.checklist, [item.key]: e.target.checked } })} />
          {item.label}
        </label>
      ))}

      <h3>Status</h3>
      <select value={sel.status} onChange={(e) => {
        const v = e.target.value as SupplierStatus;
        if (v !== sel.status) update({ status: v, history: [...sel.history, { date: new Date().toISOString().slice(0, 10), note: `Status: ${sel.status} → ${v}` }] });
      }}>
        <option value="prospectado">Prospectado</option>
        <option value="cotado">Cotado</option>
        <option value="amostra">Amostra em teste</option>
        <option value="aprovado" disabled={!approvable}>Aprovado {approvable ? "" : "(faltam verificações)"}</option>
        <option value="bloqueado">Bloqueado</option>
      </select>
      {!approvable && pending.length > 0 && sel.status !== "aprovado" && (
        <p className="muted">Para aprovar, marque: licença, visita/auditoria, certificados e contrato.</p>
      )}

      <Text label="Notas" value={sel.notes} onChange={(v) => update({ notes: v })} />

      <h3>Histórico</h3>
      {sel.history.length === 0 && <p className="muted">Nenhuma alteração de status registrada.</p>}
      <ul className="list">
        {[...sel.history].reverse().map((h, i) => <li key={i}><b>{h.date}</b> · {h.note}</li>)}
      </ul>

      <p><button className="danger" onClick={() => remove(sel.id)}>Excluir fornecedor</button></p>
    </div>
  );

  function updateQuote(i: number, patch: Partial<Quote>) {
    update({ quotes: sel!.quotes.map((q, j) => (j === i ? { ...q, ...patch } : q)) });
  }
}

function emptyQuote(): Quote {
  return { date: new Date().toISOString().slice(0, 10), unitPriceUsd: 0, moq: 0, incoterm: "FOB", leadTimeDays: 0, notes: "" };
}

function Text({ label, value, onChange, type = "text" }: { label: string; value: string; onChange: (v: string) => void; type?: string }) {
  return (
    <label>{label}
      <input type={type} value={value} onChange={(e) => onChange(e.target.value)} />
    </label>
  );
}

function NumField({ label, value, onChange }: { label: string; value: number; onChange: (v: number) => void }) {
  return (
    <label>{label}
      <input type="number" step="any" value={value}
        onChange={(e) => onChange(e.target.value === "" ? 0 : Number(e.target.value))} />
    </label>
  );
}
