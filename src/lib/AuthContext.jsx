import { createContext, useContext, useCallback, useMemo, useState, useEffect } from "react";
import { authAPI } from "@/admin/api";

const AuthContext = createContext(null);
const SESSION_KEY = "sss_session";

export const setSessionUser = (user) => {
  if (typeof window === "undefined") return null;

  const safe = {
    email: user?.email || "",
    name: user?.name || user?.email || "User",
    role: user?.role || "customer",
  };

  localStorage.setItem(SESSION_KEY, JSON.stringify(safe));
  if (user?.token) localStorage.setItem("authToken", user.token);
  return safe;
};

const getSessionUser = () => {
  if (typeof window === "undefined") return null;

  if (!localStorage.getItem("authToken")) return null;
  const raw = localStorage.getItem(SESSION_KEY);
  if (!raw) return null;

  try {
    const session = JSON.parse(raw);
    if (!session?.email) return null;

    return session;
  } catch {
    return null;
  }
};

const defaultAuthState = {
  user: null,
  isAuthenticated: false,
  authChecked: false,
  isLoadingAuth: true,
  isLoadingPublicSettings: false,
  authError: null,
  isAdmin: false,
  checkUserAuth: () => false,
  navigateToLogin: () => {
    if (typeof window !== "undefined") {
      window.location.href = "/login";
    }
  },
  logout: () => {
    if (typeof window !== "undefined") {
      localStorage.removeItem(SESSION_KEY);
      window.location.href = "/login";
    }
  },
};

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => getSessionUser());
  const [authChecked, setAuthChecked] = useState(false);
  const [isLoadingAuth, setIsLoadingAuth] = useState(true);

  const checkUserAuth = useCallback(() => {
    const sessionUser = getSessionUser();
    setUser(sessionUser);
    setAuthChecked(true);
    setIsLoadingAuth(false);
    return Boolean(sessionUser);
  }, []);

  useEffect(() => {
    const token = localStorage.getItem("authToken");
    if (!token) {
      checkUserAuth();
      return;
    }
    authAPI.me()
      .then((response) => {
        const account = response?.data;
        if (!account) throw new Error("Invalid session");
        setSessionUser({ ...account, token });
        setUser({ ...account, token });
        setAuthChecked(true);
        setIsLoadingAuth(false);
      })
      .catch(() => {
        localStorage.removeItem(SESSION_KEY);
        localStorage.removeItem("authToken");
        setUser(null);
        setAuthChecked(true);
        setIsLoadingAuth(false);
      });
  }, [checkUserAuth]);

  const navigateToLogin = useCallback(() => {
    if (typeof window !== "undefined") {
      window.location.href = "/login";
    }
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem(SESSION_KEY);
    localStorage.removeItem("authToken");
    setUser(null);
    setAuthChecked(true);
    setIsLoadingAuth(false);
    if (typeof window !== "undefined") {
      window.location.href = "/login";
    }
  }, []);

  const value = useMemo(() => {
    const isAuthenticated = Boolean(user);
    const isAdmin = user?.role === "admin";

    return {
      user,
      isAuthenticated,
      authChecked,
      isLoadingAuth,
      isLoadingPublicSettings: false,
      authError: null,
      isAdmin,
      checkUserAuth,
      navigateToLogin,
      logout,
      loginSession: setSessionUser,
    };
  }, [user, authChecked, isLoadingAuth, checkUserAuth, navigateToLogin, logout]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  return context ?? defaultAuthState;
}

export const appParams = {
  appId: "",
  token: null,
  fromUrl: typeof window !== "undefined" ? window.location.href : "",
  functionsVersion: "",
  appBaseUrl: "",
};
