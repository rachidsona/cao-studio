/**
 * Le schéma du Plan de dressing et la 3D se montrent la même zone : survoler une zone du schéma éclaire sa
 * Répartition (et ses surmeubles) dans la 3D ; survoler un panneau d'une zone dans la 3D cerne sa zone sur le schéma.
 */
import { bodyOrigin, findFeature } from "../../document/operations";
import { planOf } from "../../document/plan-layout";
import { featureOfBody, type CadDocument } from "../../document/types";
import type { Viewport } from "../../viewport/viewport";
import type { Editor } from "../editor";

const GLOW = "drop-shadow(0 0 4px rgb(14 165 233))";

/** The sketches a zone is made of: its Répartition, and the surmeubles over it. */
function zoneSketches(doc: CadDocument, zone: string): string[] {
  const plan = planOf(doc)?.dressingPlan;
  return [plan?.made?.[zone], plan?.tops?.[zone]].filter((id): id is string => !!id);
}

/** The zone of the dressing plan a body is a piece of, or null. */
function zoneOfBody(doc: CadDocument, body: string): string | null {
  const f = findFeature(doc, featureOfBody(bodyOrigin(doc, body)));
  const sketch = f && "sketch" in f && typeof f.sketch === "string" ? f.sketch : f?.type === "sketch" ? f.id : undefined;
  const plan = planOf(doc)?.dressingPlan;
  if (!sketch || !plan) return null;
  for (const [zone, id] of [...Object.entries(plan.made ?? {}), ...Object.entries(plan.tops ?? {})]) if (id === sketch) return zone;
  return null;
}

export function bindPlanHover(root: HTMLElement, viewport: Viewport, editor: Editor): void {
  // From the schema to the 3D.
  let lit = false;
  root.addEventListener("pointerover", (event) => {
    const zone = event.target instanceof Element ? event.target.closest<SVGElement>("[data-zone-shape]")?.dataset.zoneShape : undefined;
    const sketches = zone ? zoneSketches(editor.doc, zone) : [];
    const bodies = sketches.length ? viewport.displayedBodies.filter((id) => sketches.includes((findFeature(editor.doc, featureOfBody(bodyOrigin(editor.doc, id))) as { sketch?: string } | undefined)?.sketch ?? "")) : [];
    if (!bodies.length && !lit) return;
    viewport.setHoverHighlight(bodies.length ? { bodies } : null);
    lit = bodies.length > 0;
  });

  // From the 3D to the schema.
  let ringed: SVGElement[] = [];
  let frame = 0;
  const ring = (zone: string | null) => {
    for (const n of ringed) n.style.filter = "";
    ringed = zone ? [...root.querySelectorAll<SVGElement>(`[data-zone-shape="${CSS.escape(zone)}"]`)] : [];
    for (const n of ringed) n.style.filter = GLOW;
  };
  const canvas = viewport.renderer.domElement;
  canvas.addEventListener("pointermove", (event) => {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(() => {
      if (!root.querySelector("[data-zone-shape]")) return ring(null);
      const target = event.buttons === 0 ? viewport.hoverTargetForTool(event) : null;
      // A zone is often met by its sketch, drawn on the front of its panels: that sketch is the zone's.
      ring(target ? zoneOfBody(editor.doc, target.id) : null);
    });
  });
  canvas.addEventListener("pointerleave", () => (cancelAnimationFrame(frame), ring(null)));
}
