/**
 * « Alertes » du Plan de dressing : cochée, chaque niche à revoir — rangée hors de portée de main, ou d'une tringle trop
 * longue — est encadrée en ambre sur le meuble, dans la 3D (document/dressing-alerts.ts). La vue seulement ; le cadre
 * suit chaque changement. Pourquoi : « Rangement en hauteur » et le contrôle avant fabrication le disent.
 */
import { dressingAlerts, type NicheAlert } from "../../document/dressing-alerts";
import { findFeature } from "../../document/operations";
import type { SketchFeature } from "../../document/types";
import { frameOf } from "../../sketcher/frame";
import { leafNiches } from "../../sketcher/partition-history";
import { el } from "../../ui/dom";
import { JoineryView } from "../../viewport/joinery-view";
import type { Viewport } from "../../viewport/viewport";
import type { Editor } from "../editor";

let on = false;
let context: { viewport: Viewport; editor: Editor; views: JoineryView[]; alerts: NicheAlert[] } | null = null;
const same = (a: readonly number[], b: readonly number[]) => a.length === b.length && a.every((v, i) => v === b[i]);

function draw(): void {
  if (!context) return;
  for (const v of context.views) v.dispose();
  context.views = [];
  context.alerts = on ? dressingAlerts(context.editor.doc) : [];
  const bySketch = new Map<string, NicheAlert[]>();
  for (const a of context.alerts) bySketch.set(a.sketch, [...(bySketch.get(a.sketch) ?? []), a]);
  for (const [id, alerts] of bySketch) {
    const sketch = findFeature(context.editor.doc, id) as SketchFeature | undefined;
    if (!sketch) continue;
    const leaves = leafNiches(sketch).filter((n) => alerts.some((a) => a.partition === n.partition && same(a.path, n.path)));
    const view = new JoineryView(context.viewport.scene);
    view.show(frameOf(sketch), leaves[0]?.depth || 1, leaves.map(({ box }) => ({ box, state: "alert" as const })), []);
    context.views.push(view);
  }
  context.viewport.invalidate();
}

/** The box « Alertes », with how many there are when shown. */
export function alertsToggle(): HTMLElement {
  const box = el("input", { type: "checkbox", checked: on, "aria-label": "Alertes en couleur", "data-dressing-alerts": "" });
  const count = el("span", { "data-dressing-alerts-count": "" }, on && context ? ` (${context.alerts.length})` : "");
  box.addEventListener("change", () => {
    on = box.checked;
    box.blur();
    draw();
    count.textContent = on && context ? ` (${context.alerts.length})` : "";
    if (on && context && !context.alerts.length) context.editor.notify("Aucune niche à revoir : rien hors de portée, aucune tringle trop longue.", "success");
  });
  return el("label", { class: "flex items-center gap-1 text-2xs text-gray-500 dark:text-gray-400", title: "Cochée : les niches à revoir (hors de portée de main, tringle trop longue) sont encadrées en ambre dans la 3D." }, box, "Alertes", count);
}

/** Draws the frames again after each change, while « Alertes » is ticked. */
export function bindAlertsView(viewport: Viewport, editor: Editor): void {
  context = { viewport, editor, views: [], alerts: [] };
  editor.afterRender(() => {
    if (on) draw();
  });
}
