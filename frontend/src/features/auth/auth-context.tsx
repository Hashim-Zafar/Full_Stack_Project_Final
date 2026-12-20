import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { api, getToken, setToken, setUnauthorizedHandler } from "../../api/client";
import type { Session, User } from "../../types";

interface AuthState {
  user: User | null;
  loading: boolean;
  signIn: (s: Session) => void;
  logout: () => void;
  update: (u: User) => void;
}

const Ctx = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(!!getToken());

  const logout = useCallback(() => {
    setToken(null);
    setUser(null);
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(logout);
    if (!getToken()) return;
    let live = true;
    api<User>("/auth/me")
      .then((u) => live && setUser(u))
      .catch(() => live && setToken(null))
      .finally(() => live && setLoading(false));
    return () => {
      live = false;
      setUnauthorizedHandler(null);
    };
  }, [logout]);

  return (
    <Ctx.Provider
      value={{
        user,
        loading,
        signIn: (s) => {
          setToken(s.accessToken);
          setUser(s.user);
        },
        logout,
        update: setUser,
      }}
    >
      {children}
    </Ctx.Provider>
  );
}

export function useAuth() {
  const x = useContext(Ctx);
  if (!x) throw new Error("AuthProvider missing");
  return x;
}
