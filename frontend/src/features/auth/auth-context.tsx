import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { api, setToken, token } from "../../api/client";
import type { Session, User } from "../../types/api";
interface Auth {
  user: User | null;
  loading: boolean;
  signIn: (s: Session) => void;
  logout: () => void;
  update: (u: User) => void;
}
const Context = createContext<Auth | null>(null);
export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null),
    [loading, setLoading] = useState(!!token());
  useEffect(() => {
    if (!token()) return;
    let live = true;
    api<User>("/auth/me")
      .then((u) => {
        if (live) setUser(u);
      })
      .catch(() => {
        if (live) setToken(null);
      })
      .finally(() => {
        if (live) setLoading(false);
      });
    return () => {
      live = false;
    };
  }, []);
  return (
    <Context.Provider
      value={{
        user,
        loading,
        signIn: (s) => {
          setToken(s.accessToken);
          setUser(s.user);
        },
        logout: () => {
          setToken(null);
          setUser(null);
        },
        update: setUser,
      }}
    >
      {children}
    </Context.Provider>
  );
}
export function useAuth() {
  const x = useContext(Context);
  if (!x) throw Error("AuthProvider missing");
  return x;
}
