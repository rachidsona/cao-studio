/**
 * « Penderie » and « Tiroirs » worked in the 3D view, as Étagères (joinery-3d.ts): click one niche of a Répartition —
 * or several (a click on a chosen one releases it) — set the rod or the drawers, see the parts in orange, OK. Each
 * niche gets its own feature (« Penderie 1 », « Tiroirs 1 »), which follows the niche when the Répartition or its
 * divisions change; one OK is one undo step. « Porte sur niches » makes one door over all the niches chosen. « Accessoire »
 * puts a bought accessory of the catalogue (features/accessory-parts.ts) in each niche chosen. The tool stays to equip other niches until Échap. The parts are in
 * features/niche-parts.ts. Un équipement posé qu'on modifie est enregistré à chaque réglage, sans attendre OK (ui/live-store.ts).
 */
import type { SketchGeometry } from "../../document/sketch";
import type { CadDocument, DisplayUnit, NicheFeature, SketchFeature, Vec3 } from "../../document/types";
import { uniqueId } from "../../document/operations";
import { GLASS_FRAME, GLASS_KINDS, PROFILE_FINISHES, styleChange, type DoorStyle } from "../../features/glass-door";
import { accessoryModel, partBounds } from "../../features/accessory-parts";
import { DECOR_LABELS } from "../../features/door-decor";
import { decorRows } from "../../sketcher/partition-door-style";
import { nicheGeometry, nicheParts, nicheProblem, worldBox, type NicheGeometry } from "../../features/niche-parts";
import { formatLength, fromDisplay, parseNumber, toDisplay, trim, UNIT_LABELS } from "../../measurements/units";
import type { Vec2 } from "../../sketcher/edit";
import { leafNiches } from "../../sketcher/partition-history";
import type { NicheBox } from "../../sketcher/shelves";
import { chosenHardware } from "../../document/hardware-catalog";
import { el } from "../../ui/dom";
import { panelHeader } from "../../ui/panel-close";
import { placePanel } from "../../ui/dock";
import { liveStore } from "../../ui/live-store";
import { accessoryResult, accessoryRows } from "./accessory-rows";

export type NicheFill = Exclude<NicheFeature["fill"], "doors" | "back">;
type Chosen = { partition: string; path: number[]; box: NicheBox };
type Settings = Omit<NicheFeature, "id" | "type" | "name" | "sketch" | "partition" | "niche" | "fill">;
/** A door set aside by « Autre porte », made with the others at OK: its niches, its values, one door per niche or not. */
type Pending = { niches: Chosen[]; settings: Settings; split: boolean };

export interface NicheToolHost {
  doc(): CadDocument;
  /** The sketch holding the Répartition. */
  sketchId(): string;
  container(): HTMLElement;
  unit(): DisplayUnit;
  /** Adds these features (or replaces the one changed) as one undo step; false when it was refused. */
  apply(features: NicheFeature[], success: string): boolean;
  /** The document as it becomes (equipment taken out), one undo step. */
  replace(doc: CadDocument, success: string): void;
  changed(): void;
  closed(): void;
  notify(message: string, kind?: "info" | "success" | "error"): void;
}

/** Kept for the session: the last values (mm). */
const LAST: Settings = { diameter: 25, drop: 60, drawers: 3, gap: 3, bottomGap: 3, betweenGap: 3, sideGap: 3, thickness: 18, handles: true, accessory: { model: "cutlery", lift: 0 } };

/** What « Supprimer » takes out, as the button says it. */
const REMOVE: Record<NicheFill, string> = { rod: "la penderie", door: "la porte", accessory: "l'accessoire", drawers: "les tiroirs" };

const WORDS: Record<NicheFill, { title: string; one: string; help: string }> = {
  rod: { title: "Penderie", one: "penderie", help: "Une tringle Ø25 d'un côté à l'autre de la niche, à mi-profondeur, sur deux supports ; elle compte au devis (au mètre) mais pas au débit. Pour une double penderie, divisez d'abord la niche par une étagère." },
  door: { title: "Porte sur niches", one: "porte", help: "Une porte sur les niches choisies : celles qui forment un rectangle (sans autre niche au milieu) en partagent une, les autres ont chacune la leur — jamais de refus ; « Une porte par niche » donne la sienne à chacune. « Autre porte » met de côté la porte réglée (en orange) pour en choisir une autre, avec ses propres réglages ; OK les pose toutes en une étape. Charnières à gauche, à droite, en haut (elle s'ouvre vers le haut, sur une paire de compas) ou en bas (abattant). En applique, elle couvre la moitié des panneaux autour (le panneau entier au bord du meuble), comme la porte d'une case — sur une étagère ou une cloison, « Sur une étagère » la fait aussi la recouvrir entière ou s'arrêter au ras ; encastrée, elle est dans les niches, au nu des panneaux, un jeu tout autour." },
  accessory: { title: "Accessoire", one: "accessoire", help: "Un accessoire acheté, posé dans la niche : il la suit, va au devis à son prix indicatif et reste hors du débit (sauf la tablette coulissante, débitée, avec sa paire de coulisses). Chaque modèle demande une largeur et une profondeur de niche : l'outil dit ce qui manque. Les cotes sont des repères du commerce, la fiche du fabricant fait foi. Dans la vue 3D, un clic sur l'accessoire le sort (glissé, pivoté ou descendu), un second le rentre. Dans un meuble de cuisine : clic droit sur le meuble, « Accessoire intérieur… » (il est isolé et aménagé d'abord)." },
  drawers: { title: "Tiroirs", one: "tiroirs", help: "Façades encastrées dans la niche (au nu des panneaux), ou en applique devant eux (elles couvrent la moitié des panneaux autour) ; chacune avec son caisson sur coulisses. Pour des tiroirs sous une penderie, divisez d'abord la niche par une étagère." },
};

