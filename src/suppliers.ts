// Modelo de fornecedor e checklist de verificação antes de fechar pedido.

export type SupplierType = "fabricante" | "trading" | "intermediario" | "desconhecido";
export type SupplierStatus = "prospectado" | "cotado" | "amostra" | "aprovado" | "bloqueado";
export type Incoterm = "EXW" | "FOB" | "CIF" | "DDP" | "outro";
export type PaymentTerm = "T/T" | "L/C" | "Alibaba Trade Assurance" | "outro";

export interface Quote {
  date: string;          // AAAA-MM-DD
  unitPriceUsd: number;
  moq: number;           // pedido mínimo em unidades
  incoterm: Incoterm;
  leadTimeDays: number;  // prazo de produção
  notes: string;
}

export interface Supplier {
  id: string;
  legalName: string;     // razão social / nome jurídico em chinês e inglês
  tradeName: string;     // nome comercial
  type: SupplierType;
  city: string;
  province: string;
  website: string;
  contactName: string;
  contactChannel: string; // WeChat / WhatsApp / e-mail
  status: SupplierStatus;
  products: string;
  certifications: string; // ex.: CE, RoHS, EMC, UN38.3
  paymentTerms: PaymentTerm[];
  warrantyMonths: number;
  quotes: Quote[];
  checklist: Record<ChecklistKey, boolean>;
  notes: string;
  history: HistoryEntry[];
}

export interface HistoryEntry {
  date: string; // AAAA-MM-DD
  note: string;
}

export const checklistItems = [
  { key: "licenseChecked", label: "Licença comercial conferida (nome e CNPJ/USCC batem com o contrato)" },
  { key: "factoryVisited", label: "Fábrica visitada ou auditada por terceiro (vídeo ao vivo conta, com prova)" },
  { key: "samplesReceived", label: "Amostra recebida e testada" },
  { key: "certificatesVerified", label: "Certificados conferidos no site do órgão certificador" },
  { key: "batteryTestReport", label: "Relatório de teste de bateria (UN38.3) recebido, se houver bateria" },
  { key: "contractSigned", label: "Contrato ou pedido com especificações técnicas assinado" },
  { key: "qualityClause", label: "Cláusula de inspeção de qualidade e de defeito no contrato" },
  { key: "warrantyClause", label: "Cláusula de garantia e reposição de peças no contrato" },
] as const;

export type ChecklistKey = (typeof checklistItems)[number]["key"];

export function emptyChecklist(): Record<ChecklistKey, boolean> {
  return Object.fromEntries(checklistItems.map((i) => [i.key, false])) as Record<ChecklistKey, boolean>;
}

export function newSupplier(id: string): Supplier {
  return {
    id,
    legalName: "",
    tradeName: "",
    type: "desconhecido",
    city: "",
    province: "",
    website: "",
    contactName: "",
    contactChannel: "",
    status: "prospectado",
    products: "",
    certifications: "",
    paymentTerms: [],
    warrantyMonths: 12,
    quotes: [],
    checklist: emptyChecklist(),
    notes: "",
    history: [],
  };
}

/** Itens do checklist ainda pendentes. Usado para bloquear "aprovado" sem verificação mínima. */
export function pendingChecks(s: Supplier): string[] {
  return checklistItems.filter((i) => !s.checklist[i.key]).map((i) => i.label);
}

/** Um fornecedor só pode ir a "aprovado" se as verificações básicas estiverem marcadas. */
export const minimumForApproval: ChecklistKey[] = ["licenseChecked", "factoryVisited", "certificatesVerified", "contractSigned"];

export function canApprove(s: Supplier): boolean {
  return minimumForApproval.every((k) => s.checklist[k]);
}
