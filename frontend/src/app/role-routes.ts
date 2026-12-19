import type { Role } from "../types/api";
export const homeFor = (role: Role) =>
  role === "PROVIDER" ? "/provider" : role === "ADMIN" ? "/admin" : "/discover";
export const requestFor = (role: Role, id: string) =>
  role === "PROVIDER"
    ? "/provider/jobs/" + id
    : role === "ADMIN"
      ? "/admin/bookings/" + id
      : "/bookings/" + id;
