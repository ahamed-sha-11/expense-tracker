// Keeps track of who is logged in, and shares it with every screen.

import { createContext, useCallback, useContext, useEffect, useState } from "react";
import type { ReactNode } from "react";
import { clearToken, getToken, onUnauthorized, saveToken, TOKEN_KEY } from "../api/client";
import * as api from "../api/endpoints";
import type { NewUser, User } from "../api/types";

type AuthStatus = "checking" | "logged-in" | "logged-out";

interface AuthValue {
  status: AuthStatus;
  user: User | null;
  notice: string | null;
  logIn: (email: string, password: string) => Promise<void>;
  signUp: (data: NewUser) => Promise<void>;
  logOut: () => Promise<void>;
}

const AuthContext = createContext<AuthValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  // With no saved token there is nothing to check, so start logged out
  const [status, setStatus] = useState<AuthStatus>(function () {
    if (getToken() === null) {
      return "logged-out";
    }
    return "checking";
  });
  const [user, setUser] = useState<User | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const endSession = useCallback(function (message: string | null) {
    clearToken();
    setUser(null);
    setStatus("logged-out");
    setNotice(message);
  }, []);

  // Any request that comes back 401 means the saved token no longer works
  useEffect(
    function () {
      onUnauthorized(function () {
        endSession("Your session ended. Log in again to continue.");
      });
      return function () {
        onUnauthorized(null);
      };
    },
    [endSession],
  );

  // On first load, check whether a saved token still works
  useEffect(function () {
    if (getToken() === null) {
      return;
    }
    loadUserFromToken();
  }, []);

  // One browser, one login: when another tab logs in or out, this tab follows.
  // The browser fires "storage" in every other tab of this site when the token changes.
  useEffect(function () {
    function handleStorage(event: StorageEvent) {
      const tokenChanged = event.key === TOKEN_KEY || event.key === null;
      if (!tokenChanged) {
        return;
      }

      if (getToken() === null) {
        setUser(null);
        setNotice(null);
        setStatus("logged-out");
        return;
      }
      loadUserFromToken();
    }

    window.addEventListener("storage", handleStorage);
    return function () {
      window.removeEventListener("storage", handleStorage);
    };
  }, []);

  function loadUserFromToken() {
    api
      .getMe()
      .then(function (me) {
        setUser(me);
        setNotice(null);
        setStatus("logged-in");
      })
      .catch(function () {
        clearToken();
        setUser(null);
        setStatus("logged-out");
      });
  }

  async function logIn(email: string, password: string): Promise<void> {
    const token = await api.login(email, password);
    saveToken(token);
    const me = await api.getMe();
    setUser(me);
    setNotice(null);
    setStatus("logged-in");
  }

  async function signUp(data: NewUser): Promise<void> {
    await api.register(data);
    await logIn(data.email, data.password);
  }

  async function logOut(): Promise<void> {
    try {
      await api.logout();
    } catch {
      // Even if the server call fails, forget the token on this device
    }
    endSession(null);
  }

  const value: AuthValue = {
    status: status,
    user: user,
    notice: notice,
    logIn: logIn,
    signUp: signUp,
    logOut: logOut,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthValue {
  const value = useContext(AuthContext);
  if (value === null) {
    throw new Error("useAuth must be used inside AuthProvider");
  }
  return value;
}

// For screens that only render once someone is logged in
export function useUser(): User {
  const { user } = useAuth();
  if (user === null) {
    throw new Error("useUser needs a logged-in user");
  }
  return user;
}