const FIELD =
  "h-8 w-full min-w-0 border border-gray-300 bg-white px-2 text-xs focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-500/30 aria-invalid:border-red-500 dark:border-gray-600 dark:bg-gray-900";
const ROW = "grid grid-cols-[7rem_1fr] items-center gap-1.5";

const same = (a: NicheBox, b: NicheBox) => (["x0", "y0", "x1", "y1"] as const).every((k) => Math.abs(a[k] - b[k]) < 1e-6);

export class NicheTool {
  private fill: NicheFill;
  private settings: Settings;
  /** The niches chosen: their partition and path, and their box (sketch coordinates). */
  private niches: Chosen[] = [];
  /** Doors: one per niche chosen, rather than one over those that make a rectangle. */
  private split = false;
  /** Doors set aside by « Autre porte », made at OK with the one being set. */
  private pending: Pending[] = [];
  private done = false;
  /** The equipment changed: each setting stored as soon as it settles. */
  private readonly live = liveStore();
  private readonly panel: HTMLElement;

  /** `editing`: the equipment to change (its niche is chosen, its values come back). */
  constructor(
    private readonly host: NicheToolHost,
    fill: NicheFill,
    private readonly editing: NicheFeature | null = null,
  ) {
    this.fill = editing && editing.fill !== "doors" && editing.fill !== "back" ? editing.fill : fill;
    const { id: _id, type: _type, name: _name, sketch: _sketch, partition: _partition, niche: _niche, fill: _fill, ...rest } = editing ?? ({} as NicheFeature);
    // Older drawers had one gap all round.
    this.settings = editing ? { ...rest, sideGap: rest.sideGap ?? rest.gap, betweenGap: rest.betweenGap ?? rest.gap, bottomGap: rest.bottomGap ?? rest.gap } : { ...LAST };
    this.panel = el("div", {
      class:
        "absolute top-2 right-2 z-30 w-64 space-y-2 border border-gray-200 bg-white/95 p-2.5 text-xs shadow-xl backdrop-blur " +
        "max-sm:top-auto max-sm:right-2 max-sm:bottom-2 max-sm:left-2 max-sm:w-auto dark:border-gray-700 dark:bg-gray-900/95",
      role: "dialog",
      "aria-label": WORDS[this.fill].title,
    });
    this.panel.addEventListener("pointerdown", (event) => event.stopPropagation());
    placePanel(host.container(), this.panel);
  }

  private sketch(): SketchFeature | undefined {
    const f = this.host.doc().features.find((x) => x.id === this.host.sketchId());
    return f?.type === "sketch" ? f : undefined;
  }

  private geometry(): SketchGeometry | null {
    return this.sketch() ?? null;
  }

  start(): void {
    if (this.editing) {
      const n = nicheGeometry(this.editing, this.sketch());
      if (typeof n === "string") this.host.notify(`${this.editing.name} : ${n}`, "error");
      else {
        const leaves = leafNiches(this.geometry()!);
        const box = (path: number[]) => leaves.find((l) => l.partition === this.editing!.partition && l.path.join(".") === path.join("."))?.box ?? n.box;
        this.niches = [this.editing.niche, ...(this.editing.span ?? [])].map((path) => ({ partition: this.editing!.partition, path, box: box(path) }));
      }
    }
    this.live.reset(this.liveKey());
    this.recompute();
  }

  private liveKey = () => JSON.stringify([this.fill, this.settings, this.niches.map((n) => n.path), this.split]);

  /** The document changed under the tool (undo, redo): the niches chosen may be gone. */
  sync(): void {
    if (!this.editing) [this.niches, this.pending] = [[], []];
    this.recompute();
  }

