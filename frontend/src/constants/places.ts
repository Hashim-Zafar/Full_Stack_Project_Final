import type { City } from "../types";

export const CITIES: { value: City; label: string; center: [number, number] }[] = [
  { value: "ISLAMABAD", label: "Islamabad", center: [33.6844, 73.0479] },
  { value: "RAWALPINDI", label: "Rawalpindi", center: [33.5973, 73.0479] },
];

export const cityLabel = (c: City | null | undefined) => CITIES.find((x) => x.value === c)?.label ?? "—";
export const cityCenter = (c: City) => CITIES.find((x) => x.value === c)!.center;
