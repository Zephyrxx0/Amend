"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut as firebaseSignOut,
  getIdToken,
  type User as FirebaseUser,
} from "firebase/auth";
import { getFirebaseAuth } from "@/lib/firebase";
import { getClientProfileAction } from "@/app/actions/role";

export interface AuthUser {
  id: string;
  email: string;
  name?: string | null;
  image?: string | null;
  role: "CITIZEN" | "REPAIRER" | "ADMIN";
}

interface AuthContextValue {
  user: AuthUser | null;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

async function createSessionCookie(fbUser: FirebaseUser) {
  const idToken = await getIdToken(fbUser);
  await fetch("/api/auth/session", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ idToken }),
  });
}

async function destroySessionCookie() {
  await fetch("/api/auth/session", { method: "DELETE" });
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const auth = getFirebaseAuth();
    const unsubscribe = onAuthStateChanged(auth, async (fbUser) => {
      if (fbUser) {
        await createSessionCookie(fbUser);
        try {
          const profile = await getClientProfileAction();
          if (profile) {
            setUser({
              id: fbUser.uid,
              email: fbUser.email ?? "",
              name: profile?.name ?? fbUser.displayName,
              image: profile?.image ?? fbUser.photoURL,
              role: profile?.role ?? "CITIZEN",
            });
          } else {
            setUser({
              id: fbUser.uid,
              email: fbUser.email ?? "",
              name: fbUser.displayName,
              image: fbUser.photoURL,
              role: "CITIZEN",
            });
          }
        } catch {
          setUser({
            id: fbUser.uid,
            email: fbUser.email ?? "",
            name: fbUser.displayName,
            image: fbUser.photoURL,
            role: "CITIZEN",
          });
        }
      } else {
        await destroySessionCookie();
        setUser(null);
      }
      setLoading(false);
    });
    return unsubscribe;
  }, []);

  async function signIn(email: string, password: string) {
    await signInWithEmailAndPassword(getFirebaseAuth(), email, password);
  }

  async function signUp(email: string, password: string) {
    const cred = await createUserWithEmailAndPassword(getFirebaseAuth(), email, password);
    const idToken = await getIdToken(cred.user);
    await fetch("/api/user/sync", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${idToken}`,
      },
      body: JSON.stringify({ email: cred.user.email }),
    });
  }

  async function signOut() {
    await firebaseSignOut(getFirebaseAuth());
    await destroySessionCookie();
    setUser(null);
  }

  return (
    <AuthContext.Provider value={{ user, loading, signIn, signUp, signOut }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within an AuthProvider");
  return ctx;
}