  /** A click in a niche (its centre, sketch coordinates): chooses it, or releases it. */
  click(p: Vec2): void {
    if (this.editing && this.fill !== "door") return this.host.notify(`On change ${this.editing.name} ; terminez pour équiper d'autres niches.`, "info");
    const g = this.geometry();
    const leaf = g ? leafNiches(g).find((n) => p[0] > n.box.x0 && p[0] < n.box.x1 && p[1] > n.box.y0 && p[1] < n.box.y1) : undefined;
    if (!leaf) return this.host.notify("Cliquez dans une niche de la répartition.", "info");
    // A niche of a door set aside: taken back from it.
    const kept = this.pending.find((d) => d.niches.some((n) => same(n.box, leaf.box)));
    if (kept) {
      kept.niches = kept.niches.filter((n) => !same(n.box, leaf.box));
      this.pending = this.pending.filter((d) => d.niches.length > 0);
      this.host.notify("Niche retirée de la porte mise de côté.", "info");
      return this.recompute();
    }
    const at = this.niches.findIndex((n) => same(n.box, leaf.box));
    if (at >= 0) this.niches.splice(at, 1);
    else this.niches.push({ partition: leaf.partition, path: leaf.path, box: leaf.box });
    this.recompute();
  }

  chosen(): NicheBox[] {
    return [...this.pending.flatMap((d) => d.niches), ...this.niches].map((n) => n.box);
  }

  /**
   * The doors the niches chosen make: those that form a rectangle together (no other niche inside it) share one, the
   * others have each their own — never refused for its shape. Changing a door: the one, as chosen.
   */
  private doorGroups(niches: Chosen[] = this.niches, split = this.split, settings = this.settings): Chosen[][] {
    const groups = [...niches].sort((a, b) => a.box.y1 - b.box.y1 || a.box.x0 - b.box.x0).map((n) => [n]);
    if (split) return groups;
    if (this.editing) return niches.length ? [niches] : [];
    const sketch = this.sketch();
    const fits = (group: Chosen[]) => group.every((g) => g.partition === group[0]!.partition) && typeof nicheGeometry(this.feature(group[0]!, "preview", "", group, settings), sketch) !== "string";
    // Merged two by two while the union is still one rectangle.
    for (let merged = true; merged; ) {
      merged = false;
      for (let i = 0; i < groups.length && !merged; i++) {
        for (let j = i + 1; j < groups.length && !merged; j++) {
          const union = [...groups[i]!, ...groups[j]!];
          if (fits(union)) {
            groups.splice(j, 1);
            groups[i] = union;
            merged = true;
          }
        }
      }
    }
    return groups;
  }

  /** The feature this tool would make for a niche chosen (a door: over the niches of its group). */
  private feature(n: { partition: string; path: number[] }, id: string, name: string, group: readonly { path: number[] }[] = this.niches, settings: Settings = this.settings): NicheFeature {
    const { span: _span, accessory, inner, ...all } = settings as Settings & { span?: number[][] };
    // A door and drawers have a style (and their glass when glazed), only an accessory its model.
    const { style: _style, frameWidth: _w, frameDepth: _d, glass: _g, profile: _p, pitch: _pitch, grooves: _grooves, ...rest } = all;
    const { glass: _glass, profile: _profile, ...unglazed } = all;
    // Drawers only may be « à l'anglaise ».
    const drawers = { ...(all.style === "glass" ? all : unglazed), ...(inner ? { inner: true, mount: "inset" as const } : {}) };
    const values = this.fill === "door" ? all : this.fill === "drawers" ? drawers : this.fill === "accessory" ? { ...rest, accessory: { ...(accessory ?? LAST.accessory!) } } : rest;
    const span = this.fill === "door" ? group.filter((o) => o.path.join(".") !== n.path.join(".")).map((o) => [...o.path]) : [];
    return { id, type: "niche", name, sketch: this.host.sketchId(), partition: n.partition, niche: [...n.path], fill: this.fill, ...values, ...(span.length ? { span } : {}) };
  }

  /** Each niche chosen with its geometry, or why it cannot be equipped. */
  private checked(): { niche: Chosen; geometry: NicheGeometry | null; problem: string | null; group?: Chosen[] }[] {
    const sketch = this.sketch();
    if (this.fill === "door") {
      return this.doorGroups().map((group) => {
        const first = group[0]!;
        const geometry = nicheGeometry(this.feature(first, "preview", "", group), sketch);
        if (typeof geometry === "string") return { niche: first, geometry: null, problem: geometry, group };
        return { niche: first, geometry, problem: nicheProblem({ fill: "door", ...this.settings }, geometry), group };
      });
    }
    return this.niches.map((niche) => {
      const geometry = nicheGeometry({ partition: niche.partition, niche: niche.path, fill: this.fill, mount: this.settings.mount, cover: this.settings.cover }, sketch);
      if (typeof geometry === "string") return { niche, geometry: null, problem: geometry };
      return { niche, geometry, problem: nicheProblem({ fill: this.fill, ...this.settings }, geometry) };
    });
  }

