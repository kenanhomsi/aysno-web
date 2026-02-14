"use client";

import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import type { AppUser } from "@/types/database";
import type { User, Session } from "@supabase/supabase-js";

/** Persisted slice: only serializable auth data for reload survival */
interface PersistedAuthState {
  appUser: AppUser | null;
}

interface AuthState extends PersistedAuthState {
  session: Session | null;
  user: User | null;
  loading: boolean;
  setAuth: (session: Session | null, user: User | null, appUser: AppUser | null) => void;
  setAppUser: (appUser: AppUser | null) => void;
  setLoading: (loading: boolean) => void;
  clearAuth: () => void;
}

const initialAuth = {
  session: null,
  user: null,
  appUser: null,
  loading: true,
};

function getStorage() {
  if (typeof window === "undefined") {
    return {
      getItem: () => null,
      setItem: () => {},
      removeItem: () => {},
    };
  }
  return localStorage;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      ...initialAuth,
      setAuth: (session, user, appUser) =>
        set({ session, user, appUser, loading: false }),
      setAppUser: (appUser) => set({ appUser }),
      setLoading: (loading) => set({ loading }),
      clearAuth: () =>
        set({
          ...initialAuth,
          loading: false,
        }),
    }),
    {
      name: "crm-auth-storage",
      storage: createJSONStorage<PersistedAuthState>(() => getStorage()),
      partialize: (state) => ({ appUser: state.appUser }),
      merge: (persisted, current) => ({
        ...current,
        ...(persisted && typeof persisted === "object" && "appUser" in persisted
          ? { appUser: (persisted as PersistedAuthState).appUser as AppUser | null }
          : {}),
      }),
    }
  )
);

/**
 * Hard safety timeout: if `loading` is still true after 5 seconds,
 * force it to false so the UI is never stuck on a spinner forever.
 * This is a last-resort guard; normally the AuthProvider resolves
 * loading within ~200ms.
 */
if (typeof window !== "undefined") {
  const HARD_TIMEOUT_MS = 5000;
  setTimeout(() => {
    const state = useAuthStore.getState();
    if (state.loading) {
      console.warn(
        "[authStore] loading stuck after %dms — forcing loading: false",
        HARD_TIMEOUT_MS
      );
      state.clearAuth();
    }
  }, HARD_TIMEOUT_MS);
}
