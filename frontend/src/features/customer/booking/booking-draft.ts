import type { Place, RequestType } from "../../../types";
import { karachiIso } from "../../../utils/time";
import { loadFilters, scheduleError } from "../discover/search-state";
import { required } from "../../../validation/common";

export interface BookingDraft {
  forSelf: boolean;
  recipientName: string;
  recipientPhone: string;
  place: Place;
  saveAddress: boolean;
  addressLabel: string;
  description: string;
  requestType: RequestType;
  scheduledAt: string;
  durationMinutes: number;
  photos: File[];
}

export function initialDraft(user: { name: string; phone: string | null }): BookingDraft {
  const f = loadFilters();
  return {
    forSelf: true,
    recipientName: user.name,
    recipientPhone: user.phone ?? "",
    place: { city: f.city, latitude: f.latitude, longitude: f.longitude, address: f.address, addressId: f.addressId },
    saveAddress: false,
    addressLabel: "",
    description: "",
    requestType: f.anyTime ? "IMMEDIATE" : f.requestType,
    scheduledAt: f.scheduledAt,
    durationMinutes: f.durationMinutes,
    photos: [],
  };
}

export const stepErrors = [
  (d: BookingDraft) => required(d.recipientName, "Recipient name", 2, 100),
  (d: BookingDraft) =>
    required(d.place.address, "Service address", 5, 500) ||
    (Number.isFinite(d.place.latitude) && Number.isFinite(d.place.longitude) ? null : "Pick the location on the map or enter coordinates.") ||
    (d.saveAddress && !d.addressLabel.trim() ? "Give the saved address a label." : null),
  (d: BookingDraft) => required(d.description, "Problem description", 10, 2000) || scheduleError(d),
  () => null,
];

export function toRequestBody(d: BookingDraft, providerId: string, serviceId: string) {
  return {
    providerId,
    serviceId,
    addressId: d.place.addressId,
    recipientName: d.recipientName.trim(),
    recipientPhone: d.recipientPhone.trim() || undefined,
    serviceAddress: d.place.address.trim(),
    city: d.place.city,
    latitude: d.place.latitude,
    longitude: d.place.longitude,
    description: d.description.trim(),
    requestType: d.requestType,
    durationMinutes: d.durationMinutes,
    scheduledAt: d.requestType === "SCHEDULED" ? karachiIso(d.scheduledAt) : undefined,
  };
}
