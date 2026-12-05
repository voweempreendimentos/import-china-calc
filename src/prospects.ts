// Prospecção de clientes: leads, etapas do funil, follow-ups e controle de consentimento (LGPD).

export type LeadStage = "novo" | "contatado" | "qualificado" | "proposta" | "ganho" | "perdido";
export type Consent = "pendente" | "autorizado" | "opt-out";

export interface Interaction {
  date: string; // AAAA-MM-DD
  channel: "whatsapp" | "email" | "ligacao" | "reuniao" | "outro";
  note: string;
}

export interface Lead {
  id: string;
  name: string;
  company: string;
  segment: string;   // ex.: e-commerce, loja física, indústria
  city: string;
  state: string;
  phone: string;
  email: string;
  source: string;    // onde a lead foi obtida
  consent: Consent;
  stage: LeadStage;
  nextAction: string;
  nextDate: string;  // AAAA-MM-DD, "" se não houver
  interactions: Interaction[];
  notes: string;
}

export const stages: { key: LeadStage; label: string }[] = [
  { key: "novo", label: "Novo" },
  { key: "contatado", label: "Contatado" },
  { key: "qualificado", label: "Qualificado" },
  { key: "proposta", label: "Proposta" },
  { key: "ganho", label: "Ganho" },
  { key: "perdido", label: "Perdido" },
];

export function newLead(id: string): Lead {
  return {
    id, name: "", company: "", segment: "", city: "", state: "", phone: "", email: "",
    source: "", consent: "pendente", stage: "novo", nextAction: "", nextDate: "", interactions: [], notes: "",
  };
}

/** Só pode haver contato ativo se a pessoa não pediu para sair. */
export function canContact(l: Lead): boolean {
  return l.consent !== "opt-out";
}

/** Follow-ups vencidos ou para hoje. Lead perdido/ganho não entra. */
export function dueFollowUps(leads: Lead[], today: string): Lead[] {
  return leads.filter((l) => l.nextDate && l.nextDate <= today && l.stage !== "ganho" && l.stage !== "perdido");
}

export function countByStage(leads: Lead[]): Record<LeadStage, number> {
  const base = Object.fromEntries(stages.map((s) => [s.key, 0])) as Record<LeadStage, number>;
  for (const l of leads) base[l.stage] += 1;
  return base;
}

/** Taxa de conversão: ganhos sobre todos os leads que já saíram de "novo". */
export function conversionPct(leads: Lead[]): number | null {
  const decided = leads.filter((l) => l.stage !== "novo");
  if (decided.length === 0) return null;
  const won = leads.filter((l) => l.stage === "ganho").length;
  return (won / decided.length) * 100;
}

/** Importa linhas no formato: nome;empresa;segmento;cidade;UF;telefone;email;origem */
export function parseLeadLines(text: string): Lead[] {
  return text
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line, i) => {
      const [name = "", company = "", segment = "", city = "", state = "", phone = "", email = "", source = ""] =
        line.split(";").map((s) => s.trim());
      return { ...newLead(`import-${Date.now()}-${i}`), name, company, segment, city, state, phone, email, source };
    });
}
