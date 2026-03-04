"use client";

import React, { createContext, useContext, useEffect } from "react";
import { useCurrentUser } from "@/lib/query/hooks/auth";
import { User, useUserStore } from "@/lib/store/user-store";

interface AuthContextType {
  isAuthenticated: boolean;
  isLoading: boolean;
  user: User | null;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
};

interface AuthProviderProps {
  children: React.ReactNode;
}

/**
 * When NEXT_PUBLIC_AUTH_ENABLED is not "true", auth is bypassed globally.
 * The provider immediately returns a guest session so the product flow starts
 * without any login wall. All auth code below remains intact — flip the env
 * var to re-enable real authentication.
 */
const AUTH_ENABLED = process.env.NEXT_PUBLIC_AUTH_ENABLED === "true";

const GUEST_USER: User = {
  id: "guest",
  email: "guest@local",
  name: "Guest",
  avatar_url: undefined,
  created_at: new Date().toISOString(),
  updated_at: new Date().toISOString(),
};

export const AuthProvider: React.FC<AuthProviderProps> = ({ children }) => {
  // ── Auth disabled: serve a guest session immediately ──────────────────────
  if (!AUTH_ENABLED) {
    return (
      <AuthContext.Provider
        value={{ isAuthenticated: true, isLoading: false, user: GUEST_USER }}
      >
        {children}
      </AuthContext.Provider>
    );
  }

  // ── Auth enabled: real session management ─────────────────────────────────
  // eslint-disable-next-line react-hooks/rules-of-hooks
  return <AuthProviderReal>{children}</AuthProviderReal>;
};

/** Real auth provider — only mounted when NEXT_PUBLIC_AUTH_ENABLED=true */
const AuthProviderReal: React.FC<AuthProviderProps> = ({ children }) => {
  const { setUser, setLoading, isAuthenticated, user: storeUser } = useUserStore();
  const { data: meData, isLoading } = useCurrentUser();

  useEffect(() => {
    if (meData?.user) {
      const { user, profile } = meData;
      setUser({
        id: user.id,
        email: user.email,
        name: profile?.full_name ?? undefined,
        avatar_url: profile?.avatar_url ?? undefined,
        created_at: user.created_at,
        updated_at: user.updated_at,
      });
    } else if (!isLoading) {
      setUser(null);
    }
  }, [meData, isLoading, setUser]);

  useEffect(() => {
    setLoading(isLoading);
  }, [isLoading, setLoading]);

  return (
    <AuthContext.Provider
      value={{ isAuthenticated, isLoading, user: storeUser }}
    >
      {children}
    </AuthContext.Provider>
  );
};
