/** Mes meubles aussi dans l'onglet de leur sorte : un bas dans « Bas », une colonne dans « Colonnes », après ceux du catalogue. */
import { afterEach, describe, expect, it, vi } from "vitest";
import { familyModels } from "../../frontend/src/app/kitchen/kitchen-catalog-view";
import { customEntry } from "../../frontend/src/document/kitchen-catalog";

const own = (kind: "base" | "tall", name: string, height: number) => {
  const e = customEntry({ kind, name, width: 600, height, depth: 580, plinth: 150, layout: "none", shelves: 0 });
  if (typeof e === "string") throw new Error(e);
  return e;
};

afterEach(() => vi.unstubAllGlobals());

describe("Mes meubles dans les onglets", () => {
  it("une colonne à soi dans « Colonnes », un bas à soi dans « Bas », ni l'un ni l'autre ailleurs", () => {
    const list = [own("tall", "Colonne fours", 2200), own("base", "Mon bas", 870)];
    vi.stubGlobal("localStorage", { getItem: () => JSON.stringify(list), setItem: () => undefined });
    const names = (family: "base" | "tall" | "wall") => familyModels(family).map((g) => g[0]!.name);
    expect(names("tall").at(-1)).toBe("Colonne fours");
    expect(names("base").at(-1)).toBe("Mon bas");
    expect(names("wall")).not.toContain("Mon bas");
    expect(names("base")).not.toContain("Colonne fours");
  });
});
