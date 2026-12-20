import type { DocumentType } from "../types";

export const DOCUMENT_TYPES: { value: DocumentType; label: string; hint: string; required: boolean }[] = [
  { value: "DEMO_ID", label: "Identity document (demo)", hint: "Required. A fictional ID card scan.", required: true },
  { value: "DEMO_CERTIFICATE", label: "Qualification certificate (demo)", hint: "Optional. A fictional trade certificate.", required: false },
  { value: "DEMO_EXPERIENCE", label: "Experience letter (demo)", hint: "Optional. A fictional reference letter.", required: false },
];

export const DOCUMENT_ACCEPT = "application/pdf,image/jpeg,image/png";
export const DOCUMENT_MAX_BYTES = 5 * 1024 * 1024;
export const PHOTO_ACCEPT = "image/jpeg,image/png,image/webp";

export const documentLabel = (t: string) => DOCUMENT_TYPES.find((d) => d.value === t)?.label ?? t;
