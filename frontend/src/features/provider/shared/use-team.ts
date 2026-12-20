import { useAllPages } from "../../../hooks/use-all-pages";
import type { Employee } from "../../../types";
import { useProvider } from "../provider-context";

/** Every employee of a team provider (none for independents). */
export function useTeam() {
  const { isTeam } = useProvider();
  return useAllPages<Employee>(isTeam ? "/providers/me/employees" : null);
}
