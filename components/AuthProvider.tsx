"use client";

import React, { createContext, useContext, useEffect, useMemo, useState } from "react";
import type { AuthUser } from "@/types/auth";
import { API_BASE_URL } from "@/lib/config";

interface AuthContextValue {
  user: AuthUser | null;
  token: string | null;
  loading: boolean;
  login: (params: { token: string; user: AuthUser }) => void;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

const STORAGE_KEY = "pharma_auth";

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const stored = typeof window !== "undefined" ? window.localStorage.getItem(STORAGE_KEY) : null;
    if (!stored) {
      setLoading(false);
      return;
    }

    try {
      const parsed = JSON.parse(stored) as { token: string; user: AuthUser };
      setToken(parsed.token);
      setUser(parsed.user);

      const controller = new AbortController();

      fetch(`${API_BASE_URL}/auth/me`, {
        headers: {
          Authorization: `Bearer ${parsed.token}`,
        },
        signal: controller.signal,
      })
        .then(async (res) => {
          if (!res.ok) {
            throw new Error("unauthorized");
          }
          const data = (await res.json()) as { user: AuthUser };
          setUser(data.user);
        })
        .catch(() => {
          window.localStorage.removeItem(STORAGE_KEY);
          setUser(null);
          setToken(null);
        })
        .finally(() => {
          setLoading(false);
        });

      return () => controller.abort();
    } catch (e) {
      window.localStorage.removeItem(STORAGE_KEY);
      setLoading(false);
    }
  }, []);

  const login = (params: { token: string; user: AuthUser }) => {
    setToken(params.token);
    setUser(params.user);
    if (typeof window !== "undefined") {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(params));
    }
  };

  const logout = () => {
    setToken(null);
    setUser(null);
    if (typeof window !== "undefined") {
      window.localStorage.removeItem(STORAGE_KEY);
    }
  };

  const value = useMemo(
    () => ({ user, token, loading, login, logout }),
    [user, token, loading]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuthContext = (): AuthContextValue => {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuthContext must be used within AuthProvider");
  }
  return ctx;
};
