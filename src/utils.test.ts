import { describe, it, expect } from "vitest";
import { toCsv, matchesQuery, importBackup, STORAGE_PREFIX } from "./utils";

describe("utilitários", () => {
  it("CSV escapa ponto e vírgula, aspas e quebras de linha", () => {
    const csv = toCsv(["a", "b"], [["x;y", 'diz "oi"'], ["linha\nnova", 3]]);
    expect(csv.split("\n")[0]).toBe("a;b");
    expect(csv).toContain('"x;y";"diz ""oi"""');
  });

  it("busca ignora acento e maiúsculas", () => {
    expect(matchesQuery("SÃO", ["São Paulo"])).toBe(true);
    expect(matchesQuery("sao", ["São Paulo"])).toBe(true);
    expect(matchesQuery("rio", ["São Paulo"])).toBe(false);
    expect(matchesQuery("", ["x"])).toBe(true);
  });

  it("importa backup válido e recusa arquivo de outro sistema", () => {
    expect(() => importBackup('{"app":"outro","data":{}}')).toThrow();
    const store: Record<string, string> = {};
    (globalThis as any).localStorage = { setItem: (k: string, v: string) => { store[k] = v; } };
    const n = importBackup(JSON.stringify({ app: "import-china-calc", data: { [STORAGE_PREFIX + "x"]: [1], other: 2 } }));
    expect(n).toBe(1);
    expect(JSON.parse(store[STORAGE_PREFIX + "x"])).toEqual([1]);
  });
});
