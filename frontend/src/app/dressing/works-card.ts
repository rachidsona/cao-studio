/**
 * La carte « Étagères, niches et cloisons » du panneau d'une Répartition : ce qui divise déjà ses niches — chaque pose
 * d'étagères ou de cloisons, un clic la rouvre dans son outil —, et de quoi en ajouter : « ＋ Étagères », « ＋ Cloisons »
 * (cliquez ensuite la niche) et « Hauteur de niche ». L'outil ouvert ferme la Répartition, comme une étape rouverte.
 */
import type { CadDocument } from "../../document/types";
import { isShelves } from "../../sketcher/partition-history";
import { el } from "../../ui/dom";

export type WorkTool = "shelves" | "cloisons" | "niche";

export interface WorksHost {
  doc(): CadDocument;
  sketch: string;
  /** Its step opened in its tool. */
  open(step: string): void;
  /** That tool started on its niches. */
  start(tool: WorkTool): void;
}

const BUTTON = "h-8 border border-gray-300 px-2 text-xs font-medium hover:bg-gray-100 dark:border-gray-600 dark:hover:bg-gray-800";

export function worksCard(host: WorksHost): HTMLElement {
  const sketch = host.doc().features.find((f) => f.id === host.sketch);
  const steps = sketch?.type === "sketch" ? (sketch.offsets ?? []).filter(isShelves) : [];
  const rows = steps.map((r) => {
    const n = r.step.input.count;
    const word = r.step.input.vertical ? "cloison" : "étagère";
    const b = el("button", { type: "button", class: `${BUTTON} w-full text-left`, "data-work-step": r.id, title: "Rouvrir dans son outil pour la régler" }, `${r.name} — ${n} ${word}${n > 1 ? "s" : ""}`);
    b.addEventListener("click", () => host.open(r.id));
    return b;
  });
  const add = (tool: WorkTool, text: string, title: string) => {
    const b = el("button", { type: "button", class: `${BUTTON} flex-1`, "data-work-add": tool, title }, text);
    b.addEventListener("click", () => host.start(tool));
    return b;
  };
  return el(
    "div",
    { class: "space-y-1.5", "data-works": String(steps.length) },
    ...(rows.length ? rows : [el("p", { class: "text-2xs text-gray-500" }, "Aucune étagère ni cloison posée : ajoutez-en, puis cliquez la niche.")]),
    el(
      "div",
      { class: "flex flex-wrap gap-1" },
      add("shelves", "＋ Étagères", "Des étagères dans une niche : cliquez-la ensuite"),
      add("cloisons", "＋ Cloisons", "Des cloisons dans une niche : cliquez-la ensuite"),
      add("niche", "Hauteur de niche", "La hauteur d'une niche : cliquez-la ensuite"),
    ),
  );
}
