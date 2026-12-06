import { describe, it, expect } from "vitest";
import { newLead, canContact, dueFollowUps, countByStage, conversionPct, parseLeadLines, companySearchLinks } from "./prospects";

describe("prospecção", () => {
  it("opt-out bloqueia contato", () => {
    const l = { ...newLead("1"), consent: "opt-out" as const };
    expect(canContact(l)).toBe(false);
    expect(canContact({ ...l, consent: "pendente" })).toBe(true);
  });

  it("follow-up vencido ignora ganho e perdido", () => {
    const leads = [
      { ...newLead("a"), nextDate: "2026-12-01", stage: "contatado" as const },
      { ...newLead("b"), nextDate: "2026-12-01", stage: "ganho" as const },
      { ...newLead("c"), nextDate: "2026-12-20", stage: "novo" as const },
    ];
    expect(dueFollowUps(leads, "2026-12-05").map((l) => l.id)).toEqual(["a"]);
  });

  it("conversão sobre leads já trabalhados", () => {
    const leads = [
      { ...newLead("a"), stage: "ganho" as const },
      { ...newLead("b"), stage: "perdido" as const },
      { ...newLead("c"), stage: "novo" as const },
    ];
    expect(conversionPct(leads)).toBe(50);
    expect(countByStage(leads).novo).toBe(1);
  });

  it("importa linhas separadas por ponto e vírgula", () => {
    const [l] = parseLeadLines("Ana;Loja X;Varejo;Curitiba;PR;41999999999;ana@x.com;Feira");
    expect(l.name).toBe("Ana");
    expect(l.state).toBe("PR");
    expect(l.source).toBe("Feira");
  });

  it("novo lead começa como 'não sabemos' e sem CNPJ", () => {
    const l = newLead("x");
    expect(l.profile).toBe("nao_sabe");
    expect(l.cnpj).toBe("");
  });

  it("gera links de busca codificados para produto e cidade", () => {
    const links = companySearchLinks("scooter elétrica", "São Paulo");
    expect(links.length).toBe(5);
    expect(links[0].url).toContain(encodeURIComponent("importadora de scooter elétrica São Paulo"));
    expect(companySearchLinks("  ", "SP")).toEqual([]);
  });
});
