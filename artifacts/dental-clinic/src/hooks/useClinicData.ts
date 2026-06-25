import { useState, useEffect } from "react";
import {
  collection,
  onSnapshot,
  addDoc,
  updateDoc,
  deleteDoc,
  doc,
  query,
  orderBy,
  serverTimestamp,
  Timestamp,
} from "firebase/firestore";
import { db } from "@/lib/firebase";
import { Patient, Appointment, WarehouseItem, Salary, Bill, AppUser } from "@/lib/types";

export function useCollection<T>(path: string) {
  const [data, setData] = useState<T[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!path) return;
    const q = query(collection(db, path));
    const unsub = onSnapshot(q, (snap) => {
      setData(snap.docs.map((d) => ({ id: d.id, ...d.data() } as T)));
      setLoading(false);
    });
    return unsub;
  }, [path]);

  return { data, loading };
}

export function usePatients(clinicId: string) {
  return useCollection<Patient>(`clinics/${clinicId}/patients`);
}

export function useAppointments(clinicId: string) {
  return useCollection<Appointment>(`clinics/${clinicId}/appointments`);
}

export function useWarehouse(clinicId: string) {
  return useCollection<WarehouseItem>(`clinics/${clinicId}/warehouse`);
}

export function useSalaries(clinicId: string) {
  return useCollection<Salary>(`clinics/${clinicId}/accounting/salaries/list`);
}

export function useBills(clinicId: string) {
  return useCollection<Bill>(`clinics/${clinicId}/accounting/bills/list`);
}

export function useDoctors(clinicId: string) {
  const [data, setData] = useState<AppUser[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!clinicId) return;
    const q = query(collection(db, "users"));
    const unsub = onSnapshot(q, (snap) => {
      const docs = snap.docs
        .map((d) => ({ ...d.data() } as AppUser))
        .filter((u) => u.clinicId === clinicId && u.role === "doctor");
      setData(docs);
      setLoading(false);
    });
    return unsub;
  }, [clinicId]);

  return { data, loading };
}

export async function addItem<T extends object>(path: string, data: T) {
  return addDoc(collection(db, path), { ...data, createdAt: new Date().toISOString() });
}

export async function updateItem(path: string, id: string, data: Partial<Record<string, unknown>>) {
  return updateDoc(doc(db, path, id), data);
}

export async function deleteItem(path: string, id: string) {
  return deleteDoc(doc(db, path, id));
}
