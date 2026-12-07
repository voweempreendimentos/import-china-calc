import { useMemo, useState } from "react";
import { radarCategories, radarItems, mercadoLivreSalesUrl, shopeeSalesUrl, type RadarItem } from "./radar";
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
          Lista de categorias com pontos de certificação e risco de marca.
          <strong> Este painel não tem dados de vendas.</strong> Para ver o que vende, use os links de
          <em> mais vendidos</em> do Mercado Livre e da Shopee em cada item e confira os números na própria plataforma.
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
            <div className="actions">
              <a href={mercadoLivreSalesUrl(i.name)} target="_blank" rel="noreferrer">Mais vendidos no Mercado Livre</a>
              <a href={shopeeSalesUrl(i.name)} target="_blank" rel="noreferrer">Mais vendidos na Shopee</a>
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
