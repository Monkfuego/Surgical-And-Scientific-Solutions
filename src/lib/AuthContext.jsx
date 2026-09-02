import { createContext, useContext, useCallback, useMemo } from "react";

const AuthContext = createContext(null);

const defaultAuthState = {
  user: { role: "customer" },
  isAuthenticated: true,
  authChecked: true,
  isLoadingAuth: false,
  isLoadingPublicSettings: false,
  authError: null,
  checkUserAuth: () => true,
  navigateToLogin: () => {
    if (typeof window !== "undefined") {
      window.location.href = "/login";
    }
  },
};

export function AuthProvider({ children }) {
  const checkUserAuth = useCallback(() => { return true; }, []);

  const navigateToLogin = useCallback(() => {
    if (typeof window !== "undefined") {
      window.location.href = "/login";
    }
  }, []);

  const value = useMemo(
    () => ({
      ...defaultAuthState,
      checkUserAuth,
      navigateToLogin,
    }),
    [checkUserAuth, navigateToLogin]
  );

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

