/**
 * « Espaces gardés » de la carte « Place libre » d'un linéaire : chaque place laissée vide, sa largeur tapée, « Supprimer »
 * pour la refermer ; en bas, « Plan dessus » y fait passer le plan de travail et la crédence comme sur un meuble.
 */
import type { DisplayUnit, KitchenRunItem } from "../../document/types";
import { isSpace, itemEntry, rowOf } from "../../features/kitchen-run-items";
import { fromDisplay, parseNumber, toDisplay, trim, UNIT_LABELS } from "../../measurements/units";
import { el } from "../../ui/dom";

const SMALL = "h-7 shrink-0 border border-gray-300 px-2 font-medium hover:bg-gray-100 disabled:opacity-40 dark:border-gray-600 dark:hover:bg-gray-800";
const FIELD = "h-7 w-full min-w-0 border border-gray-300 bg-white px-2 text-right font-mono text-xs focus:border-sky-500 focus:outline-none aria-invalid:border-red-500 dark:border-gray-600 dark:bg-gray-900";

export function spaceRows(items: KitchenRunItem[], unit: DisplayUnit, change: (items: KitchenRunItem[]) => void): HTMLElement | null {
  const spaces = items.filter((i) => isSpace(i) && !i.furnished);
  if (!spaces.length) return null;
  const rows = spaces.map((item) => {
    const row = rowOf(itemEntry(item));
    const same = items.filter((i) => rowOf(itemEntry(i)) === row);
    const input = el("input", { type: "text", inputmode: "decimal", class: FIELD, value: trim(toDisplay(item.width, unit), 4), "aria-label": `Espace libre (${UNIT_LABELS[unit]})`, "data-space-width": item.id });
    input.addEventListener("keydown", (event) => event.stopPropagation());
    input.addEventListener("change", () => {
      const parsed = parseNumber(input.value);
      const mm = parsed === null ? NaN : Math.round(fromDisplay(parsed, unit) * 10) / 10;
      if (mm >= 1 && mm <= 6000) change(items.map((i) => (i.id === item.id ? { ...i, width: mm } : i)));
      else input.setAttribute("aria-invalid", "true");
    });
    const out = el("button", { type: "button", class: SMALL, "data-space-remove": item.id, title: "Les meubles d'après se resserrent" }, "Supprimer");
    out.addEventListener("click", () => change(items.filter((i) => i.id !== item.id)));
    // Low only: the worktop and the splashback over it, as over a unit (a dishwasher to come, a seat).
    let topped: HTMLElement | null = null;
    if (row !== "wall") {
      const box = el("input", { type: "checkbox", checked: !!item.topped, "data-space-topped": item.id, "aria-label": "Plan de travail et crédence dessus" });
      box.addEventListener("change", () => change(items.map((i) => (i.id !== item.id ? i : box.checked ? { ...i, topped: true as const } : (({ topped: _, ...rest }) => rest)(i)))));
      topped = el("label", { class: "flex shrink-0 items-center gap-1 text-2xs", title: "Le plan de travail et la crédence passent au-dessus de cette place, comme sur un meuble" }, box, "Plan dessus");
    }
    return el("div", { class: "flex items-center gap-1" }, el("span", { class: "flex-1" }, `${row === "wall" ? "En haut" : "En bas"}, ${((b) => (b ? `après « ${itemEntry(b).name} »` : "au début"))(same.slice(0, same.indexOf(item)).reverse().find((i) => !isSpace(i)))}`), topped, input, out);
  });
  return el("div", { class: "space-y-1 border-t border-gray-200 pt-1.5 dark:border-gray-700", "data-spaces": String(spaces.length) }, el("p", { class: "font-medium" }, "Espaces gardés"), el("p", { class: "text-2xs text-gray-500 dark:text-gray-400" }, "Les places laissées vides : un meuble supprimé, glissé sur la bande ou poussé dans la 3D. Côte à côte, elles ne font qu'une ; un meuble ajouté s'y met s'il y tient. « Supprimer » referme la place : les meubles d'après se rapprochent. En bas, « Plan dessus » y fait passer le plan de travail et la crédence."), ...rows);
}
