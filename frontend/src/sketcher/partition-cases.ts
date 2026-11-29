/**
 * Le choix « Cases » de la Répartition : de 2 à 12 cases, une porte chacune ; et trois caissons d'une ou deux niches —
 * une case et une porte, une case et deux portes, deux cases sous une seule porte. Une seule niche : deux cases sans
 * côté entre elles (« none ») ; une seule porte : les deux cases jointes sous elle (DoorSettings.joined), comme les
 * caissons de cuisine faits en Répartition (document/cabinet-furnish.ts). Pur.
 */
import type { DoorSettings } from "../document/sketch";
import { defaultDividers, MAX_CASES, type DividerKind, type PartitionInput } from "./partition";

/** The three of one niche or two (their side between them, their one door), by their value in the list. */
const SHAPES: Record<string, { divider: DividerKind; one: boolean; label: string }> = {
  "1x1": { divider: "none", one: true, label: "1 case (1 porte)" },
  "1x2": { divider: "none", one: false, label: "1 case (2 portes)" },
  "2x1": { divider: "single", one: true, label: "2 cases (1 porte)" },
};

export const CASE_CHOICES: [string, string][] = [
  ...Object.entries(SHAPES).map(([value, s]): [string, string] => [value, s.label]),
  ...Array.from({ length: MAX_CASES - 1 }, (_, i): [string, string] => [String(i + 2), `${i + 2} cases (${i + 2} portes)`]),
];

/** What the list shows for these cases and doors. */
export function caseChoice(input: PartitionInput, doors: DoorSettings | null): string {
  if (input.cases !== 2) return String(input.cases);
  const one = !!doors?.joined?.includes(0);
  return Object.entries(SHAPES).find(([, s]) => s.divider === input.dividers[0] && s.one === one)?.[0] ?? "2";
}

/**
 * The cases and doors of the choice `value`: its usual sides (each one can then be changed), its door or doors — doors
 * put on for a choice that says how many, the others left as they were without their joined cases.
 */
export function chosenCases(value: string, input: PartitionInput, doors: DoorSettings | null, defaults: DoorSettings): { input: PartitionInput; doors: DoorSettings | null } {
  const shape = SHAPES[value];
  const cases = shape ? 2 : Number(value);
  const { joined: _joined, skipped: _skipped, hinges: _hinges, ...plain } = doors ?? defaults;
  const next = shape ? { ...plain, ...(shape.one ? { joined: [0] } : {}) } : doors ? plain : null;
  return { input: { ...input, cases, dividers: shape ? [shape.divider] : defaultDividers(cases), ...(input.widths ? { widths: Array.from({ length: cases }, () => 1) } : {}) }, doors: next };
}
