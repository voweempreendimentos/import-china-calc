// Utilidades: exportação CSV, backup completo, busca e impressão.

export function toCsv(headers: string[], rows: (string | number | null)[][]): string {
  const esc = (v: string | number | null) => {
    const s = v === null || v === undefined ? "" : String(v);
    return /[";\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  return [headers, ...rows].map((r) => r.map(esc).join(";")).join("\n");
}

export function downloadFile(name: string, content: string, mime = "text/csv;charset=utf-8") {
  // BOM para o Excel abrir acentos corretamente
  const blob = new Blob(["﻿" + content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export const STORAGE_PREFIX = "import-calc-";

/** Lê todas as chaves do sistema em um objeto único. */
export function exportBackup(): string {
  const data: Record<string, unknown> = {};
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && k.startsWith(STORAGE_PREFIX)) {
        const raw = localStorage.getItem(k);
        data[k] = raw === null ? null : JSON.parse(raw);
      }
    }
  } catch { /* armazenamento indisponível */ }
  return JSON.stringify({ app: "import-china-calc", version: 1, exportedAt: new Date().toISOString(), data }, null, 2);
}

/** Restaura um backup. Retorna quantas chaves foram gravadas. Lança erro se o arquivo não for válido. */
export function importBackup(text: string): number {
  const parsed = JSON.parse(text) as { app?: string; data?: Record<string, unknown> };
  if (parsed.app !== "import-china-calc" || !parsed.data || typeof parsed.data !== "object") {
    throw new Error("Arquivo de backup inválido");
  }
  let n = 0;
  for (const [k, v] of Object.entries(parsed.data)) {
    if (!k.startsWith(STORAGE_PREFIX)) continue;
    localStorage.setItem(k, JSON.stringify(v));
    n++;
  }
  return n;
}

/** Busca simples, sem acento e sem diferença de maiúsculas, em qualquer campo de texto. */
export function matchesQuery(query: string, fields: (string | number | null | undefined)[]): boolean {
  const norm = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
  const q = norm(query.trim());
  if (!q) return true;
  return fields.some((f) => f !== null && f !== undefined && norm(String(f)).includes(q));
}
