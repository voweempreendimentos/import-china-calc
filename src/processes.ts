// Módulo de processos de importação: um processo = um lote de um fornecedor, do pedido ao estoque.

export const processStages = [
  { key: "pedido", label: "Pedido confirmado" },
  { key: "producao", label: "Em produção" },
  { key: "pagamento", label: "Pagamento feito" },
  { key: "embarque", label: "Embarcado na China" },
  { key: "transito", label: "Em trânsito" },
  { key: "chegada", label: "Chegou ao porto/aeroporto" },
  { key: "di", label: "DI registrada" },
  { key: "desembaracado", label: "Desembaraçado" },
  { key: "entregue", label: "Entregue ao depósito" },
  { key: "estoque", label: "Em estoque" },
] as const;

export type StageKey = (typeof processStages)[number]["key"];

export const requiredDocs = [
  { key: "invoice", label: "Commercial invoice" },
  { key: "packingList", label: "Packing list" },
  { key: "transportDoc", label: "Conhecimento de transporte (B/L ou AWB)" },
  { key: "di", label: "Declaração de Importação (DI)" },
  { key: "nfEntrada", label: "Nota fiscal de entrada" },
  { key: "certificates", label: "Certificados exigidos pelo produto" },
] as const;
export type DocKey = (typeof requiredDocs)[number]["key"];

export interface StageDate {
  stage: StageKey;
  date: string; // AAAA-MM-DD
}

export interface ImportProcess {
  id: string;
  reference: string;      // código interno do lote
  supplier: string;
  product: string;
  ncm: string;            // "a confirmar" enquanto não validado pelo despachante
  ncmConfirmed: boolean;
  quantity: number;
  unitFobUsd: number;
  estimatedLandedTotalBrl: number; // da calculadora
  actualLandedTotalBrl: number;    // preenchido ao fechar os custos reais
  currentStage: StageKey;
  stageDates: StageDate[];
  docs: Record<DocKey, boolean>;
  delivered: number;      // unidades que chegaram ao estoque
  sold: number;           // unidades já vendidas, para o estoque restante
  notes: string;
}

export function newProcess(id: string): ImportProcess {
  return {
    id, reference: "", supplier: "", product: "", ncm: "a confirmar", ncmConfirmed: false,
    quantity: 0, unitFobUsd: 0, estimatedLandedTotalBrl: 0, actualLandedTotalBrl: 0,
    currentStage: "pedido", stageDates: [], docs: Object.fromEntries(requiredDocs.map((d) => [d.key, false])) as Record<DocKey, boolean>,
    delivered: 0, sold: 0, notes: "",
  };
}

export function stageIndex(stage: StageKey): number {
  return processStages.findIndex((s) => s.key === stage);
}

/** Avança para a próxima etapa e registra a data. Não pula etapas. */
export function advance(p: ImportProcess, date: string): ImportProcess {
  const i = stageIndex(p.currentStage);
  if (i >= processStages.length - 1) return p;
  const next = processStages[i + 1].key;
  return { ...p, currentStage: next, stageDates: [...p.stageDates, { stage: next, date }] };
}

/** Etapa anterior é desfeita apenas se o usuário corrigir um erro. */
export function revert(p: ImportProcess): ImportProcess {
  const i = stageIndex(p.currentStage);
  if (i <= 0) return p;
  const prev = processStages[i - 1].key;
  return { ...p, currentStage: prev, stageDates: p.stageDates.filter((d) => d.stage !== p.currentStage) };
}

/** Documentos que faltam para a etapa atual em diante. DI e nota de entrada só são exigidas a partir do desembaraço. */
export function missingDocs(p: ImportProcess): string[] {
  const idx = stageIndex(p.currentStage);
  const needDi = idx >= stageIndex("di");
  const needNf = idx >= stageIndex("desembaracado");
  return requiredDocs
    .filter((d) => {
      if (d.key === "di") return needDi && !p.docs.di;
      if (d.key === "nfEntrada") return needNf && !p.docs.nfEntrada;
      return !p.docs[d.key];
    })
    .map((d) => d.label);
}

export function daysInCurrentStage(p: ImportProcess, today: string): number | null {
  const entry = p.stageDates.find((d) => d.stage === p.currentStage);
  if (!entry) return null;
  const ms = Date.parse(today) - Date.parse(entry.date);
  return Math.floor(ms / 86400000);
}

export function inStock(p: ImportProcess, soldFromFunnel = 0): number {
  return Math.max(0, p.delivered - p.sold - soldFromFunnel);
}

export function costVariancePct(p: ImportProcess): number | null {
  if (p.estimatedLandedTotalBrl <= 0 || p.actualLandedTotalBrl <= 0) return null;
  return ((p.actualLandedTotalBrl - p.estimatedLandedTotalBrl) / p.estimatedLandedTotalBrl) * 100;
}
