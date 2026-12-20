import type { BusinessType, City, DocumentType, WorkingSlot } from "../../types";
import { cityCenter } from "../../constants/places";

export interface OfferingDraft {
  serviceId: string;
  inspectionFee: number | null;
  minPrice: number | null;
  maxPrice: number | null;
}

export interface ApplicationDraft {
  name: string;
  email: string;
  phone: string;
  password: string;
  confirm: string;
  businessType: BusinessType;
  businessName: string;
  description: string;
  experienceYears: number;
  city: City;
  latitude: number;
  longitude: number;
  businessAddress: string;
  serviceRadiusKm: number;
  services: OfferingDraft[];
  workingHours: WorkingSlot[];
  documents: Partial<Record<DocumentType, File>>;
  fictionalConfirmed: boolean;
}

const weekdays = [1, 2, 3, 4, 5, 6].map((d) => ({ dayOfWeek: d, startTime: "09:00", endTime: "18:00" }));

export function emptyDraft(): ApplicationDraft {
  const [latitude, longitude] = cityCenter("ISLAMABAD");
  return {
    name: "",
    email: "",
    phone: "",
    password: "",
    confirm: "",
    businessType: "INDEPENDENT",
    businessName: "",
    description: "",
    experienceYears: 1,
    city: "ISLAMABAD",
    latitude,
    longitude,
    businessAddress: "",
    serviceRadiusKm: 10,
    services: [],
    workingHours: weekdays,
    documents: {},
    fictionalConfirmed: false,
  };
}

/** Multipart body: `data` JSON + files in the same order as documentTypes. */
export function toFormData(d: ApplicationDraft): FormData {
  const documentTypes = (Object.keys(d.documents) as DocumentType[]).filter((t) => d.documents[t]);
  const data = {
    name: d.name.trim(),
    email: d.email.trim(),
    password: d.password,
    phone: d.phone.trim(),
    businessType: d.businessType,
    ...(d.businessType === "TEAM" ? { businessName: d.businessName.trim() } : {}),
    businessAddress: d.businessAddress.trim(),
    description: d.description.trim(),
    experienceYears: d.experienceYears,
    city: d.city,
    latitude: d.latitude,
    longitude: d.longitude,
    serviceRadiusKm: d.serviceRadiusKm,
    services: d.services.map((s) => ({
      serviceId: s.serviceId,
      inspectionFee: s.inspectionFee ?? 0,
      ...(s.minPrice !== null ? { minPrice: s.minPrice } : {}),
      ...(s.maxPrice !== null ? { maxPrice: s.maxPrice } : {}),
    })),
    workingHours: d.workingHours.map((h) => ({ dayOfWeek: h.dayOfWeek, startTime: h.startTime, endTime: h.endTime })),
    documentTypes,
  };
  const form = new FormData();
  form.set("data", JSON.stringify(data));
  for (const t of documentTypes) form.append("files", d.documents[t]!);
  return form;
}
