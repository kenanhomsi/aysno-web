"use client";

import {
  createContext,
  useContext,
  useCallback,
  useEffect,
  type ReactNode,
} from "react";
import type { Session } from "@supabase/supabase-js";
import type { AppUser } from "@/types/database";
import { queryClient } from "@/lib/queryClient";
import { createClient } from "@/lib/supabase/client";
import { useAuthStore } from "@/stores/authStore";

interface AuthActionsType {
  signIn: (
    email: string,
    password: string
  ) => Promise<{ error: { message: string } | null }>;
  signUp: (
    email: string,
    password: string,
    fullName: string
  ) => Promise<{ error: { message: string } | null }>;
  signOut: () => Promise<void>;
  refreshAppUser: () => Promise<void>;
}

const AuthActionsContext = createContext<AuthActionsType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const supabase = createClient();
  const { setAuth, setAppUser, setLoading, clearAuth, user } = useAuthStore();

  const fetchAppUser = useCallback(
    async (userId: string): Promise<AppUser | null> => {
      const { data, error } = await supabase
        .from("app_user")
        .select("*")
        .eq("id", userId)
        .single();
      if (error || !data) return null;
      return data as AppUser;
    },
    [supabase]
  );

  const refreshAppUser = useCallback(async () => {
    if (user?.id) {
      const app = await fetchAppUser(user.id);
      setAppUser(app);
    } else {
      setAppUser(null);
    }
  }, [user, fetchAppUser, setAppUser]);

  useEffect(() => {
    let active = true;

    /**
     * Shared helper that resolves auth state from a session object.
     * Reads the Zustand store directly to avoid acting on stale closures.
     */
    async function resolveSession(session: Session | null) {
      try {
        const appUser = session?.user?.id
          ? await fetchAppUser(session.user.id)
          : null;
        if (!active) return;
        setAuth(session, session?.user ?? null, appUser);
      } catch {
        if (active) clearAuth();
      }
    }

    // 1. Subscribe to auth state changes (sign-in, sign-out, token refresh).
    //    onAuthStateChange *should* emit INITIAL_SESSION synchronously, but
    //    React 19 concurrent re-mounts can cause the async callback to be
    //    discarded (the `active` flag becomes false mid-flight), and the
    //    second subscription may not re-emit INITIAL_SESSION for the same
    //    singleton client — leaving `loading: true` forever.
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!active) return;
      resolveSession(session);
    });

    // 2. Safety net: if INITIAL_SESSION was lost (React strict-mode double
    //    effect, concurrent re-mount, or slow network), explicitly check the
    //    current session after a short delay. The guard on `loading` ensures
    //    this is a no-op if onAuthStateChange already resolved things.
    const safetyTimer = setTimeout(async () => {
      if (!active || !useAuthStore.getState().loading) return;
      try {
        const {
          data: { session },
        } = await supabase.auth.getSession();
        if (!active || !useAuthStore.getState().loading) return;
        await resolveSession(session);
      } catch {
        if (active && useAuthStore.getState().loading) clearAuth();
      }
    }, 150);

    return () => {
      active = false;
      clearTimeout(safetyTimer);
      subscription.unsubscribe();
    };
  }, [supabase.auth, fetchAppUser, setAuth, clearAuth]);

  const signIn = useCallback(
    async (email: string, password: string) => {
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });
      if (error) {
        return { error: { message: error.message } };
      }
      if (data.user?.id) {
        const app = await fetchAppUser(data.user.id);
        setAppUser(app);
      }
      return { error: null };
    },
    [supabase.auth, fetchAppUser, setAppUser]
  );

  const signUp = useCallback(
    async (email: string, password: string, fullName: string) => {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: { data: { full_name: fullName } },
      });
      if (error) {
        return { error: { message: error.message } };
      }
      if (data.user?.id) {
        const app = await fetchAppUser(data.user.id);
        setAppUser(app);
      }
      return { error: null };
    },
    [supabase.auth, fetchAppUser, setAppUser]
  );

  const signOut = useCallback(async () => {
    await supabase.auth.signOut();
    queryClient.clear();
    clearAuth();
    window.location.href = "/login";
  }, [supabase.auth, clearAuth]);

  return (
    <AuthActionsContext.Provider
      value={{ signIn, signUp, signOut, refreshAppUser }}
    >
      {children}
    </AuthActionsContext.Provider>
  );
}

export function useAuth() {
  const store = useAuthStore();
  const actions = useContext(AuthActionsContext);
  if (actions === undefined) {
    throw new Error("useAuth must be used within AuthProvider");
  }
  return { ...store, ...actions };
}
