import { createContext, useContext, useState, useEffect, ReactNode } from "react";
import {
  signInWithEmailAndPassword,
  signOut as firebaseSignOut,
  onAuthStateChanged,
  User as FirebaseUser,
  createUserWithEmailAndPassword,
} from "firebase/auth";
import { doc, getDoc, setDoc, collection, query, where, getDocs } from "firebase/firestore";
import { auth, db } from "@/lib/firebase";
import { AppUser } from "@/lib/types";

interface AuthContextType {
  currentUser: FirebaseUser | null;
  appUser: AppUser | null;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
  createDoctor: (data: {
    email: string;
    password: string;
    name: string;
    specialty: string;
    phone: string;
    clinicId: string;
  }) => Promise<void>;
  createSecretary: (data: {
    email: string;
    password: string;
    name: string;
    phone: string;
    clinicId: string;
  }) => Promise<void>;
}

const AuthContext = createContext<AuthContextType | null>(null);

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [currentUser, setCurrentUser] = useState<FirebaseUser | null>(null);
  const [appUser, setAppUser] = useState<AppUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      setCurrentUser(user);
      if (user) {
        const userDoc = await getDoc(doc(db, "users", user.uid));
        if (userDoc.exists()) {
          setAppUser(userDoc.data() as AppUser);
        }
      } else {
        setAppUser(null);
      }
      setLoading(false);
    });
    return unsub;
  }, []);

  async function signIn(email: string, password: string) {
    await signInWithEmailAndPassword(auth, email, password);
  }

  async function signOut() {
    await firebaseSignOut(auth);
  }

  async function createDoctor(data: {
    email: string;
    password: string;
    name: string;
    specialty: string;
    phone: string;
    clinicId: string;
  }) {
    const cred = await createUserWithEmailAndPassword(auth, data.email, data.password);
    const newUser: AppUser = {
      uid: cred.user.uid,
      email: data.email,
      name: data.name,
      role: "doctor",
      specialty: data.specialty,
      phone: data.phone,
      clinicId: data.clinicId,
      active: true,
      joinedAt: new Date().toLocaleDateString("ar-EG"),
    };
    await setDoc(doc(db, "users", cred.user.uid), newUser);
  }

  async function createSecretary(data: {
    email: string;
    password: string;
    name: string;
    phone: string;
    clinicId: string;
  }) {
    const cred = await createUserWithEmailAndPassword(auth, data.email, data.password);
    const newUser: AppUser = {
      uid: cred.user.uid,
      email: data.email,
      name: data.name,
      role: "secretary",
      phone: data.phone,
      clinicId: data.clinicId,
      active: true,
      joinedAt: new Date().toLocaleDateString("ar-EG"),
    };
    await setDoc(doc(db, "users", cred.user.uid), newUser);
  }

  return (
    <AuthContext.Provider
      value={{ currentUser, appUser, loading, signIn, signOut, createDoctor, createSecretary }}
    >
      {children}
    </AuthContext.Provider>
  );
}
