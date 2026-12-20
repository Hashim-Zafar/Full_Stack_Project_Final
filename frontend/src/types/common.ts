export type City = "ISLAMABAD" | "RAWALPINDI";
export type Role = "CUSTOMER" | "PROVIDER" | "ADMIN";
export type AccountStatus = "ACTIVE" | "SUSPENDED";
export type RequestType = "IMMEDIATE" | "SCHEDULED";

export interface Page<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
}

export interface User {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  role: Role;
  accountStatus?: AccountStatus;
}

export interface Session {
  accessToken: string;
  user: User;
}

export interface WorkingSlot {
  dayOfWeek: number;
  startTime: string;
  endTime: string;
}

export interface GeoPoint {
  city: City;
  latitude: number;
  longitude: number;
}

/** A place picked by the customer or provider; address is free text. */
export interface Place extends GeoPoint {
  address: string;
  addressId?: string;
}

export interface Address extends GeoPoint {
  id: string;
  label: string;
  address: string;
}

export interface Notification {
  id: string;
  requestId: string | null;
  type?: string;
  message: string;
  readAt: string | null;
  createdAt: string;
}
