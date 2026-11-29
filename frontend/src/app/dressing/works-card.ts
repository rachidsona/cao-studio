/**
 * Les cartes « Étagères » et « Cloisons » du panneau d'une Répartition, toujours là : chaque pose, son nombre réglé sur
 * place ou ôtée (✕), et une pose de plus dans la niche choisie — sans ouvrir leur outil, la Répartition refaite à chaque
 * réglage, une annulation chacun (document/niche-divide.ts).
 */
import { withDivisionCount, withDivisionRemoved, withNicheDivided } from "../../document/niche-divide";
import type { CadDocument, DisplayUnit } from "../../document/types";
import { formatLength } from "../../measurements/units";
import { isPartition, isShelves, leafNiches } from "../../sketcher/partition-history";
import { el } from "../../ui/dom";

export interface WorksHost {
  doc(): CadDocument;
  unit(): DisplayUnit;
  sketch: string;
  /** The document made, stored as one undo step (`success` said); a string: why it could not be. */
  apply(doc: CadDocument | string, success: string): void;
}

const FIELD = "h-8 min-w-0 border border-gray-300 bg-white px-1.5 text-xs dark:border-gray-600 dark:bg-gray-900";
const BUTTON = "h-8 shrink-0 border border-gray-300 px-2 text-xs font-medium hover:bg-gray-100 dark:border-gray-600 dark:hover:bg-gray-800";
const COUNTS = [1, 2, 3, 4, 5, 6, 7, 8];

const countSelect = (now: number, label: string, change: (n: number) => void) => {
  const s = el("select", { class: `${FIELD} w-16`, "aria-label": label }, ...COUNTS.map((n) => el("option", { value: String(n), selected: n === now }, String(n))));
  s.addEventListener("change", () => change(Number(s.value)));
  return s;
};

/** The two cards, by their title: what each has, and one more in a niche. */
export function divisionCards(host: WorksHost): [string, HTMLElement][] {
  const doc = host.doc();
  const g = doc.features.find((f) => f.id === host.sketch);
  if (g?.type !== "sketch") return [];
  const partition = (g.offsets ?? []).find(isPartition)?.id;
  if (!partition) return [];
  const unit = host.unit();
  // The niches no shelf nor cloison divides yet, left to right, top to bottom.
  const niches = leafNiches(g).filter((n) => n.partition === partition).sort((a, b) => a.box.x0 - b.box.x0 || b.box.y0 - a.box.y0);
  const card = (vertical: boolean): HTMLElement => {
    const [one, many] = vertical ? ["cloison", "Cloisons"] : ["étagère", "Étagères"];
    const rows = (g.offsets ?? []).filter(isShelves).filter((r) => !!r.step.input.vertical === vertical).map((r) => {
      const remove = el("button", { type: "button", class: `${BUTTON} w-8 px-0`, "aria-label": `Ôter « ${r.name} »`, title: `Ôter « ${r.name} »` }, "✕");
      remove.addEventListener("click", () => host.apply(withDivisionRemoved(host.doc(), host.sketch, r.id), `« ${r.name} » ôtées.`));
      const count = countSelect(r.step.input.count, `Nombre de ${many.toLowerCase()} de « ${r.name} »`, (n) => host.apply(withDivisionCount(host.doc(), host.sketch, r.id, n), `« ${r.name} » : ${n} ${one}${n > 1 ? "s" : ""}.`));
      return el("div", { class: "flex items-center gap-1", "data-division": r.id }, el("span", { class: "min-w-0 flex-1 truncate" }, r.name), count, remove);
    });
    const where = el("select", { class: `${FIELD} flex-1`, "aria-label": `Niche où poser des ${many.toLowerCase()}` }, ...niches.map((n, i) => el("option", { value: String(i) }, `Niche ${i + 1} — ${formatLength(n.box.x1 - n.box.x0, unit)} × ${formatLength(n.box.y1 - n.box.y0, unit)}`)));
    let count = 1;
    const add = el("button", { type: "button", class: BUTTON, "data-division-add": vertical ? "cloisons" : "shelves", disabled: !niches.length }, "Ajouter");
    add.addEventListener("click", () => {
      const n = niches[Number(where.value)];
      if (n) host.apply(withNicheDivided(host.doc(), host.sketch, partition, n.path, count, vertical), `${count} ${one}${count > 1 ? "s" : ""} dans la niche ${Number(where.value) + 1}.`);
    });
    return el(
      "div",
      { class: "space-y-1.5", "data-divisions": vertical ? "cloisons" : "shelves" },
      ...(rows.length ? rows : [el("p", { class: "text-2xs text-gray-500" }, `Aucune ${one} posée.`)]),
      el("div", { class: "flex items-center gap-1" }, where, countSelect(count, `Nombre de ${many.toLowerCase()} à poser`, (n) => (count = n)), add),
    );
  };
  return [["Étagères", card(false)], ["Cloisons", card(true)]];
}