  /** The tops of the bottoms of the drawers that equip this niche, above its bottom, from the top drawer (mm). */
  private drawersIn(niche: Chosen | undefined): number[] {
    if (!niche) return [];
    const drawers = this.host.doc().features.find((f): f is NicheFeature => f.type === "niche" && f.fill === "drawers" && f.sketch === this.host.sketchId() && f.partition === niche.partition && f.niche.join(".") === niche.path.join("."));
    const n = drawers && nicheGeometry(drawers, this.sketch());
    if (!drawers || !n || typeof n === "string") return [];
    return nicheParts(drawers, n).filter((p) => p.name.endsWith("— fond")).map((p) => p.to[1] - niche.box.y0);
  }

  /** The parts OK would make, as boxes of the world (the rod by its square): the orange preview. */
  solids(): [Vec3, Vec3][] {
    const parts = (f: NicheFeature, geometry: NicheGeometry | string | null) => (!geometry || typeof geometry === "string" ? [] : nicheParts(f, geometry).map((part) => worldBox(geometry, partBounds(part))));
    const aside = this.pending.flatMap((d) => this.doorGroups(d.niches, d.split, d.settings).map((g) => this.feature(g[0]!, "preview", "", g, d.settings)));
    return [...aside.flatMap((f) => parts(f, nicheGeometry(f, this.sketch()))), ...this.checked().flatMap(({ niche, geometry, problem, group }) => (problem ? [] : parts(this.feature(niche, "preview", "", group), geometry)))];
  }

  // ---- panel ------------------------------------------------------------------------

  private recompute(): void {
    if (!this.editing) Object.assign(LAST, this.settings);
    this.draw();
    this.host.changed();
    if (this.editing && !this.done && this.niches.length && !this.checked().some((c) => c.problem)) this.live.schedule(this.liveKey(), () => this.confirm());
  }

