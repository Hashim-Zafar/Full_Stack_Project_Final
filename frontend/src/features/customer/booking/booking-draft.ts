import type { FamilyMember, RebookDraft } from "../customer-types";
import type { Place, RequestType } from "../../../types";
import { karachiIso } from "../../../utils/time";
import { loadFilters, scheduleError } from "../discover/search-state";
import { firstError, phoneError, pointError, required } from "../../../validation/common";

export interface BookingDraft {
  forSelf: boolean;
  familyMemberId?: string;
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

export function initialDraft(user: { name: string; phone: string | null }, input?: { family?: FamilyMember; rebook?: RebookDraft } | null): BookingDraft {
  const f = loadFilters();
  const previous = input?.rebook?.draft;
  const family = input?.family;
  if (previous) return {
    forSelf: false, familyMemberId: previous.familyMemberId || undefined,
    recipientName: previous.recipientName, recipientPhone: previous.recipientPhone ?? "",
    place: { city: previous.city, latitude: previous.latitude, longitude: previous.longitude, address: previous.serviceAddress },
    saveAddress: false, addressLabel: "", description: previous.description, requestType: "SCHEDULED", scheduledAt: "", durationMinutes: previous.durationMinutes, photos: [],
  };
  return {
    forSelf: !family,
    familyMemberId: family?.id,
    recipientName: family?.name ?? user.name,
    recipientPhone: family ? family.phone ?? "" : user.phone ?? "",
    place: family ? { city: family.city, latitude: family.latitude, longitude: family.longitude, address: family.address } : { city: f.city, latitude: f.latitude, longitude: f.longitude, address: f.address, addressId: f.addressId },
    saveAddress: false,
    addressLabel: "",
    description: "",
    requestType: f.anyTime ? "IMMEDIATE" : f.requestType,
    scheduledAt: f.scheduledAt,
    durationMinutes: f.durationMinutes,
    photos: [],
  };
}

export function bookingErrors(d: BookingDraft) {
  return {
    recipientName: required(d.recipientName, "Recipient name", 2, 100),
    recipientPhone: phoneError(d.recipientPhone),
    address: required(d.place.address, "Service address", 5, 500),
    point: pointError(d.place.latitude, d.place.longitude),
    addressLabel: d.saveAddress && !d.place.addressId ? required(d.addressLabel, "Address label", 1, 60) : null,
    description: required(d.description, "Problem description", 10, 2000),
    schedule: scheduleError(d),
  };
}
export type BookingErrors = ReturnType<typeof bookingErrors>;
export const stepErrors = [
  (d: BookingDraft) => firstError(bookingErrors(d).recipientName, bookingErrors(d).recipientPhone),
  (d: BookingDraft) => firstError(bookingErrors(d).address, bookingErrors(d).point, bookingErrors(d).addressLabel),
  (d: BookingDraft) => firstError(bookingErrors(d).description, bookingErrors(d).schedule),
  () => null,
];

export function toRequestBody(d: BookingDraft, providerId: string, serviceId: string) {
  return {
    familyMemberId: d.familyMemberId || undefined,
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
