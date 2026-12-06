import { useMemo, useState } from "react";
import { radarCategories, radarItems, radarSources, googleSearchUrl, type RadarItem } from "./radar";
import { alibabaSearchUrl } from "./research";

export default function RadarPanel({ onAnalyze }: { onAnalyze: (item: RadarItem) => void }) {
  const [cat, setCat] = useState("");
  const [q, setQ] = useState("");

  const items = useMemo(() => {
    const term = q.trim().toLowerCase();
    return radarItems.filter((i) =>
      (!cat || i.category === cat) && (!term || i.name.toLowerCase().includes(term)));
  }, [cat, q]);

  return (
    <div>
      <div className="card" style={{ marginBottom: 16 }}>
        <h2 style={{ marginTop: 0 }}>Radar de produtos</h2>
        <p className="muted" style={{ marginTop: 0 }}>
          Lista manual com sinais de tendência de rankings de plataforma e buscas (2025 e 2026).
          <strong> Não são dados de vendas</strong> e não são atualizados sozinhos: a maioria das fontes são blogs de vendedores.
          Confirme o ranking atual nas páginas oficiais de cada plataforma antes de decidir.
        </p>
        <div className="row">
          <label>Categoria
            <select value={cat} onChange={(e) => setCat(e.target.value)}>
              <option value="">Todas</option>
              {radarCategories.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </label>
          <label>Buscar
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="ex.: fone" />
          </label>
        </div>
      </div>

      <div className="grid">
        {items.map((i) => (
          <div className="card" key={i.id}>
            <div className="muted">{i.category}</div>
            <h3 style={{ margin: "4px 0 8px" }}>{i.name}</h3>
            <p style={{ margin: "0 0 8px" }}>{i.notes}</p>
            <p className="muted" style={{ margin: "0 0 8px" }}>
              <strong>Certificação:</strong> {i.certification}
            </p>
            {i.brandRisk && <p style={{ color: "#b42318", margin: "0 0 8px" }}>⚠ Risco de marca ou falsificação</p>}
            <div style={{ marginBottom: 8 }}>
              <strong>Fontes:</strong>
              <ul style={{ margin: "4px 0 0", paddingLeft: 18 }}>
                {i.sources.map((s) => {
                  const src = radarSources[s];
                  return (
                    <li key={s}>
                      <a href={src.url} target="_blank" rel="noreferrer">{src.label}</a>
                      <span className="muted"> · {src.note}</span>
                    </li>
                  );
                })}
              </ul>
            </div>
            <div className="actions">
              <a href={googleSearchUrl(i.name)} target="_blank" rel="noreferrer">Buscar no Google</a>
              <a href={alibabaSearchUrl(i.name)} target="_blank" rel="noreferrer">Buscar no Alibaba</a>
              <button onClick={() => onAnalyze(i)}>Analisar custo</button>
            </div>
          </div>
        ))}
      </div>
      {items.length === 0 && <p className="muted">Nenhum item com esse filtro.</p>}
    </div>
  );
}