  private draw(): void {
    if (this.done) return;
    const active = document.activeElement;
    if (active instanceof HTMLInputElement && this.panel.contains(active)) return;
    const unit = this.host.unit();
    const words = WORDS[this.fill];
    const number = (label: string, mm: number, set: (mm: number) => void, allowZero = false): HTMLElement => {
      const input = el("input", { type: "text", inputmode: "decimal", class: `${FIELD} text-right font-mono`, value: trim(toDisplay(mm, unit), 4), "aria-label": `${label} (${UNIT_LABELS[unit]})` });
      const apply = () => {
        const parsed = parseNumber(input.value);
        const ok = parsed !== null && (allowZero ? parsed >= 0 : parsed > 0);
        input.setAttribute("aria-invalid", String(!ok));
        if (ok) set(fromDisplay(parsed, unit));
      };
      input.addEventListener("change", apply);
      input.addEventListener("keydown", (event) => {
        event.stopPropagation();
        if (event.key === "Enter") {
          apply();
          input.blur();
        }
      });
      return el("label", { class: ROW }, `${label} (${UNIT_LABELS[unit]})`, input);
    };
    const kind = el(
      "select",
      { class: FIELD, "aria-label": "Équipement", disabled: !!this.editing || this.pending.length > 0 },
      el("option", { value: "rod", selected: this.fill === "rod" }, "Penderie (tringle)"),
      el("option", { value: "drawers", selected: this.fill === "drawers" }, "Tiroirs"),
      el("option", { value: "door", selected: this.fill === "door" }, "Porte sur niches"),
      el("option", { value: "accessory", selected: this.fill === "accessory" }, "Accessoire intérieur"),
    );
    kind.addEventListener("change", () => {
      this.fill = kind.value as NicheFill;
      this.panel.setAttribute("aria-label", WORDS[this.fill].title);
      this.recompute();
    });
    const count = el("select", { class: FIELD, "aria-label": "Tiroirs" }, ...Array.from({ length: 8 }, (_, i) => el("option", { value: String(i + 1), selected: i + 1 === this.settings.drawers }, String(i + 1))));
    count.addEventListener("change", () => ((this.settings.drawers = Number(count.value)), this.recompute()));
    const handles = el("input", { type: "checkbox", class: "size-4 accent-sky-600", checked: this.settings.handles });
    handles.addEventListener("change", () => ((this.settings.handles = handles.checked), this.recompute()));
    // Door and drawer fronts: in front of the panels, or in the niche. Each its own default when none is chosen.
    const mounted = this.settings.mount ?? (this.fill === "door" ? "overlay" : "inset");
    const mount = el("select", { class: FIELD, "aria-label": "Pose" }, el("option", { value: "overlay", selected: mounted === "overlay" }, "En applique (devant)"), el("option", { value: "inset", selected: mounted === "inset" }, "Encastrée (dans la niche)"));
    mount.addEventListener("change", () => ((this.settings.mount = mount.value as "overlay" | "inset"), this.recompute()));
    // Overlaid, on a shelf or a cloison inside: half of it, all of it, or up to it.
    const covered = this.settings.cover ?? "half";
    const cover = el("select", { class: FIELD, "aria-label": "Sur une étagère", "data-door-cover": "" }, ...([["half", "À mi-épaisseur"], ["whole", "La recouvre entière"], ["none", "Au ras (l'étagère se voit)"]] as const).map(([v, t]) => el("option", { value: v, selected: covered === v }, t)));
    cover.addEventListener("change", () => ((this.settings.cover = cover.value === "half" ? undefined : (cover.value as "whole" | "none")), this.recompute()));
    // Drawer fronts may also be « à l'anglaise »: inset, set back behind a door.
    const drawerMounted = this.settings.inner ? "inner" : mounted;
    const drawerMount = el("select", { class: FIELD, "aria-label": "Façades" }, el("option", { value: "overlay", selected: drawerMounted === "overlay" }, "En applique (devant)"), el("option", { value: "inset", selected: drawerMounted === "inset" }, "Encastrée (dans la niche)"), el("option", { value: "inner", selected: drawerMounted === "inner" }, "À l'anglaise (derrière une porte)"));
    drawerMount.addEventListener("change", () => {
      const inner = drawerMount.value === "inner";
      this.settings.inner = inner || undefined;
      this.settings.mount = inner ? "inset" : (drawerMount.value as "overlay" | "inset");
      this.recompute();
    });
    // A door's style: flat, framed, or glazed (an aluminium frame round tempered glass, its glass and finish).
    const pick = (label: string, value: string, options: readonly (readonly [string, string])[], set: (v: string) => void) => {
      const list = el("select", { class: FIELD, "aria-label": label }, ...options.map(([v, text]) => el("option", { value: v, selected: v === value }, text)));
      list.addEventListener("change", () => (set(list.value), this.recompute()));
      return el("label", { class: ROW }, label, list);
    };
    // Drawer fronts glazed too, as the doors: an aluminium frame round tempered glass, the handle on its top rail.
    const drawerStyle = this.fill === "drawers";
    const shown = this.settings.style ?? "flat";
    const styles = [
      pick(drawerStyle ? "Style des façades" : "Style", shown, [["flat", "Plate"], ["frame", "À cadre"], ...DECOR_LABELS, ["glass", "Vitrée (cadre alu)"]], (v) => Object.assign(this.settings, styleChange(v as DoorStyle, this.settings))),
      ...(shown === "frame"
        ? [number("Largeur du cadre", this.settings.frameWidth ?? 70, (v) => ((this.settings.frameWidth = v), this.recompute())), number("Retrait du panneau", this.settings.frameDepth ?? 6, (v) => ((this.settings.frameDepth = v), this.recompute()))]
        : []),
      ...decorRows(this.settings, (change) => (Object.assign(this.settings, change), this.recompute()), (label, mm, set) => number(label, mm, set, label.startsWith("Bordure"))),
      ...(this.settings.style === "glass"
        ? [
            number(this.settings.profile === "wood" ? "Cadre bois" : "Cadre alu", this.settings.frameWidth ?? GLASS_FRAME, (v) => ((this.settings.frameWidth = v), this.recompute())),
            pick("Verre", this.settings.glass ?? "clear", GLASS_KINDS, (v) => (this.settings.glass = v as NicheFeature["glass"])),
            pick("Cadre", this.settings.profile ?? "brushed", PROFILE_FINISHES, (v) => (this.settings.profile = v as NicheFeature["profile"])),
          ]
        : []),
    ];
    // A door over niches opens on a side, upwards (a lift-up door, on stays) or downwards (a flap).
    const now = this.settings.hinges?.[0] ?? "left";
    const hinge = el("select", { class: FIELD, "aria-label": "Charnières" }, ...([["left", "À gauche"], ["right", "À droite"], ["top", "En haut (s'ouvre vers le haut)"], ["bottom", "En bas (s'ouvre vers le bas)"]] as const).map(([v, t]) => el("option", { value: v, selected: now === v }, t)));
    hinge.addEventListener("change", () => ((this.settings.hinges = [hinge.value as "left" | "right" | "top" | "bottom"]), this.recompute()));
    const cancel = el("button", { type: "button", class: "h-8 flex-1 border border-gray-300 font-medium hover:bg-gray-100 dark:border-gray-600 dark:hover:bg-gray-800" }, "Terminer");
    // « Terminer »: the niches chosen and not yet equipped (the preview shown) equipped first, then closed (Échap: closed only).
    cancel.addEventListener("click", () => (!this.editing && (this.niches.length || this.pending.length) && !this.checked().some((c) => c.problem) && this.confirm(), this.cancel()));
    const checked = this.checked();
    const problem = checked.find((c) => c.problem)?.problem ?? null;
    const ok = el("button", { type: "button", class: "h-8 flex-1 btn-accent font-medium disabled:opacity-40", disabled: (this.niches.length === 0 && this.pending.length === 0) || problem !== null }, "OK");
    ok.addEventListener("click", () => this.confirm());
    // Doors: one over the niches side by side, or one each; and another door to choose before OK.
    const split = el("select", { class: FIELD, "aria-label": "Portes des niches", "data-door-split": "" }, el("option", { value: "one", selected: !this.split }, "Une porte commune"), el("option", { value: "each", selected: this.split }, "Une porte par niche"));
    split.addEventListener("change", () => ((this.split = split.value === "each"), this.recompute()));
    const another = el("button", { type: "button", class: "h-8 w-full border border-gray-300 font-medium hover:bg-gray-100 disabled:opacity-40 dark:border-gray-600 dark:hover:bg-gray-800", disabled: this.niches.length === 0 || problem !== null, title: "Met cette porte de côté (elle reste en orange) pour choisir les niches d'une autre ; OK les pose toutes", "data-door-another": "" }, "+ Autre porte");
    another.addEventListener("click", () => this.setAside());
    // The same equipment already in the niches chosen: taken out alone, the niche and what divides it staying.
    const held = this.held();
    const remove = held.length ? el("button", { type: "button", class: "h-8 w-full border border-red-300 font-medium text-red-700 hover:bg-red-50 dark:border-red-800 dark:text-red-300 dark:hover:bg-red-950", title: "Retire seulement cet équipement : les étagères, les cloisons et le reste du meuble restent", "data-niche-remove": this.fill }, `Supprimer ${REMOVE[this.fill]}${held.length > 1 ? ` (${held.length} niches)` : ""}`) : null;
    remove?.addEventListener("click", () => this.removeHeld());

    const first = checked[0];
    const box = first?.niche.box;
    const size = box ? `${formatLength(box.x1 - box.x0, unit)} × ${formatLength(box.y1 - box.y0, unit)}` : null;
    let result: string | null = null;
    if (first?.geometry && !problem && box) {
      const parts = nicheParts(this.feature(first.niche, "preview", "", first.group), first.geometry);
      if (this.fill === "door" && checked.length > 1) {
        result = this.split ? `${checked.length} portes, une par niche.` : `${checked.length} portes sur ${this.niches.length} niches : celles qui forment un rectangle en partagent une, les autres ont chacune la leur.`;
      } else if (this.fill === "door") {
        const door = parts.find((p) => p.role === "front");
        if (door) result = `Porte de ${formatLength(door.to[0] - door.from[0], unit)} × ${formatLength(door.to[1] - door.from[1], unit)} sur ${this.niches.length} niche${this.niches.length > 1 ? "s" : ""}.`;
      } else if (this.fill === "accessory") {
        result = accessoryResult(this.settings, unit);
      } else if (this.fill === "rod") {
        const rod = parts.find((p) => p.kind === "rod");
        if (rod) result = `Tringle de ${formatLength(rod.to[0] - rod.from[0], unit)}, à ${formatLength(rod.from[1] - box.y0, unit)} du bas de la niche.`;
      } else {
        const front = parts.find((p) => p.role === "front");
        const side = parts.find((p) => p.name.endsWith("côté gauche"));
        if (front && side) result = `${this.settings.drawers} façade${this.settings.drawers > 1 ? "s" : ""} de ${formatLength(front.to[1] - front.from[1], unit)} de haut, coulisses de ${formatLength(side.to[2] - side.from[2], unit)}.`;
        // Behind a door: what it asks of the door.
        if (result && this.settings.inner) {
          const opening = chosenHardware(this.host.doc()).hinge.opening;
          result += ` Derrière une porte : ${opening >= 110 ? `les charnières du projet ouvrent à ${opening}°, assez pour sortir le tiroir` : `les charnières du projet n'ouvrent qu'à ${opening}°, la porte gênerait le tiroir : il en faut de 110° au moins (Quincaillerie)`} ; une entaille pour tirer chaque devant.`;
        }
      }
      if (result && this.niches.length > 1 && this.fill !== "door") result += ` (${this.niches.length} niches)`;
    }
    const rows: (HTMLElement | null)[] = [
      panelHeader(this.editing ? `Modifier : ${this.editing.name}` : words.title, () => this.cancel()),
      el(
        "p",
        { class: "text-gray-600 dark:text-gray-300" },
        this.niches.length === 0
          ? this.pending.length
            ? `${this.pending.length} porte${this.pending.length > 1 ? "s" : ""} de côté. Cliquez les niches d'une autre, ou OK pour les poser.`
            : this.fill === "door"
            ? "Cliquez les niches à fermer : celles qui forment un rectangle partagent une porte, les autres ont chacune la leur."
            : `Cliquez la niche à équiper ; cliquez-en plusieurs pour y mettre ${this.fill === "rod" ? "la même penderie" : this.fill === "accessory" ? "le même accessoire" : "la même série de tiroirs"}.`
          : this.niches.length === 1
            ? `Niche choisie : ${size}.${this.editing ? "" : " Cliquez-en d'autres pour les ajouter, ou la même pour la retirer."}`
            : `${this.niches.length} niches choisies.`,
      ),
      el("label", { class: ROW }, "Équipement", kind),
      ...(this.fill === "door"
        ? [
            this.niches.length > 1 ? el("label", { class: ROW, title: "Les niches choisies côte à côte ou l'une sur l'autre : une seule porte sur celles qui forment un rectangle, ou la sienne à chacune" }, "Portes", split) : null,
            el("label", { class: ROW }, "Pose", mount),
            mounted === "overlay" ? el("label", { class: ROW, title: "Le bord de la porte sur une étagère ou une cloison du meuble : à sa moitié (comme la porte d'une case), sur toute son épaisseur, ou au ras de sa face" }, "Sur une étagère", cover) : null,
            number("Jeu", this.settings.gap, (v) => ((this.settings.gap = v), this.recompute()), true),
            number("Épaisseur porte", this.settings.thickness, (v) => ((this.settings.thickness = v), this.recompute())),
            ...styles,
            el("label", { class: ROW }, "Charnières", hinge),
            el("label", { class: "flex min-h-8 items-center gap-2" }, handles, "Trous de poignée (entraxe 128)"),
          ]
        : this.fill === "accessory"
        ? accessoryRows({ settings: this.settings, unit, number, changed: () => this.recompute(), drawers: this.drawersIn(first?.niche) })
        : this.fill === "rod"
        ? [number("Diamètre", this.settings.diameter, (v) => ((this.settings.diameter = v), this.recompute())), number("Axe sous le haut", this.settings.drop, (v) => ((this.settings.drop = v), this.recompute()))]
        : [
            el("label", { class: ROW }, "Tiroirs", count),
            el("label", { class: ROW }, "Façades", drawerMount),
            number("Jeu en haut", this.settings.gap, (v) => ((this.settings.gap = v), this.recompute()), true),
            this.settings.drawers > 1 ? number("Jeu entre façades", this.settings.betweenGap ?? this.settings.gap, (v) => ((this.settings.betweenGap = v), this.recompute()), true) : null,
            number("Jeu en bas", this.settings.bottomGap ?? this.settings.gap, (v) => ((this.settings.bottomGap = v), this.recompute()), true),
            number("Jeu de côté", this.settings.sideGap ?? this.settings.gap, (v) => ((this.settings.sideGap = v), this.recompute()), true),
            number("Épaisseur façades", this.settings.thickness, (v) => ((this.settings.thickness = v), this.recompute())),
            ...styles,
            this.settings.inner ? null : el("label", { class: "flex min-h-8 items-center gap-2" }, handles, "Trous de poignée (entraxe 128)"),
          ]),
      result ? el("p", { class: "bg-sky-50 px-2 py-1.5 text-sky-900 dark:bg-sky-950 dark:text-sky-100" }, result) : null,
      problem ? el("p", { class: "bg-amber-50 px-2 py-1.5 text-amber-900 dark:bg-amber-950 dark:text-amber-100" }, problem) : null,
      this.fill === "door" && this.pending.length ? el("p", { class: "bg-orange-50 px-2 py-1.5 text-orange-900 dark:bg-orange-950 dark:text-orange-100", "data-door-pending": String(this.pending.length) }, `${this.pending.length} porte${this.pending.length > 1 ? "s" : ""} mise${this.pending.length > 1 ? "s" : ""} de côté, posée${this.pending.length > 1 ? "s" : ""} avec celle-ci à OK.`) : null,
      this.fill === "door" && !this.editing ? another : null,
      el("p", { class: "text-2xs text-gray-500" }, words.help),
      remove,
      el("div", { class: "flex gap-1.5 pt-0.5" }, cancel, ok),
    ];
    this.panel.replaceChildren(...rows.filter((r): r is HTMLElement => r !== null));
  }

