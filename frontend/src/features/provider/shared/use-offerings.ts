import { useAllPages } from "../../../hooks/use-all-pages";
import type { ProviderOffering } from "../../../types";

export const useOfferings = () => useAllPages<ProviderOffering>("/providers/me/services");
