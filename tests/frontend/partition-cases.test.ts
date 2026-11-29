/** Les cases de la Répartition : 1 case 1 porte, 1 case 2 portes, 2 cases 1 porte, puis 2 à 12 cases. */
import { describe, expect, it } from "vitest";
import { DOOR_DEFAULTS } from "../../frontend/src/document/joinery-defaults";
import { CASE_CHOICES, caseChoice, chosenCases } from "../../frontend/src/sketcher/partition-cases";
import { defaultDividers, partitionLayout, type PartitionInput } from "../../frontend/src/sketcher/partition";

const input: PartitionInput = { length: 600, height: 700, thickness: 18, cases: 3, dividers: defaultDividers(3), boards: true, plinth: 0, outer: "board", single: "board", double: "side" };

describe("cases de la Répartition", () => {
  it("la liste commence par les trois caissons d'une ou deux niches", () => {
    expect(CASE_CHOICES.slice(0, 4).map(([, label]) => label)).toEqual(["1 case (1 porte)", "1 case (2 portes)", "2 cases (1 porte)", "2 cases (2 portes)"]);
  });

  it("1 case 1 porte : une seule niche, une porte sur les deux cases jointes ; la liste le relit", () => {
    const made = chosenCases("1x1", input, null, DOOR_DEFAULTS);
    expect(made.input).toMatchObject({ cases: 2, dividers: ["none"] });
    expect(made.doors?.joined).toEqual([0]);
    expect(caseChoice(made.input, made.doors)).toBe("1x1");
    const layout = partitionLayout(made.input);
    expect(typeof layout !== "string" && layout.caseSpans.length).toBe(1);
  });

  it("1 case 2 portes, 2 cases 1 porte ; puis 4 cases : les portes ne sont plus jointes", () => {
    const pair = chosenCases("1x2", input, null, DOOR_DEFAULTS);
    expect(pair.input.dividers).toEqual(["none"]);
    expect(pair.doors?.joined).toBeUndefined();
    expect(caseChoice(pair.input, pair.doors)).toBe("1x2");
    const two = chosenCases("2x1", input, pair.doors, DOOR_DEFAULTS);
    expect(two.input.dividers).toEqual(["single"]);
    expect(two.doors?.joined).toEqual([0]);
    expect(caseChoice(two.input, two.doors)).toBe("2x1");
    const four = chosenCases("4", two.input, two.doors, DOOR_DEFAULTS);
    expect(four.input).toMatchObject({ cases: 4, dividers: defaultDividers(4) });
    expect(four.doors?.joined).toBeUndefined();
    expect(caseChoice(four.input, four.doors)).toBe("4");
    // Without doors, a number of cases keeps none.
    expect(chosenCases("3", input, null, DOOR_DEFAULTS).doors).toBeNull();
  });
});
