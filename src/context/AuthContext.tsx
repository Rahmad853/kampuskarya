"use client";

import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { authAdapter } from "@/data";
import type { AuthSessionProfile } from "@/data/types";
import { requiresEmailVerification } from "@/lib/auth-policy";
import { IS_DEMO } from "@/lib/env";
import { checkEmailVerificationStatus, getCurrentUserBundle, logoutUser } from "@/services/auth.service";
import type { AppUser, StudentProfile, UmkmProfile } from "@/types";

interface AuthContextValue {
  uid: string | null;
  authProfile: AuthSessionProfile | null;
  emailVerified: boolean;
  authProviders: string[];
  needsProfileCompletion: boolean;
  needsEmailVerification: boolean;
  user: AppUser | null;
  studentProfile: StudentProfile | null;
  umkmProfile: UmkmProfile | null;
  loading: boolean;
  isDemo: boolean;
  refresh: () => Promise<void>;
  reloadAuth: () => Promise<AuthSessionProfile | null>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [uid, setUid] = useState<string | null>(null);
  const [authProfile, setAuthProfile] = useState<AuthSessionProfile | null>(null);
  const [user, setUser] = useState<AppUser | null>(null);
  const [studentProfile, setStudentProfile] = useState<StudentProfile | null>(null);
  const [umkmProfile, setUmkmProfile] = useState<UmkmProfile | null>(null);
  const [loading, setLoading] = useState(true);

  const loadBundle = useCallback(async (targetUid: string | null) => {
    setAuthProfile(targetUid ? authAdapter.getCurrentAuthProfile() : null);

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
      setAuthProfile(authAdapter.getCurrentAuthProfile());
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

  const reloadAuth = useCallback(async () => {
    const updated = await checkEmailVerificationStatus();
    setAuthProfile(updated);
    const current = authAdapter.currentUid();
    setUid(current);
    if (current) {
      await loadBundle(current);
    }
    return updated;
  }, [loadBundle]);

  const signOut = useCallback(async () => {
    await logoutUser();
    setUid(null);
    setAuthProfile(null);
    setUser(null);
    setStudentProfile(null);
    setUmkmProfile(null);
  }, []);

  const emailVerified = authProfile?.emailVerified ?? false;
  const authProviders = authProfile?.providers ?? [];
  const needsProfileCompletion = Boolean(uid && !loading && !user);
  const needsEmailVerification = Boolean(
    user && requiresEmailVerification({ role: user.role, emailVerified }),
  );

  return (
    <AuthContext.Provider
      value={{
        uid,
        authProfile,
        emailVerified,
        authProviders,
        needsProfileCompletion,
        needsEmailVerification,
        user,
        studentProfile,
        umkmProfile,
        loading,
        isDemo: IS_DEMO,
        refresh,
        reloadAuth,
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
