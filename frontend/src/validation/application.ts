import type { ApplicationDraft, OfferingDraft } from "../features/apply/application-draft";
import { DOCUMENT_ACCEPT, DOCUMENT_MAX_BYTES } from "../constants/documents";
import { emailError, firstError, passwordError, required } from "./common";
import { validateHours } from "./hours";

export type StepErrors = Record<string, string | null>;

export function accountErrors(d: ApplicationDraft): StepErrors {
  return {
    name: required(d.name, "Name", 2, 100),
    email: emailError(d.email),
    phone: required(d.phone, "Phone", 3, 30),
    password: passwordError(d.password),
    confirm: d.confirm !== d.password ? "Passwords do not match." : null,
  };
}

export function businessErrors(d: ApplicationDraft): StepErrors {
  return {
    businessName: d.businessType === "TEAM" ? required(d.businessName, "Business name", 2, 100) : null,
    description: required(d.description, "Description", 10, 2000),
    experienceYears: Number.isInteger(d.experienceYears) && d.experienceYears >= 0 && d.experienceYears <= 70 ? null : "Enter 0–70 years.",
  };
}

export function locationErrors(d: ApplicationDraft): StepErrors {
  return {
    businessAddress: required(d.businessAddress, "Business address", 3, 500),
    point: Number.isFinite(d.latitude) && Number.isFinite(d.longitude) && Math.abs(d.latitude) <= 90 && Math.abs(d.longitude) <= 180 ? null : "Pick a valid location.",
    serviceRadiusKm: d.serviceRadiusKm >= 0.5 && d.serviceRadiusKm <= 100 ? null : "Service radius must be 0.5–100 km.",
  };
}

export function offeringError(o: Pick<OfferingDraft, "inspectionFee" | "minPrice" | "maxPrice">): string | null {
  if (o.inspectionFee === null || o.inspectionFee < 0) return "Enter an inspection fee (0 or more).";
  if (o.minPrice !== null && o.maxPrice !== null && o.minPrice > o.maxPrice) return "Minimum price cannot exceed maximum.";
  return null;
}

export function servicesErrors(d: ApplicationDraft): StepErrors {
  if (!d.services.length) return { services: "Choose at least one service you offer." };
  return { services: firstError(...d.services.map(offeringError)) };
}

export const hoursErrors = (d: ApplicationDraft): StepErrors => ({ hours: validateHours(d.workingHours) });

export function fileError(file: File): string | null {
  if (!DOCUMENT_ACCEPT.split(",").includes(file.type)) return "Use a PDF, JPEG or PNG file.";
  if (file.size > DOCUMENT_MAX_BYTES) return "Each file must be 5 MB or smaller.";
  return null;
}

export function documentErrors(d: ApplicationDraft): StepErrors {
  return {
    DEMO_ID: d.documents.DEMO_ID ? fileError(d.documents.DEMO_ID) : "Attach the demo identity document.",
    DEMO_CERTIFICATE: d.documents.DEMO_CERTIFICATE ? fileError(d.documents.DEMO_CERTIFICATE) : null,
    DEMO_EXPERIENCE: d.documents.DEMO_EXPERIENCE ? fileError(d.documents.DEMO_EXPERIENCE) : null,
    fictional: d.fictionalConfirmed ? null : "Confirm the documents are fictional.",
  };
}

export const hasErrors = (e: StepErrors) => Object.values(e).some(Boolean);