  // ---- end --------------------------------------------------------------------------

  /** OK: one feature per niche chosen (or the one changed), the doors set aside too, as one undo step; the tool stays (for other niches, or on the one changed). */
  confirm(): void {
    if (this.done) return;
    const problem = this.checked().find((c) => c.problem)?.problem;
    if ((this.niches.length === 0 && this.pending.length === 0) || problem) return this.host.notify(problem ?? "Cliquez d'abord la niche à équiper.", "error");
    const title = this.fill === "door" ? "Porte" : this.fill === "accessory" ? (accessoryModel(this.settings.accessory?.model)?.label ?? "Accessoire") : WORDS[this.fill].title;
    // Left to right, bottom to top; a door for each group of niches that make a rectangle (or one each).
    const first = (g: Chosen[]) => [...g].sort((a, b) => a.box.x0 - b.box.x0 || a.box.y0 - b.box.y0)[0]!;
    const groups = (niches: Chosen[], split: boolean, settings: Settings) => this.doorGroups(niches, split, settings).map((g) => ({ n: first(g), g, settings }));
    const order = this.fill === "door" ? [...this.pending.flatMap((d) => groups(d.niches, d.split, d.settings)), ...groups(this.niches, this.split, this.settings)] : [...this.niches].sort((a, b) => a.box.x0 - b.box.x0 || a.box.y0 - b.box.y0).map((n) => ({ n, g: [n], settings: this.settings }));
    let doc = this.host.doc();
    const kept: NicheFeature[] = [];
    // Changed: its first niche stays its own (one door each: the first door is it, the others new).
    if (this.editing && order[0]) kept.push(this.feature(this.split ? order[0].n : this.niches[0]!, this.editing.id, this.editing.name, order.shift()!.g));
    const used = doc.features.map((f) => new RegExp(`^${title} (\\d+)$`).exec(f.name)?.[1]).filter((n): n is string => n !== undefined).map(Number);
    let next = Math.max(0, ...used) + 1;
    const features = order.map(({ n, g, settings }) => {
      const id = uniqueId(doc, this.fill === "rod" ? "pd" : this.fill === "door" ? "pn" : this.fill === "accessory" ? "ac" : "td");
      const f = this.feature(n, id, `${title} ${next++}`, g, settings);
      doc = { ...doc, features: [...doc.features, f] };
      return f;
    });
    const n = kept.length + features.length;
    const niches = this.niches.length + this.pending.reduce((sum, d) => sum + d.niches.length, 0);
    const success = this.editing ? (n > 1 ? `${this.editing.name} : une porte par niche, ${n} portes.` : `${this.editing.name} : modification faite.`) : this.fill === "door" ? (n > 1 ? `${n} portes posées sur ${niches} niches.` : `Porte posée sur ${niches} niche${niches > 1 ? "s" : ""}.`) : `${n > 1 ? `${n} niches équipées` : "Niche équipée"} : ${WORDS[this.fill].one}.`;
    if (!this.host.apply([...kept, ...features], success)) return;
    // Changed: the tool stays on it (its own niches when it was split), to set it again; « Terminer » closes.
    if (this.editing) this.niches = this.niches.filter((c) => [kept[0]!.niche, ...(kept[0]!.span ?? [])].some((p) => p.join(".") === c.path.join(".")));
    else [this.niches, this.pending] = [[], []];
    this.recompute();
  }

