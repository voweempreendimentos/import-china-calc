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

import { fillTemplate, whatsappUrl, migrateRepContacts, messageTemplates } from "./prospects";

describe("WhatsApp e mensagens", () => {
  it("monta o link com DDI 55 e mensagem codificada", () => {
    expect(whatsappUrl("(11) 99999-9999", "Oi ação")).toBe("https://wa.me/5511999999999?text=Oi%20a%C3%A7%C3%A3o");
  });
  it("não repete o 55 quando já vem com código do país", () => {
    expect(whatsappUrl("+55 11 99999-9999", "x")?.startsWith("https://wa.me/5511999999999")).toBe(true);
  });
  it("sem telefone válido retorna null", () => {
    expect(whatsappUrl("123", "x")).toBeNull();
  });
  it("preenche o modelo e usa saudação sem nome", () => {
    const t = messageTemplates[0].text;
    const msg = fillTemplate(t, { nome: "", empresa: "Loja X", produto: "suporte", remetente: "Gabriel" });
    expect(msg.startsWith("Olá, tudo bem")).toBe(true);
    expect(msg).toContain("suporte");
    expect(msg).toContain("Loja X");
    expect(msg).not.toContain("{");
  });
  it("saudação com nome", () => {
    expect(fillTemplate("{saudacao}!", { nome: "Ana", empresa: "", produto: "", remetente: "" })).toBe("Olá, Ana!");
  });
  it("migra contatos antigos para leads com etapa equivalente", () => {
    const [l] = migrateRepContacts([{ id: "1", name: "Ana", company: "Dist", kind: "distribuidor", region: "SP", product: "suporte", phone: "11999999999", email: "", stage: "negociando", nextAction: "ligar", nextDate: "2026-01-02", notes: "" }]);
    expect(l.profile).toBe("representante");
    expect(l.stage).toBe("proposta");
    expect(l.city).toBe("SP");
    expect(l.productInterest).toBe("suporte");
    expect(l.consent).toBe("pendente");
  });
});
