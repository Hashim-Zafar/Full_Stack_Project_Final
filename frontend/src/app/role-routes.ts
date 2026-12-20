import type { Role } from "../types";

export const homeFor = (role: Role) => (role === "PROVIDER" ? "/provider" : role === "ADMIN" ? "/admin" : "/discover");

export const bookingPathFor = (role: Role, id: string) =>
  role === "PROVIDER" ? "/provider/jobs/" + id : role === "ADMIN" ? "/admin/bookings/" + id : "/bookings/" + id;

export const notificationsPathFor = (role: Role) =>
  role === "PROVIDER" ? "/provider/notifications" : role === "ADMIN" ? "/admin/notifications" : "/notifications";

export const accountPathFor = (role: Role) =>
  role === "PROVIDER" ? "/provider/account" : role === "ADMIN" ? "/admin/account" : "/account";