  /** « Autre porte »: the door being set put aside, shown, made at OK; its niches free to choose another. */
  private setAside(): void {
    if (this.niches.length === 0 || this.checked().some((c) => c.problem)) return;
    this.pending.push({ niches: this.niches, settings: structuredClone(this.settings), split: this.split });
    this.niches = [];
    this.host.notify(`Porte mise de côté (${this.pending.length}). Cliquez les niches de la suivante ; OK les pose toutes.`, "info");
    this.recompute();
  }

  /** The equipment of this tool's sort already in the niches chosen (the one changed, when changing one). */
  private held(): NicheFeature[] {
    if (this.editing) return this.host.doc().features.some((f) => f.id === this.editing!.id) ? [this.editing] : [];
    const key = (path: readonly number[]) => path.join(".");
    const chosen = new Set(this.niches.map((n) => `${n.partition}/${key(n.path)}`));
    return this.host.doc().features.filter((f): f is NicheFeature => f.type === "niche" && f.sketch === this.host.sketchId() && f.fill === this.fill && [f.niche, ...(f.span ?? [])].some((p) => chosen.has(`${f.partition}/${key(p)}`)));
  }

  /** « Supprimer les tiroirs » (the rod, the door…): taken out of the niches chosen, as one undo step. */
  private removeHeld(): void {
    const gone = new Set(this.held().map((f) => f.id));
    if (!gone.size) return;
    const doc = this.host.doc();
    const info = Object.fromEntries(Object.entries(doc.bodyInfo ?? {}).filter(([id]) => !gone.has(id.split("#")[0]!)));
    this.host.replace({ ...doc, features: doc.features.filter((f) => !gone.has(f.id)), bodyInfo: info }, `${gone.size > 1 ? `${gone.size} niches` : "Niche"} : ${REMOVE[this.fill]} supprimé${this.fill === "drawers" ? "s" : this.fill === "rod" || this.fill === "door" ? "e" : ""}.`);
    // The one changed is gone: the tool closes; otherwise it stays for other niches.
    if (this.editing) return this.cancel();
    this.niches = [];
    this.recompute();
  }

  cancel(): void {
    if (this.done) return;
    this.dispose();
    this.host.closed();
  }

  dispose(): void {
    this.done = true;
    this.live.cancel();
    this.panel.remove();
  }
}
