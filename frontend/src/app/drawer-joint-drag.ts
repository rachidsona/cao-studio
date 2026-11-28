/**
 * Tirer le joint entre deux façades de tiroirs : une façade de tiroir seule sélectionnée (d'un caisson en Répartition
 * ou d'un meuble) a une poignée ⇕ sur le joint sous elle (sur celui au-dessus pour la plus basse). On la tire dans la
 * vue : les deux façades autour se partagent la différence, les autres restent ; la hauteur s'affiche en direct, le pas
 * est de 1 mm (Maj : 10 mm). Le document ne change qu'au lâcher, une annulation (document/front-joints.ts).
 */
import * as THREE from "three";
import { CSS2DObject } from "three/examples/jsm/renderers/CSS2DRenderer.js";
import { drawersOf, withJointMoved } from "../document/front-joints";
import { bodyOrigin } from "../document/operations";
import { featureOfBody } from "../document/types";
import { formatLength } from "../measurements/units";
import type { Viewport } from "../viewport/viewport";
import type { Editor } from "./editor";

export function bindDrawerJointDrag(viewport: Viewport, editor: Editor): void {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "cad-shelf-handle";
  button.title = "Tirer pour changer la hauteur des deux façades autour de ce joint (Maj : pas de 1 cm)";
  button.style.pointerEvents = "auto";
  button.dataset.drawerJoint = "";
  button.textContent = "⇕";
  const handle = new CSS2DObject(button);
  handle.visible = false;
  viewport.scene.add(handle);
  let target: { feature: string; index: number; at: THREE.Vector3; z: number } | null = null;

  /** The box of a body as drawn (turned with its cabinet). */
  const boxOf = (bodyId: string): THREE.Box3 | null => {
    const mesh = viewport.modelBodies.find((b) => b.bodyId === bodyId);
    if (!mesh) return null;
    const box = new THREE.Box3();
    for (let i = 0; i < mesh.vertices.length; i += 3) box.expandByPoint(new THREE.Vector3(mesh.vertices[i], mesh.vertices[i + 1], mesh.vertices[i + 2]));
    return box;
  };

  const selected = viewport.onSelectionChange;
  viewport.onSelectionChange = (selection) => {
    selected(selection);
    target = null;
    handle.visible = false;
    if (selection.bodies.length !== 1 || viewport.inSketch) return;
    const body = bodyOrigin(editor.doc, selection.bodies[0] as string);
    const d = drawersOf(editor.doc, featureOfBody(body));
    const k = d?.bodies.indexOf(body) ?? -1;
    if (!d || k < 0 || d.fronts.length < 2) return;
    // The joint under it; the lowest front's, over it.
    const index = k < d.fronts.length - 1 ? k : k - 1;
    const z = (d.fronts[index]![0] + d.fronts[index + 1]![1]) / 2;
    const box = boxOf(selection.bodies[0] as string);
    if (!box) return;
    const middle = box.getCenter(new THREE.Vector3());
    target = { feature: d.feature, index, at: new THREE.Vector3(middle.x, middle.y, z), z };
    handle.position.copy(target.at);
    handle.visible = true;
  };

  button.addEventListener("pointerdown", (event) => {
    if (!target) return;
    event.preventDefault();
    event.stopPropagation();
    button.setPointerCapture(event.pointerId);
    const held = target;
    const d = drawersOf(editor.doc, held.feature)!;
    // Dragged on the vertical plane through the joint that faces the camera.
    const facing = new THREE.Vector3();
    viewport.camera.getWorldDirection(facing);
    facing.z = 0;
    if (facing.lengthSq() < 1e-6) facing.set(0, 1, 0);
    const plane = new THREE.Plane().setFromNormalAndCoplanarPoint(facing.normalize(), held.at);
    let z = held.z;
    const move = (e: PointerEvent) => {
      const { origin, direction } = viewport.rayFromEvent(e);
      const hit = new THREE.Ray(new THREE.Vector3(...origin), new THREE.Vector3(...direction)).intersectPlane(plane, new THREE.Vector3());
      if (!hit) return;
      const step = e.shiftKey ? 10 : 1;
      z = Math.round(hit.z / step) * step;
      handle.position.set(held.at.x, held.at.y, z);
      // The two fronts around the joint, as they will be.
      const h1 = d.fronts[held.index]![1] - d.fronts[held.index]![0] - (z - held.z);
      const h2 = d.fronts[held.index + 1]![1] - d.fronts[held.index + 1]![0] + (z - held.z);
      button.textContent = `${formatLength(h1, editor.unit)} / ${formatLength(h2, editor.unit)}`;
    };
    const up = () => {
      button.removeEventListener("pointermove", move);
      button.removeEventListener("pointerup", up);
      button.removeEventListener("pointercancel", up);
      button.textContent = "⇕";
      if (Math.abs(z - held.z) < 0.5) return void handle.position.copy(held.at);
      const made = withJointMoved(editor.doc, held.feature, held.index, z);
      if (typeof made === "string") {
        editor.notify(made, "error");
        return void handle.position.copy(held.at);
      }
      target = null;
      handle.visible = false;
      void editor.change(made);
    };
    button.addEventListener("pointermove", move);
    button.addEventListener("pointerup", up);
    button.addEventListener("pointercancel", up);
  });
}
