import { useMemo, useState } from "react";
import {
  missionCosts, packagePrice, eitcResult, breakEvenParticipants,
  type MissionParams, type PackageKey, type Scenario,
} from "./mission";

const brl = (v: number) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

const pkgLabels: Record<PackageKey, string> = {
  completo: "Completo (com passagem)",
  terrestre: "Terrestre (sem passagem)",
  consultoria: "Só consultoria",
};
const scenLabels: Record<Scenario, string> = { economico: "Econômico", base: "Base", alto: "Alto" };

export default function MissionPanel() {
  const [p, setP] = useState<MissionParams>({
    participants: 10,
    scenario: "base",
    feePerParticipant: 5500,
    reservePct: 8,
    fixedCosts: 19000,
  });
  const [pkg, setPkg] = useState<PackageKey>("completo");
  const set = <K extends keyof MissionParams>(k: K, v: MissionParams[K]) => setP((s) => ({ ...s, [k]: v }));

  const price = useMemo(() => packagePrice(p, pkg), [p, pkg]);
  const breakEven = breakEvenParticipants(p.feePerParticipant, p.fixedCosts);

  return (
    <>
      <p className="muted">
        Missão à Feira de Cantão, fase 2 (21 a 30/04/2027). Valores do PDF "Missão EITC à China", com duas correções:
        intérpretes e transporte no cenário econômico usam o limite inferior das faixas. As datas são previstas e ainda não oficiais.
      </p>

      <div className="grid">
        <div className="card">
          <h2>Parâmetros</h2>
          <label>Participantes
            <input type="number" min={1} value={p.participants} onChange={(e) => set("participants", Number(e.target.value))} />
          </label>
          <label>Cenário de custo
            <select value={p.scenario} onChange={(e) => set("scenario", e.target.value as Scenario)}>
              {(Object.keys(scenLabels) as Scenario[]).map((s) => <option key={s} value={s}>{scenLabels[s]}</option>)}
            </select>
          </label>
          <label>Pacote
            <select value={pkg} onChange={(e) => setPkg(e.target.value as PackageKey)}>
              {(Object.keys(pkgLabels) as PackageKey[]).map((k) => <option key={k} value={k}>{pkgLabels[k]}</option>)}
            </select>
          </label>
          <label>Taxa de serviço EITC (R$ por participante)
            <input type="number" value={p.feePerParticipant} onChange={(e) => set("feePerParticipant", Number(e.target.value))} />
          </label>
          <label>Reserva de câmbio (%)
            <input type="number" value={p.reservePct} onChange={(e) => set("reservePct", Number(e.target.value))} />
          </label>
          <label>Custos fixos da EITC (R$)
            <input type="number" value={p.fixedCosts} onChange={(e) => set("fixedCosts", Number(e.target.value))} />
          </label>
        </div>

        <div className="card">
          <h2>Preço sugerido ({pkgLabels[pkg]})</h2>
          <div className="big">{brl(price.total)}</div>
          <table className="responsive">
            <tbody>
              <tr><td>Custo direto</td><td className="v">{brl(price.direct)}</td></tr>
              <tr><td>Reserva de câmbio</td><td className="v">{brl(price.reserve)}</td></tr>
              <tr><td>Taxa EITC</td><td className="v">{brl(price.fee)}</td></tr>
              <tr className="total"><td>Preço ao participante</td><td className="v">{brl(price.total)}</td></tr>
            </tbody>
          </table>
          <p className="muted">Ponto de equilíbrio: {breakEven} participantes. Resultado com {p.participants}: {brl(eitcResult(p.participants, p.feePerParticipant, p.fixedCosts))} (antes de impostos).</p>
        </div>

        <div className="card" style={{ gridColumn: "1 / -1" }}>
          <h2>Custos por item (por participante)</h2>
          <table className="responsive">
            <thead>
              <tr><td>Item</td><td className="v">Econômico</td><td className="v">Base</td><td className="v">Alto</td></tr>
            </thead>
            <tbody>
              {missionCosts.map((i) => (
                <tr key={i.label}>
                  <td>{i.label}</td>
                  <td className="v">{brl(i.economico)}</td>
                  <td className="v">{brl(i.base)}</td>
                  <td className="v">{brl(i.alto)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="card" style={{ gridColumn: "1 / -1" }}>
          <h2>Resultado por número de participantes (pacote escolhido, cenário {scenLabels[p.scenario]})</h2>
          <table className="responsive">
            <thead><tr><td>Participantes</td><td className="v">Taxas EITC</td><td className="v">Custos fixos</td><td className="v">Resultado</td></tr></thead>
            <tbody>
              {[4, 6, 8, 10, 12].map((n) => (
                <tr key={n}>
                  <td>{n}</td>
                  <td className="v">{brl(n * p.feePerParticipant)}</td>
                  <td className="v">{brl(p.fixedCosts)}</td>
                  <td className="v">{brl(eitcResult(n, p.feePerParticipant, p.fixedCosts))}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
