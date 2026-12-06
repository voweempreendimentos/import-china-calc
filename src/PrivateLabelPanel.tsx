import { useEffect, useMemo, useState } from "react";
import {
  roadmap, brandNameIdeas, brandChecks, scoreCandidate, contactKindLabels, contactStages,
  newContact, dueContacts, countByContactStage, repSearchLinks,
  type Candidate, type Contact, type ContactKind, type ContactStage,
} from "./privateLabel";

const K = {
  road: "import-calc-pl-roadmap",
  cand: "import-calc-pl-candidates",
  brands: "import-calc-pl-brands",
  contacts: "import-calc-pl-contacts",
};

function load<T>(key: string, fallback: T): T {
  try { const r = localStorage.getItem(key); return r ? (JSON.parse(r) as T) : fallback; } catch { return fallback; }
}
function save(key: string, value: unknown) {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* indisponível */ }
}

type Section = "roteiro" | "produtos" | "marcas" | "contatos";
const sections: { key: Section; label: string }[] = [
  { key: "roteiro", label: "O que fazer" },
  { key: "produtos", label: "Pesquisa de produtos" },
  { key: "marcas", label: "Sugestão de marcas" },
  { key: "contatos", label: "Clientes e representantes" },
];

const brDate = (iso: string) => (iso ? iso.split("-").reverse().join("/") : "—");

export default function PrivateLabelPanel() {
  const [sec, setSec] = useState<Section>("roteiro");
  const today = new Date().toISOString().slice(0, 10);

  const [done, setDone] = useState<Record<string, boolean>>(() => load(K.road, {}));
  const [cands, setCands] = useState<Candidate[]>(() => load(K.cand, []));
  const [brands, setBrands] = useState<string[]>(() => load(K.brands, []));
  const [contacts, setContacts] = useState<Contact[]>(() => load(K.contacts, []));

  useEffect(() => save(K.road, done), [done]);
  useEffect(() => save(K.cand, cands), [cands]);
  useEffect(() => save(K.brands, brands), [brands]);
  useEffect(() => save(K.contacts, contacts), [contacts]);

  return (
    <div>
      <div className="chips" style={{ marginBottom: 16 }}>
        {sections.map((s) => (
          <button key={s.key} className={sec === s.key ? "on" : ""} onClick={() => setSec(s.key)}>{s.label}</button>
        ))}
      </div>

      {sec === "roteiro" && (
        <div className="card">
          <h2>Roteiro para criar sua marca própria</h2>
          <p className="muted">Marque cada etapa conforme avança. Etapas 2 e 3 dependem de profissionais (despachante e advogado de marcas): este roteiro é um guia, não uma orientação jurídica ou fiscal.</p>
          <p><strong>{roadmap.filter((s) => done[s.id]).length} de {roadmap.length}</strong> etapas concluídas</p>
          <ul className="list">
            {roadmap.map((s) => (
              <li key={s.id}>
                <label className="check" style={{ marginBottom: 0 }}>
                  <input type="checkbox" checked={!!done[s.id]} onChange={(e) => setDone({ ...done, [s.id]: e.target.checked })} />
                  <span><span className="muted">{s.area}</span><br /><strong>{s.title}</strong></span>
                </label>
                <p className="muted" style={{ margin: "6px 0 0 26px" }}>{s.detail}</p>
              </li>
            ))}
          </ul>
        </div>
      )}

      {sec === "produtos" && <ProductSection cands={cands} setCands={setCands} />}
      {sec === "marcas" && <BrandSection brands={brands} setBrands={setBrands} />}
      {sec === "contatos" && <ContactSection contacts={contacts} setContacts={setContacts} today={today} />}
    </div>
  );
}

