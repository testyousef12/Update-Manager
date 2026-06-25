import { createContext, useContext, useState, useEffect, ReactNode } from "react";
import { doc, onSnapshot, setDoc } from "firebase/firestore";
import { ref as storageRef, uploadBytes, getDownloadURL } from "firebase/storage";
import { db, storage } from "@/lib/firebase";

interface AppContextType {
  backgroundImage: string | null;
  uploadBackground: (file: File, clinicId: string) => Promise<void>;
  clinicId: string | null;
  setClinicId: (id: string) => void;
}

const AppContext = createContext<AppContextType | null>(null);

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used inside AppProvider");
  return ctx;
}

export function AppProvider({ children }: { children: ReactNode }) {
  const [backgroundImage, setBackgroundImage] = useState<string | null>(null);
  const [clinicId, setClinicId] = useState<string | null>(null);

  useEffect(() => {
    if (!clinicId) return;
    const unsub = onSnapshot(doc(db, "clinics", clinicId, "settings", "appearance"), (snap) => {
      if (snap.exists()) {
        setBackgroundImage(snap.data().backgroundImage || null);
      }
    });
    return unsub;
  }, [clinicId]);

  async function uploadBackground(file: File, cId: string) {
    const fileRef = storageRef(storage, `clinics/${cId}/settings/background`);
    await uploadBytes(fileRef, file);
    const url = await getDownloadURL(fileRef);
    await setDoc(doc(db, "clinics", cId, "settings", "appearance"), { backgroundImage: url }, { merge: true });
    setBackgroundImage(url);
  }

  return (
    <AppContext.Provider value={{ backgroundImage, uploadBackground, clinicId, setClinicId }}>
      {children}
    </AppContext.Provider>
  );
}
