import { useEffect, useMemo, useState } from "react";
import { downloadFile, matchesQuery, toCsv } from "./utils";
import {
  canContact, companySearchLinks, conversionPct, countByStage, dueFollowUps, newLead, parseLeadLines, profileLabels, stages,
  messageTemplates, fillTemplate, whatsappUrl, migrateRepContacts,
  type CompanyProfile, type Consent, type Lead, type LeadStage, type LegacyContact,
} from "./prospects";

const KEY = "import-calc-leads";
const today = () => new Date().toISOString().slice(0, 10);

const brDate = (iso: string) => (iso ? iso.split("-").reverse().join("/") : "—");
const SENDER_KEY = "import-calc-sender";
const LEGACY_CONTACTS_KEY = "import-calc-pl-contacts";

// Lê os leads e, uma vez, traz os contatos que estavam em Marca própria.
function load(): Lead[] {
  let leads: Lead[] = [];
  try { const r = localStorage.getItem(KEY); leads = r ? (JSON.parse(r) as Lead[]) : []; } catch { leads = []; }
  try {
    const raw = localStorage.getItem(LEGACY_CONTACTS_KEY);
    if (raw) {
      leads = [...leads, ...migrateRepContacts(JSON.parse(raw) as LegacyContact[])];
      localStorage.removeItem(LEGACY_CONTACTS_KEY);
    }
  } catch { /* dado inválido: ignora */ }
  return leads;
}
function save(list: Lead[]) {
  try { localStorage.setItem(KEY, JSON.stringify(list)); } catch { /* indisponível */ }
}

