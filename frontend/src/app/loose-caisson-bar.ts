/**
 * La barre du bas pour un caisson en Répartition seul (« Caisson — … » qu'aucun plan ne tient : une casquette faite
 * caisson, un caisson isolé et aménagé) : « Cacher », « Isoler », « ✕ Supprimer », à côté de son nom et de ses cotes
 * (app/drivers-3d.ts). Les caissons d'un plan et les caissons simples ont la leur (app/cabinet-drag.ts).
 */
import { bodyOrigin, deleteFeatures, findFeature, setHidden } from "../document/operations";
import { featureOfBody } from "../document/types";
import type { Viewport } from "../viewport/viewport";
import { cabinetBar } from "./cabinet-bar";
import type { Editor } from "./editor";
import { selectedLoose } from "./kitchen/held-drag";
import { elementOf, isolateElements } from "./zone-view";

export function bindLooseBar(root: HTMLElement, viewport: Viewport, editor: Editor): void {
  const bar = cabinetBar(viewport);
  const grip = (text: string, title: string, go: () => void) => {
    const g = document.createElement("span");
    g.className = "cad-measure cad-grip";
    g.textContent = text;
    g.title = title;
    g.setAttribute("aria-label", title);
    g.style.pointerEvents = "auto";
    g.style.cursor = "pointer";
    g.addEventListener("pointerdown", (event) => event.stopPropagation());
    g.addEventListener("click", (event) => (event.stopPropagation(), go()));
    return g;
  };
  // After the bar of the plan's caissons (it empties its grips when it has none): its own grips.
  editor.afterRender(() => {
    const loose = root.dataset.tool || root.dataset.mode !== "model" ? null : selectedLoose(editor.doc, editor.picked.selection.bodies);
    if (!loose) return;
    const bodies = () => viewport.displayedBodies.filter((b) => (findFeature(editor.doc, featureOfBody(bodyOrigin(editor.doc, b))) as { sketch?: string } | undefined)?.sketch === loose.id);
    const panels = () => editor.doc.features.filter((f) => (f.type === "extrude" || f.type === "niche") && f.sketch === loose.id).map((f) => f.id);
    bar.grips.replaceChildren(
      grip("Cacher", "Cacher le caisson ; le navigateur (œil) ou « Tout montrer » le remontre", () => void editor.change(setHidden(editor.doc, [...new Set(bodies().map((b) => bodyOrigin(editor.doc, b)))], true))),
      grip("Isoler", "Ne montrer que ce caisson ; « Tout montrer » rend le reste", () => isolateElements(new Set(bodies().map((b) => elementOf(editor.doc, b))), loose.name)),
      grip("✕ Supprimer", "Supprimer le caisson, ses panneaux, ses portes et son esquisse", () => void editor.change(deleteFeatures(editor.doc, [...panels(), loose.id]).next)),
    );
    bar.refresh();
  });
}