function ProductSection({ cands, setCands }: { cands: Candidate[]; setCands: (c: Candidate[]) => void }) {
  const blank = { name: "", demand: 3, marginPct: "", certRisk: 3, competition: 3, brandRisk: false, supplierReady: false, notes: "" };
  const [f, setF] = useState(blank);
  const ranked = useMemo(
    () => cands.map((c) => ({ c, r: scoreCandidate(c) })).sort((a, b) => b.r.score - a.r.score),
    [cands],
  );

  const add = () => {
    if (!f.name.trim()) return;
    const c: Candidate = {
      id: crypto.randomUUID(), name: f.name.trim(), demand: f.demand,
      marginPct: f.marginPct === "" ? null : Number(f.marginPct), certRisk: f.certRisk, competition: f.competition,
      brandRisk: f.brandRisk, supplierReady: f.supplierReady, notes: f.notes,
    };
    setCands([...cands, c]);
    setF(blank);
  };

  const scale = (v: number, set: (n: number) => void) => (
    <select value={v} onChange={(e) => set(Number(e.target.value))}>
      {[1, 2, 3, 4, 5].map((n) => <option key={n} value={n}>{n}</option>)}
    </select>
  );

  return (
    <div className="grid">
      <div className="card">
        <h2>Avaliar um produto candidato</h2>
        <p className="muted">Dê notas de 1 a 5. Margem vem da Pesquisa de produtos (deixe em branco se ainda não calculou). Pontuação mais alta = melhor candidato.</p>
        <label>Produto<input value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} placeholder="ex.: suporte para celular" /></label>
        <div className="row">
          <label>Demanda (1 a 5)
            {scale(f.demand, (n) => setF({ ...f, demand: n }))}
          </label>
          <label>Margem estimada (%)
            <input type="number" step="0.1" value={f.marginPct} onChange={(e) => setF({ ...f, marginPct: e.target.value })} />
          </label>
          <label>Exigência de certificação (1 a 5)
            {scale(f.certRisk, (n) => setF({ ...f, certRisk: n }))}
          </label>
          <label>Concorrência (1 a 5)
            {scale(f.competition, (n) => setF({ ...f, competition: n }))}
          </label>
        </div>
        <label className="check"><input type="checkbox" checked={f.brandRisk} onChange={(e) => setF({ ...f, brandRisk: e.target.checked })} /> Produto de marca famosa (risco de falsificação)</label>
        <label className="check"><input type="checkbox" checked={f.supplierReady} onChange={(e) => setF({ ...f, supplierReady: e.target.checked })} /> Fornecedor OEM/ODM já cotou e enviou amostra</label>
        <label>Observações<textarea value={f.notes} onChange={(e) => setF({ ...f, notes: e.target.value })} /></label>
        <button className="primary" onClick={add} disabled={!f.name.trim()}>Adicionar candidato</button>
      </div>

      <div className="card">
        <h2>Ranking dos candidatos</h2>
        {ranked.length === 0 && <p className="muted">Nenhum candidato ainda.</p>}
        <ul className="list">
          {ranked.map(({ c, r }) => (
            <li key={c.id}>
              <div style={{ display: "flex", justifyContent: "space-between", gap: 8 }}>
                <strong>{c.name}</strong>
                <span className={r.score >= 60 ? "badge ok" : "badge warn"}>{r.score}/100</span>
              </div>
              <div className="bar"><div style={{ width: `${r.score}%` }} /></div>
              {r.flags.length > 0 && <ul className="muted" style={{ margin: "6px 0 0", paddingLeft: 18 }}>{r.flags.map((x) => <li key={x}>{x}</li>)}</ul>}
              <button className="link" style={{ marginTop: 6 }} onClick={() => setCands(cands.filter((x) => x.id !== c.id))}>remover</button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

function BrandSection({ brands, setBrands }: { brands: string[]; setBrands: (b: string[]) => void }) {
  const [words, setWords] = useState("");
  const ideas = useMemo(() => brandNameIdeas(words.split(/[,;]/).map((w) => w.trim()).filter(Boolean)), [words]);

  return (
    <div className="grid">
      <div className="card">
        <h2>Ideias de nome</h2>
        <p className="muted">Digite palavras ligadas ao produto ou ao estilo da marca, separadas por vírgula. As ideias são só ponto de partida: nenhuma foi checada ainda.</p>
        <label>Palavras-chave<input value={words} onChange={(e) => setWords(e.target.value)} placeholder="ex.: luz, casa, aço" /></label>
        {ideas.length === 0 && <p className="muted">Digite pelo menos uma palavra.</p>}
        <ul className="list">
          {ideas.map((n) => (
            <li key={n} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
              <strong>{n}</strong>
              <span className="actions" style={{ marginTop: 0 }}>
                <a href={`https://www.google.com/search?q=${encodeURIComponent(n + " marca registrada")}`} target="_blank" rel="noreferrer">Google</a>
                <a href="https://busca.inpi.gov.br/pePI/" target="_blank" rel="noreferrer">INPI</a>
                <button onClick={() => !brands.includes(n) && setBrands([...brands, n])} disabled={brands.includes(n)}>{brands.includes(n) ? "salvo" : "salvar"}</button>
              </span>
            </li>
          ))}
        </ul>
      </div>

      <div className="card">
        <h2>Checklist antes de escolher</h2>
        <ul className="list">
          {brandChecks.map((c) => <li key={c}>{c}</li>)}
        </ul>
        <h3>Nomes salvos</h3>
        {brands.length === 0 && <p className="muted">Nenhum nome salvo.</p>}
        <ul className="list">
          {brands.map((n) => (
            <li key={n} style={{ display: "flex", justifyContent: "space-between" }}>
              <strong>{n}</strong>
              <button className="link" onClick={() => setBrands(brands.filter((x) => x !== n))}>remover</button>
            </li>
          ))}
        </ul>
        <p className="muted">Ao escolher um nome, o INPI e um advogado de marcas confirmam se ele pode ser registrado.</p>
      </div>
    </div>
  );
}

function ContactSection({ contacts, setContacts, today }: { contacts: Contact[]; setContacts: (c: Contact[]) => void; today: string }) {
  const [product, setProduct] = useState("");
  const [region, setRegion] = useState("");
  const [f, setF] = useState(newContact(""));
  const due = dueContacts(contacts, today);
  const byStage = countByContactStage(contacts);

  const add = () => {
    if (!f.company.trim() && !f.name.trim()) return;
    setContacts([...contacts, { ...f, id: crypto.randomUUID(), product: f.product || product, region: f.region || region }]);
    setF(newContact(""));
  };
  const setStage = (id: string, stage: ContactStage) => setContacts(contacts.map((c) => (c.id === id ? { ...c, stage } : c)));

  return (
    <div>
      <div className="card" style={{ marginBottom: 16 }}>
        <h2>Onde encontrar representantes e clientes</h2>
        <div className="row">
          <label>Produto<input value={product} onChange={(e) => setProduct(e.target.value)} placeholder="ex.: suporte para celular" /></label>
          <label>Região (cidade ou estado)<input value={region} onChange={(e) => setRegion(e.target.value)} placeholder="ex.: São Paulo" /></label>
        </div>
        <div className="actions">
          {repSearchLinks(product, region).map((l) => (
            <a key={l.label} href={l.url} target="_blank" rel="noreferrer">{l.label}</a>
          ))}
        </div>
        <p className="muted" style={{ marginTop: 10 }}>Os resultados são sites públicos. Antes de contatar, confirme o CNPJ e se a empresa atua no seu segmento. Use o contato só para tratar a proposta.</p>
      </div>

      <div className="grid">
        <div className="card">
          <h2>Cadastrar contato</h2>
          <div className="row">
            <label>Empresa<input value={f.company} onChange={(e) => setF({ ...f, company: e.target.value })} /></label>
            <label>Pessoa de contato<input value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></label>
            <label>Tipo
              <select value={f.kind} onChange={(e) => setF({ ...f, kind: e.target.value as ContactKind })}>
                {(Object.keys(contactKindLabels) as ContactKind[]).map((k) => <option key={k} value={k}>{contactKindLabels[k]}</option>)}
              </select>
            </label>
            <label>Região<input value={f.region} onChange={(e) => setF({ ...f, region: e.target.value })} /></label>
            <label>Telefone<input value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} /></label>
            <label>E-mail<input value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} /></label>
            <label>Próxima ação<input value={f.nextAction} onChange={(e) => setF({ ...f, nextAction: e.target.value })} placeholder="ex.: enviar catálogo" /></label>
            <label>Data da próxima ação<input type="date" value={f.nextDate} onChange={(e) => setF({ ...f, nextDate: e.target.value })} /></label>
          </div>
          <label>Observações<textarea value={f.notes} onChange={(e) => setF({ ...f, notes: e.target.value })} /></label>
          <button className="primary" onClick={add} disabled={!f.company.trim() && !f.name.trim()}>Adicionar contato</button>
        </div>

        <div className="card">
          <h2>Funil de contatos</h2>
          <p><span className="badge warn">{due.length} follow-up(s) vencido(s)</span></p>
          {contactStages.map((s) => (
            <div key={s} style={{ marginBottom: 8 }}>
              <div className="muted" style={{ display: "flex", justifyContent: "space-between" }}><span>{s}</span><span>{byStage[s]}</span></div>
              <div className="bar"><div style={{ width: contacts.length ? `${(byStage[s] / contacts.length) * 100}%` : "0%" }} /></div>
            </div>
          ))}
        </div>
      </div>

      <div className="card" style={{ marginTop: 16 }}>
        <h2>Contatos ({contacts.length})</h2>
        {contacts.length === 0 && <p className="muted">Nenhum contato cadastrado.</p>}
        {contacts.length > 0 && (
          <table className="responsive">
            <thead><tr><td>Empresa / pessoa</td><td>Tipo</td><td>Etapa</td><td>Próxima ação</td><td></td></tr></thead>
            <tbody>
              {contacts.map((c) => {
                const overdue = c.nextDate !== "" && c.nextDate <= today && c.stage !== "fechado" && c.stage !== "descartado";
                return (
                  <tr key={c.id}>
                    <td><strong>{c.company || "(sem empresa)"}</strong><div className="muted">{c.name}{c.region ? ` · ${c.region}` : ""}</div>{c.phone && <div className="muted">{c.phone}</div>}</td>
                    <td>{contactKindLabels[c.kind]}</td>
                    <td>
                      <select value={c.stage} onChange={(e) => setStage(c.id, e.target.value as ContactStage)}>
                        {contactStages.map((s) => <option key={s} value={s}>{s}</option>)}
                      </select>
                    </td>
                    <td>{c.nextAction || "—"}<div className={overdue ? "badge warn" : "muted"}>{brDate(c.nextDate)}</div></td>
                    <td><button className="link" onClick={() => setContacts(contacts.filter((x) => x.id !== c.id))}>remover</button></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