export default function ProspectPanel() {
  const [leads, setLeads] = useState<Lead[]>(load);
  const [selId, setSelId] = useState<string | null>(null);
  const [filter, setFilter] = useState<LeadStage | "todos">("todos");
  const [importText, setImportText] = useState("");
  const [q, setQ] = useState("");
  const [profileFilter, setProfileFilter] = useState<CompanyProfile | "todos">("todos");
  const [searchProduct, setSearchProduct] = useState("");
  const [searchCity, setSearchCity] = useState("");
  const [notifyState, setNotifyState] = useState<string>(typeof Notification !== "undefined" ? Notification.permission : "unsupported");
  const [tplId, setTplId] = useState(messageTemplates[0].id);
  const [sender, setSender] = useState<string>(() => { try { return localStorage.getItem(SENDER_KEY) ?? ""; } catch { return ""; } });
  useEffect(() => { try { localStorage.setItem(SENDER_KEY, sender); } catch { /* indisponível */ } }, [sender]);
  const tpl = messageTemplates.find((t) => t.id === tplId) ?? messageTemplates[0];
  const waMessage = (l: Lead) => fillTemplate(tpl.text, { nome: l.name, empresa: l.company, produto: l.productInterest, remetente: sender });
  const logWa = (id: string) => setLeads((ls) => ls.map((l) => (l.id === id ? { ...l, interactions: [...l.interactions, { date: today(), channel: "whatsapp", note: `WhatsApp: ${tpl.label}` }] } : l)));
  const copy = (text: string) => { navigator.clipboard?.writeText(text).then(() => alert("Mensagem copiada.")).catch(() => alert("Não foi possível copiar. Selecione o texto manualmente.")); };

  // Lembrete do navegador, uma vez por dia, se houver follow-up vencido e permissão concedida.
  useEffect(() => {
    try {
      if (typeof Notification === "undefined" || Notification.permission !== "granted") return;
      const key = "import-calc-notified-" + today();
      if (localStorage.getItem(key)) return;
      const due = dueFollowUps(load(), today());
      if (due.length > 0) {
        new Notification("Follow-ups de hoje", { body: `${due.length} lead(s) para contatar hoje.` });
        localStorage.setItem(key, "1");
      }
    } catch { /* navegador sem suporte */ }
  }, []);

  const enableNotifications = async () => {
    if (typeof Notification === "undefined") return;
    const r = await Notification.requestPermission();
    setNotifyState(r);
  };

  const exportCsv = () => {
    const rows = leads.map((l) => [l.name, l.company, l.cnpj, l.cnae, profileLabels[l.profile], l.productInterest, l.segment, l.city, l.state, l.phone, l.email, l.source, l.publicSource, l.consent, stages.find((x) => x.key === l.stage)?.label ?? l.stage, l.nextDate, l.interactions.length]);
    downloadFile("leads.csv", toCsv(["Nome", "Empresa", "CNPJ", "CNAE", "Perfil de importação", "Produto de interesse", "Segmento", "Cidade", "UF", "Telefone", "E-mail", "Origem", "Fonte pública", "Consentimento", "Estágio", "Próxima data", "Interações"], rows));
  };

  useEffect(() => save(leads), [leads]);

  const sel = leads.find((l) => l.id === selId) ?? null;
  const update = (patch: Partial<Lead>) => setLeads((ls) => ls.map((l) => (l.id === selId ? { ...l, ...patch } : l)));
  const counts = useMemo(() => countByStage(leads), [leads]);
  const due = useMemo(() => dueFollowUps(leads, today()), [leads]);
  const conv = conversionPct(leads);
  const visible = (filter === "todos" ? leads : leads.filter((l) => l.stage === filter))
    .filter((l) => profileFilter === "todos" || l.profile === profileFilter)
    .filter((l) => matchesQuery(q, [l.name, l.company, l.segment, l.city, l.state, l.source, l.email, l.productInterest, l.cnpj]));

  const add = () => { const l = newLead(crypto.randomUUID()); setLeads((ls) => [...ls, l]); setSelId(l.id); };
  const remove = (id: string) => { if (!confirm("Excluir este lead?")) return; setLeads((ls) => ls.filter((l) => l.id !== id)); setSelId(null); };
  const importLeads = () => {
    const novos = parseLeadLines(importText);
    setLeads((ls) => [...ls, ...novos]);
    setImportText("");
  };
  const logInteraction = (channel: "whatsapp" | "email" | "ligacao" | "reuniao" | "outro", note: string) => {
    if (!sel || !note.trim()) return;
    update({ interactions: [...sel.interactions, { date: today(), channel, note: note.trim() }] });
  };

  return (
    <>
      <p className="muted">
        Funil de prospecção de clientes. Registre a origem de cada lead e o consentimento. Quem pedir para sair (opt-out) não deve receber nova mensagem.
        Use a lista apenas para contatos B2B legítimos e confirme a base legal com seu contador ou advogado (LGPD).
      </p>

      <div className="card" style={{ marginBottom: 16 }}>
        <h2>Visão geral</h2>
        <div className="stats">
          {stages.map((s) => <div key={s.key}><div className="big">{counts[s.key]}</div><div className="muted">{s.label}</div></div>)}
        </div>
        <p>Conversão (ganhos sobre leads já trabalhados): <b>{conv === null ? "—" : `${conv.toFixed(1)}%`}</b></p>
        <p className="muted">Por perfil: {(Object.keys(profileLabels) as CompanyProfile[]).map((k) => `${profileLabels[k]} ${leads.filter((l) => l.profile === k).length}`).join(" · ")}</p>
        <p className={due.length ? "warn" : "muted"}>Follow-ups para hoje ou vencidos: <b>{due.length}</b>{due.length ? ` — ${due.slice(0, 5).map((l) => l.name || l.company || "(sem nome)").join(", ")}` : ""}</p>
      </div>

      {!sel && (
        <>
          <div className="card" style={{ marginBottom: 16 }}>
            <h2>Buscar empresas (fontes públicas)</h2>
            <p className="muted">Dados oficiais de importação não identificam empresas por produto. Use estas buscas para encontrar empresas, depois registre cada uma com a fonte. Não há coleta automática.</p>
            <div className="row">
              <label>Produto ou segmento<input value={searchProduct} onChange={(e) => setSearchProduct(e.target.value)} placeholder="ex.: scooter elétrica" /></label>
              <label>Cidade ou estado (opcional)<input value={searchCity} onChange={(e) => setSearchCity(e.target.value)} placeholder="ex.: Curitiba" /></label>
            </div>
            {companySearchLinks(searchProduct, searchCity).length === 0 && <p className="muted">Digite um produto para ver as buscas.</p>}
            <ul className="list">
              {companySearchLinks(searchProduct, searchCity).map((l) => (
                <li key={l.label}><a href={l.url} target="_blank" rel="noreferrer">{l.label}</a></li>
              ))}
            </ul>
            <p className="muted">Empresas que já importam aparecem em buscas como "importadora", sites próprios e anúncios. Confirme o CNPJ na consulta pública da Receita antes de registrar.</p>
          </div>
          <div className="card" style={{ marginBottom: 16 }}>
            <h2>Importar leads</h2>
            <label>Uma linha por lead: nome;empresa;segmento;cidade;UF;telefone;email;origem
              <textarea value={importText} onChange={(e) => setImportText(e.target.value)} />
            </label>
            <button onClick={importLeads} disabled={!importText.trim()}>Importar</button>
          </div>
          <div className="card">
            <h2>Leads ({leads.length})</h2>
            <button onClick={add}>+ Novo lead</button>{" "}
            <button onClick={exportCsv} disabled={leads.length === 0}>Exportar CSV</button>{" "}
            {notifyState !== "granted" && notifyState !== "unsupported" && notifyState !== "denied" && (
              <button onClick={enableNotifications}>Ativar lembretes do navegador</button>
            )}
            <input placeholder="Buscar por nome, empresa, cidade, origem, produto ou CNPJ" value={q} onChange={(e) => setQ(e.target.value)} style={{ marginTop: 12 }} />
            <label style={{ marginTop: 12 }}>Filtrar por perfil de importação
              <select value={profileFilter} onChange={(e) => setProfileFilter(e.target.value as CompanyProfile | "todos")}>
                <option value="todos">Todos os perfis</option>
                {(Object.keys(profileLabels) as CompanyProfile[]).map((k) => <option key={k} value={k}>{profileLabels[k]}</option>)}
              </select>
            </label>
            <select value={filter} onChange={(e) => setFilter(e.target.value as LeadStage | "todos")} style={{ width: "auto" }}>
              <option value="todos">Todos os estágios</option>
              {stages.map((s) => <option key={s.key} value={s.key}>{s.label}</option>)}
            </select>
            <div className="row" style={{ marginTop: 12 }}>
              <label>Seu nome ou empresa (aparece na mensagem)
                <input value={sender} onChange={(e) => setSender(e.target.value)} placeholder="ex.: Gabriel · Importação China" />
              </label>
              <label>Modelo de mensagem para WhatsApp
                <select value={tplId} onChange={(e) => setTplId(e.target.value)}>
                  {messageTemplates.map((t) => <option key={t.id} value={t.id}>{t.label}</option>)}
                </select>
              </label>
            </div>
            <div className="lead-cards">
              {visible.length === 0 && <p className="muted">Nenhum lead com esse filtro.</p>}
              {visible.map((l) => {
                const url = l.phone ? whatsappUrl(l.phone, waMessage(l)) : null;
                const blocked = l.consent === "opt-out";
                const overdue = l.nextDate !== "" && l.nextDate <= today() && l.stage !== "ganho" && l.stage !== "perdido";
                const stageLabel = stages.find((x) => x.key === l.stage)?.label ?? l.stage;
                return (
                  <div className="lead-card" key={l.id}>
                    <div className="lead-head">
                      <div>
                        <strong>{l.name || l.company || "(sem nome)"}</strong>
                        {l.name && l.company && <div className="muted">{l.company}</div>}
                      </div>
                      <span className="badge">{stageLabel}</span>
                    </div>
                    <div className="muted">{profileLabels[l.profile]}{l.productInterest ? ` · ${l.productInterest}` : ""}</div>
                    <div className="muted">{[l.city, l.state].filter(Boolean).join("/")}{l.segment ? ` · ${l.segment}` : ""}</div>
                    {l.nextDate && <div className={overdue ? "badge warn" : "muted"}>Próxima ação: {brDate(l.nextDate)}{l.nextAction ? ` · ${l.nextAction}` : ""}</div>}
                    {blocked && <div className="badge warn">Pediu para não receber contato</div>}
                    <div className="lead-actions">
                      {url && !blocked
                        ? <a className="wa-btn" href={url} target="_blank" rel="noreferrer" onClick={() => logWa(l.id)}>WhatsApp</a>
                        : <span className="wa-btn off" title={blocked ? "Pediu para não receber contato" : "Cadastre um telefone com DDD"}>WhatsApp</span>}
                      <button onClick={() => copy(waMessage(l))}>Copiar mensagem</button>
                      <button className="link" onClick={() => setSelId(l.id)}>Abrir ficha</button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </>
      )}

      {sel && (
        <div className="grid">
          <div className="card">
            <button className="link" onClick={() => setSelId(null)}>← voltar</button>
            <h2>{sel.name || "Novo lead"}</h2>
            <div className="row">
              <Text label="Nome" value={sel.name} onChange={(v) => update({ name: v })} />
              <Text label="Empresa" value={sel.company} onChange={(v) => update({ company: v })} />
            </div>
            <div className="row">
              <Text label="Segmento" value={sel.segment} onChange={(v) => update({ segment: v })} />
              <Text label="Origem (onde você obteve o contato)" value={sel.source} onChange={(v) => update({ source: v })} />
            </div>
            <div className="row">
              <Text label="Cidade" value={sel.city} onChange={(v) => update({ city: v })} />
              <Text label="UF" value={sel.state} onChange={(v) => update({ state: v })} />
            </div>
            <div className="row">
              <Text label="Telefone / WhatsApp" value={sel.phone} onChange={(v) => update({ phone: v })} />
              <Text label="E-mail" value={sel.email} onChange={(v) => update({ email: v })} />
            </div>
            <div className="row">
              <label>Perfil de importação
                <select value={sel.profile} onChange={(e) => update({ profile: e.target.value as CompanyProfile })}>
                  {(Object.keys(profileLabels) as CompanyProfile[]).map((k) => <option key={k} value={k}>{profileLabels[k]}</option>)}
                </select>
              </label>
              <Text label="Produto de interesse" value={sel.productInterest} onChange={(v) => update({ productInterest: v })} />
            </div>
            <div className="row">
              <Text label="CNPJ (dado público)" value={sel.cnpj} onChange={(v) => update({ cnpj: v })} />
              <Text label="CNAE principal (dado público)" value={sel.cnae} onChange={(v) => update({ cnae: v })} />
            </div>
            <Text label="Fonte pública (onde encontrou a empresa)" value={sel.publicSource} onChange={(v) => update({ publicSource: v })} />
            <label>Consentimento / base
              <select value={sel.consent} onChange={(e) => update({ consent: e.target.value as Consent })}>
                <option value="pendente">Pendente (avaliar antes de contatar)</option>
                <option value="autorizado">Autorizado a receber contato</option>
                <option value="opt-out">Pediu para não receber (opt-out)</option>
              </select>
            </label>
            {!canContact(sel) && <p className="warn">Opt-out registrado: não enviar nova mensagem.</p>}
            <label>Estágio
              <select value={sel.stage} onChange={(e) => update({ stage: e.target.value as LeadStage })}>
                {stages.map((s) => <option key={s.key} value={s.key}>{s.label}</option>)}
              </select>
            </label>
            <div className="row">
              <Text label="Próxima ação" value={sel.nextAction} onChange={(v) => update({ nextAction: v })} />
              <Text label="Data da próxima ação" value={sel.nextDate} type="date" onChange={(v) => update({ nextDate: v })} />
            </div>
            <label>Notas<textarea value={sel.notes} onChange={(e) => update({ notes: e.target.value })} /></label>
            <p><button className="danger" onClick={() => remove(sel.id)}>Excluir lead</button></p>
          </div>

          <div className="card">
            <h2>Interações</h2>
            <InteractionForm disabled={!canContact(sel)} onAdd={logInteraction} />
            {sel.interactions.length === 0 && <p className="muted">Nenhuma interação registrada.</p>}
            <ul className="list">
              {[...sel.interactions].reverse().map((i, idx) => (
                <li key={idx}><b>{i.date}</b> · {i.channel} — {i.note}</li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </>
  );
}

function InteractionForm({ disabled, onAdd }: { disabled: boolean; onAdd: (c: "whatsapp" | "email" | "ligacao" | "reuniao" | "outro", n: string) => void }) {
  const [channel, setChannel] = useState<"whatsapp" | "email" | "ligacao" | "reuniao" | "outro">("whatsapp");
  const [note, setNote] = useState("");
  return (
    <div>
      <select value={channel} onChange={(e) => setChannel(e.target.value as typeof channel)} style={{ width: "auto" }}>
        <option value="whatsapp">WhatsApp</option>
        <option value="email">E-mail</option>
        <option value="ligacao">Ligação</option>
        <option value="reuniao">Reunião</option>
        <option value="outro">Outro</option>
      </select>
      <textarea value={note} onChange={(e) => setNote(e.target.value)} placeholder="O que foi conversado" disabled={disabled} />
      <button disabled={disabled || !note.trim()} onClick={() => { onAdd(channel, note); setNote(""); }}>Registrar interação</button>
      {disabled && <p className="muted">Contato bloqueado (opt-out).</p>}
    </div>
  );
}

function Text({ label, value, onChange, type = "text" }: { label: string; value: string; onChange: (v: string) => void; type?: string }) {
  return <label>{label}<input type={type} value={value} onChange={(e) => onChange(e.target.value)} /></label>;
}
