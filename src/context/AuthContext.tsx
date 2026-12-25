"use client";

import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { authAdapter } from "@/data";
import { IS_DEMO } from "@/lib/env";
import { getCurrentUserBundle, logoutUser } from "@/services/auth.service";
import type { AppUser, StudentProfile, UmkmProfile } from "@/types";

interface AuthContextValue {
  uid: string | null;
  user: AppUser | null;
  studentProfile: StudentProfile | null;
  umkmProfile: UmkmProfile | null;
  loading: boolean;
  isDemo: boolean;
  refresh: () => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [uid, setUid] = useState<string | null>(null);
  const [user, setUser] = useState<AppUser | null>(null);
  const [studentProfile, setStudentProfile] = useState<StudentProfile | null>(null);
  const [umkmProfile, setUmkmProfile] = useState<UmkmProfile | null>(null);
  const [loading, setLoading] = useState(true);

  const loadBundle = useCallback(async (targetUid: string | null) => {
    if (!targetUid) {
      setUser(null);
      setStudentProfile(null);
      setUmkmProfile(null);
      setLoading(false);
      return;
    }
    try {
      let bundle = await getCurrentUserBundle(targetUid);
      // Jika baru saja daftar dan dokumen batch baru ditulis, coba ulang sekali singkat
      if (!bundle.user) {
        await new Promise((r) => setTimeout(r, 350));
        bundle = await getCurrentUserBundle(targetUid);
      }
      setUser(bundle.user);
      setStudentProfile(bundle.studentProfile);
      setUmkmProfile(bundle.umkmProfile);
    } catch {
      setUser(null);
      setStudentProfile(null);
      setUmkmProfile(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const unsub = authAdapter.onAuthChange((nextUid) => {
      setUid(nextUid);
      setLoading(true);
      void loadBundle(nextUid);
    });
    return unsub;
  }, [loadBundle]);

  const refresh = useCallback(async () => {
    const current = authAdapter.currentUid();
    setUid(current);
    await loadBundle(current);
  }, [loadBundle]);

  const signOut = useCallback(async () => {
    await logoutUser();
    setUid(null);
    setUser(null);
    setStudentProfile(null);
    setUmkmProfile(null);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        uid,
        user,
        studentProfile,
        umkmProfile,
        loading,
        isDemo: IS_DEMO,
        refresh,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth harus digunakan di dalam AuthProvider.");
  return ctx;
}
