import { Car, Droplets, Hammer, Paintbrush, PlugZap, Snowflake, Sparkles, Wrench, type LucideIcon } from "lucide-react";

const RULES: [RegExp, LucideIcon][] = [
  [/plumb|pipe|water|tap/i, Droplets],
  [/electric|wiring|power/i, PlugZap],
  [/car|auto|mechanic|vehicle|roadside/i, Car],
  [/ac\b|air.?con|cool|fridge|hvac/i, Snowflake],
  [/paint/i, Paintbrush],
  [/clean/i, Sparkles],
  [/carpent|wood|furniture/i, Hammer],
];

/** A recognisable icon for a catalog service or category name. */
export function serviceIcon(name: string | null | undefined): LucideIcon {
  return RULES.find(([re]) => re.test(name ?? ""))?.[1] ?? Wrench;
}
