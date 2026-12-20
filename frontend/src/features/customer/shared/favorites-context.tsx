import { createContext, useContext, useState, useRef } from "react";
import { Outlet } from "react-router-dom";
import { ChatbotWidget } from "../../chatbot/chatbot-widget";
import { useCollection } from "../../../api/use-collection";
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
export function CustomerWorkspace() {
  const favorites = useCollection<SavedProvider>("/customer/favorites");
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
      <Outlet />
      <ChatbotWidget />
    </Context.Provider>
  );
}
export function useFavorites() {
  const context = useContext(Context);
  if (!context) throw new Error("Customer workspace missing");
  return context;
}
