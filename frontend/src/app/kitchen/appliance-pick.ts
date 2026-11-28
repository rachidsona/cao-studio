/**
 * « Mettre sur un autre meuble… » au clic droit d'un appareil : on clique ensuite le meuble de son mur où le mettre
 * (Échap : on n'en fait rien) ; document/appliance-swap.ts fait le reste, en une annulation.
 */
import { withApplianceOn } from "../../document/appliance-swap";
import { bodyOrigin, findFeature } from "../../document/operations";
import { featureOfBody } from "../../document/types";
import type { Viewport } from "../../viewport/viewport";
import type { Editor } from "../editor";

export function applianceMenuItem(editor: Editor, viewport: Viewport, bodyId: string): [string, () => void] | null {
  const appliance = featureOfBody(bodyOrigin(editor.doc, bodyId));
  const f = findFeature(editor.doc, appliance);
  if (f?.type !== "appliance") return null;
  return [`Mettre « ${f.name} » sur un autre meuble…`, () => {
    editor.notify(`Cliquez le meuble où mettre « ${f.name} » (Échap : annuler).`, "info");
    const canvas = viewport.renderer.domElement;
    let down: [number, number] | null = null;
    const stop = () => {
      canvas.removeEventListener("pointerdown", press, true);
      canvas.removeEventListener("pointerup", release, true);
      document.removeEventListener("keydown", key, true);
    };
    const press = (event: PointerEvent) => void (down = event.button === 0 ? [event.clientX, event.clientY] : null);
    const release = (event: PointerEvent) => {
      if (!down || Math.hypot(event.clientX - down[0], event.clientY - down[1]) > 5) return;
      const hit = viewport.pickFace(event);
      if (!hit) return;
      event.stopPropagation();
      stop();
      const made = withApplianceOn(editor.doc, appliance, featureOfBody(bodyOrigin(editor.doc, hit.bodyId)));
      if (typeof made === "string") return editor.notify(made, "info");
      void editor.change(made).then(() => editor.notify(`« ${f.name} » mis sur ce meuble.`, "success"));
    };
    const key = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      stop();
      editor.notify("Appareil laissé où il était.", "info");
    };
    canvas.addEventListener("pointerdown", press, true);
    canvas.addEventListener("pointerup", release, true);
    document.addEventListener("keydown", key, true);
  }];
}
