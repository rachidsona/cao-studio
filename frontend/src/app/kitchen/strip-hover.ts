/**
 * La bande et la 3D se montrent le même meuble : survoler un meuble de la bande du linéaire ouvert éclaire son caisson
 * et ses façades dans la 3D (un caisson en Répartition : ses panneaux, portes et tiroirs) ; survoler un caisson du linéaire dans la 3D cerne son meuble sur la bande.
 */
import { kitchenPlanIn } from "../../document/kitchen-floor";
import { pieceItemOf, runCabinets } from "../../document/kitchen-plan-add";
import { bodyOrigin, findFeature } from "../../document/operations";
import { featureOfBody } from "../../document/types";
import type { Viewport } from "../../viewport/viewport";
import { cabinetBodies } from "../cabinet-drag";
import type { Editor } from "../editor";
import { kitchenRunOpen } from "./kitchen-plan-tool";

const GLOW = "drop-shadow(0 0 6px rgb(14 165 233))";

export function bindStripHover(root: HTMLElement, viewport: Viewport, editor: Editor): void {
  // From the strip to the 3D: the bodies of the unit under the pointer, lit as a hover.
  let lit = false;
  root.addEventListener("pointerover", (event) => {
    const node = event.target instanceof Element ? event.target.closest<SVGElement>("[data-run-strip] [data-item], [data-run-strip] [data-held], [data-run-strip] [data-unit-name], [data-run-strip] [data-cap-name]") : null;
    const item = node?.dataset.item ?? node?.dataset.held;
    const open = kitchenRunOpen();
    // A corner unit (its panel, its door) or a casquette caisson: the cabinet the plan made of that name, and its fronts.
    const named = node?.dataset.unitName ?? node?.dataset.capName;
    const cabinet = named && open ? (kitchenPlanIn(editor.doc, open.plan)?.made?.[open.run] ?? []).find((id) => findFeature(editor.doc, id)?.type === "cabinet" && findFeature(editor.doc, id)?.name === named) : undefined;
    // A corner in L, made board by board (« … — côté »): all its boards, of each run.
    const boards = named && open ? Object.values(kitchenPlanIn(editor.doc, open.plan)?.made ?? {}).flat().filter((id) => findFeature(editor.doc, id)?.name.startsWith(`${named} — `)) : [];
    const cabinets = item && open ? runCabinets(editor.doc, open.plan, open.run).filter((c) => c.item === item) : [];
    // A caisson in Répartition: its panels, doors and drawers, made on its sketch.
    const sketch = item && open ? kitchenPlanIn(editor.doc, open.plan)?.runs?.[open.run]?.find((i) => i.id === item)?.furnished : undefined;
    const held = sketch ? viewport.displayedBodies.filter((id) => (findFeature(editor.doc, featureOfBody(bodyOrigin(editor.doc, id))) as { sketch?: string } | undefined)?.sketch === sketch) : [];
    const bodies = [...cabinets.flatMap((c) => cabinetBodies(editor.doc, viewport.displayedBodies, c.cabinet)), ...held, ...(cabinet ? cabinetBodies(editor.doc, viewport.displayedBodies, cabinet) : []), ...viewport.displayedBodies.filter((id) => boards.includes(featureOfBody(bodyOrigin(editor.doc, id))))];
    if (!bodies.length && !lit) return;
    viewport.setHoverHighlight(bodies.length ? { bodies } : null);
    lit = bodies.length > 0;
  });

  // From the 3D to the strip: the unit of the body under the pointer, ringed on the strip of its run.
  let ringed: SVGElement | null = null;
  let frame = 0;
  const ring = (node: SVGElement | null) => {
    if (node === ringed) return;
    if (ringed) ringed.style.filter = "";
    if (node) node.style.filter = GLOW;
    ringed = node;
  };
  const canvas = viewport.renderer.domElement;
  canvas.addEventListener("pointermove", (event) => {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(() => {
      const open = kitchenRunOpen();
      const target = open && event.buttons === 0 ? viewport.hoverTargetForTool(event) : null;
      // A caisson in Répartition is often met by its sketch, drawn on the front of its panels: that sketch is the piece.
      const feature = target ? (target.kind === "body" ? featureOfBody(bodyOrigin(editor.doc, target.id)) : target.id) : null;
      const owner = feature ? pieceItemOf(editor.doc, feature) : null;
      const strip = owner && owner.plan === open?.plan ? root.querySelector(`[data-run-strip="${CSS.escape(owner.run)}"]`) : null;
      // A corner unit or a casquette caisson: by the name of its cabinet.
      const f = feature ? findFeature(editor.doc, feature) : undefined;
      const name = (f?.type === "fronts" ? findFeature(editor.doc, f.cabinet) : f)?.name.split(" — ")[0];
      ring((owner?.item ? strip?.querySelector<SVGElement>(`[data-item="${CSS.escape(owner.item)}"], [data-held="${CSS.escape(owner.item)}"]`) : null) ?? (name && strip ? strip.querySelector<SVGElement>(`[data-unit-name="${CSS.escape(name)}"], [data-cap-name="${CSS.escape(name)}"]`) : null) ?? null);
    });
  });
  canvas.addEventListener("pointerleave", () => (cancelAnimationFrame(frame), ring(null)));
}
