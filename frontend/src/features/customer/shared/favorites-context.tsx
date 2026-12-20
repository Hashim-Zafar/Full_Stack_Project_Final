import { createContext, useContext, useState, useRef, type ReactNode } from "react";
import { ErrorAlert } from "../../../components/ui";
import { ChatbotWidget } from "../../chatbot/chatbot-widget";
import { useAllPages } from "../../../hooks/use-all-pages";
import { api, errorText } from "../../../api/client";
import type { SavedProvider } from "../customer-types";

interface FavoritesContext {
  data: SavedProvider[];
  loading: boolean;
  error: string;
  reload: () => void;
  busy: string | null;
  toggle: (providerId: string) => Promise<void>;
}
const Context = createContext<FavoritesContext | null>(null);
export function CustomerWorkspace({ children }: { children: ReactNode }) {
  const favorites = useAllPages<SavedProvider>("/customer/favorites");
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState("");
  const locked = useRef(false);
  async function toggle(id: string) {
    if (locked.current || favorites.loading || favorites.error) return;
    locked.current = true;
    setBusy(id);
    setError("");
    try {
      const saved = favorites.data.some((p) => p.providerId === id);
      await api("/customer/favorites/" + id, saved ? "DELETE" : "PUT");
      favorites.reload();
    } catch (e) {
      setError(errorText(e));
    } finally {
      locked.current = false;
      setBusy(null);
    }
  }
  return (
    <Context.Provider
      value={{
        ...favorites,
        error: favorites.error || error,
        busy,
        toggle,
        reload: () => {
          setError("");
          favorites.reload();
        },
      }}
    >
      {favorites.error || error ? <div className="page" style={{paddingBlock: 8}}><ErrorAlert message={favorites.error || error} retry={() => { setError(""); favorites.reload(); }} /></div> : null}
      {children}
      <ChatbotWidget />
    </Context.Provider>
  );
}
export function useFavorites() {
  const context = useContext(Context);
  if (!context) throw new Error("Customer workspace missing");
  return context;
}
