import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { api } from "../../api/client";
import type { Page, Notification } from "../../types";
import { useAuth } from "../auth/auth-context";

const POLL_MS = 45_000;
const Ctx = createContext<{ unread: number; refresh: () => void }>({ unread: 0, refresh: () => undefined });

/** Polls the unread notification count (REST; no websockets in this project). */
export function UnreadProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const [unread, setUnread] = useState(0);
  const refresh = useCallback(() => {
    if (!user) return setUnread(0);
    api<Page<Notification>>("/notifications?unreadOnly=true&limit=1")
      .then((p) => setUnread(p.total))
      .catch(() => undefined);
  }, [user]);

  useEffect(() => {
    refresh();
    if (!user) return;
    const t = setInterval(refresh, POLL_MS);
    const onFocus = () => refresh();
    window.addEventListener("focus", onFocus);
    return () => {
      clearInterval(t);
      window.removeEventListener("focus", onFocus);
    };
  }, [refresh, user]);

  return <Ctx.Provider value={{ unread, refresh }}>{children}</Ctx.Provider>;
}

export const useUnread = () => useContext(Ctx);
