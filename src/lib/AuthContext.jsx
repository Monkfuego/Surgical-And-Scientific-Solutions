import { createContext, useContext, useCallback, useMemo, useState, useEffect } from "react";

const AuthContext = createContext(null);
const SESSION_KEY = "sss_session";
const USERS_KEY = "sss_users";

export const setSessionUser = (user) => {
  if (typeof window === "undefined") return null;

  const safe = {
    email: user?.email || "",
    name: user?.name || user?.email || "User",
    role: user?.role || "customer",
  };

  localStorage.setItem(SESSION_KEY, JSON.stringify(safe));
  return safe;
};

const ensureSeedUsers = () => {
  if (typeof window === "undefined") return [];

  const raw = localStorage.getItem(USERS_KEY);
  const users = raw ? JSON.parse(raw) : [];
  const adminEmail = "admin@sss.in";
  const hasAdmin = users.some((user) => String(user.email).toLowerCase() === adminEmail);

  if (!hasAdmin) {
    const seeded = [
      ...users,
      {
        id: "admin-1",
        name: "Admin User",
        email: adminEmail,
        password: "admin123",
        role: "admin",
      },
    ];
    localStorage.setItem(USERS_KEY, JSON.stringify(seeded));
    return seeded;
  }

  return users;
};

const getSessionUser = () => {
  if (typeof window === "undefined") return null;

  const raw = localStorage.getItem(SESSION_KEY);
  if (!raw) return null;

  try {
    const session = JSON.parse(raw);
    if (!session?.email) return null;

    const users = ensureSeedUsers();
    const stored = users.find((user) => String(user.email).toLowerCase() === String(session.email).toLowerCase());
    return stored ? { ...stored, ...session, role: session.role || stored.role || "customer" } : { ...session, role: session.role || "customer" };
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
    ensureSeedUsers();
    checkUserAuth();
  }, [checkUserAuth]);

  const navigateToLogin = useCallback(() => {
    if (typeof window !== "undefined") {
      window.location.href = "/login";
    }
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem(SESSION_KEY);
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

