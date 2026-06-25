import {
  collection,
  doc,
  getDocs,
  getDoc,
  addDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  serverTimestamp,
  Timestamp,
} from 'firebase/firestore';
import { db } from './config';
import type { Patient, Clinic, Secretary, UserProfile, Payment, Branch, BranchMember, WarehouseItem, Salary, Bill, ClinicSettings } from '../types';

// ── Clinics ──────────────────────────────────────────────────────────────────

export async function getClinics(): Promise<Clinic[]> {
  const snap = await getDocs(collection(db, 'clinics'));
  return snap.docs.map((d) => ({ id: d.id, ...d.data() } as Clinic));
}

export async function createClinic(data: Omit<Clinic, 'id'>): Promise<string> {
  const ref = await addDoc(collection(db, 'clinics'), data);
  return ref.id;
}

// ── User Profiles ─────────────────────────────────────────────────────────────

export async function getUserProfile(uid: string): Promise<UserProfile | null> {
  const snap = await getDoc(doc(db, 'users', uid));
  if (!snap.exists()) return null;
  return { uid, ...snap.data() } as UserProfile;
}

export async function setUserProfile(uid: string, data: Omit<UserProfile, 'uid'>): Promise<void> {
  await updateDoc(doc(db, 'users', uid), data as Record<string, unknown>);
}

export async function createUserProfile(uid: string, data: Omit<UserProfile, 'uid'>): Promise<void> {
  const { setDoc } = await import('firebase/firestore');
  await setDoc(doc(db, 'users', uid), data);
}

// ── Secretaries ───────────────────────────────────────────────────────────────

export async function getSecretaries(clinicId: string): Promise<Secretary[]> {
  const q = query(collection(db, 'secretaries'), where('clinicId', '==', clinicId));
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...d.data() } as Secretary));
}

export async function deleteSecretary(id: string): Promise<void> {
  await deleteDoc(doc(db, 'secretaries', id));
}

// ── Patients ──────────────────────────────────────────────────────────────────

function toTs(value: unknown): string {
  if (value instanceof Timestamp) return value.toDate().toISOString();
  if (typeof value === 'string') return value;
  return new Date().toISOString();
}

function mapPatient(id: string, data: Record<string, unknown>): Patient {
  return {
    id,
    clinicId: data.clinicId as string,
    fileNumber: data.fileNumber as number,
    fullName: data.fullName as string,
    gender: data.gender as 'male' | 'female',
    phoneNumber: data.phoneNumber as string,
    backupPhoneNumber: (data.backupPhoneNumber as string) ?? '',
    chronicDiseases: (data.chronicDiseases as string) ?? '',
    pastSurgeries: (data.pastSurgeries as string) ?? '',
    currentMedications: (data.currentMedications as string) ?? '',
    allergies: (data.allergies as string) ?? '',
    isSmoker: (data.isSmoker as boolean) ?? false,
    pregnancyOrBreastfeeding: (data.pregnancyOrBreastfeeding as boolean) ?? false,
    periodDetails: (data.periodDetails as string) ?? '',
    dentalRows: (data.dentalRows as Patient['dentalRows']) ?? [],
    dentalChart: (data.dentalChart as Patient['dentalChart']) ?? {},
    nextAppointmentDate: (data.nextAppointmentDate as string) ?? '',
    nextAppointmentTime: (data.nextAppointmentTime as string) ?? '',
    createdAt: toTs(data.createdAt),
    updatedAt: toTs(data.updatedAt),
  };
}

export async function getPatients(clinicId: string): Promise<Patient[]> {
  const q = query(collection(db, 'patients'), where('clinicId', '==', clinicId));
  const snap = await getDocs(q);
  return snap.docs.map((d) => mapPatient(d.id, d.data() as Record<string, unknown>));
}

export async function getPatient(id: string): Promise<Patient | null> {
  const snap = await getDoc(doc(db, 'patients', id));
  if (!snap.exists()) return null;
  return mapPatient(snap.id, snap.data() as Record<string, unknown>);
}

export async function createPatient(data: Omit<Patient, 'id' | 'createdAt' | 'updatedAt'>): Promise<string> {
  const ref = await addDoc(collection(db, 'patients'), {
    ...data,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  return ref.id;
}

export async function updatePatient(id: string, data: Partial<Patient>): Promise<void> {
  await updateDoc(doc(db, 'patients', id), {
    ...data,
    updatedAt: serverTimestamp(),
  } as Record<string, unknown>);
}

export async function deletePatient(id: string): Promise<void> {
  await deleteDoc(doc(db, 'patients', id));
}

// ── Payments ──────────────────────────────────────────────────────────────────

function mapPayment(id: string, data: Record<string, unknown>): Payment {
  return {
    id,
    clinicId: data.clinicId as string,
    patientId: data.patientId as string,
    patientName: data.patientName as string,
    fileNumber: (data.fileNumber as number) ?? 0,
    amount: (data.amount as number) ?? 0,
    method: data.method as Payment['method'],
    note: (data.note as string) ?? '',
    createdAt: toTs(data.createdAt),
  };
}

export async function getPayments(clinicId: string): Promise<Payment[]> {
  const q = query(
    collection(db, 'payments'),
    where('clinicId', '==', clinicId),
  );
  const snap = await getDocs(q);
  const results = snap.docs.map((d) => mapPayment(d.id, d.data() as Record<string, unknown>));
  return results.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
}

export async function createPayment(data: Omit<Payment, 'id' | 'createdAt'>): Promise<string> {
  const ref = await addDoc(collection(db, 'payments'), {
    ...data,
    createdAt: serverTimestamp(),
  });
  return ref.id;
}

export async function deletePayment(id: string): Promise<void> {
  await deleteDoc(doc(db, 'payments', id));
}

// ── Branches ──────────────────────────────────────────────────────────────────

export async function getBranches(parentDoctorId: string): Promise<Branch[]> {
  const q = query(collection(db, 'branches'), where('parentDoctorId', '==', parentDoctorId));
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...d.data() } as Branch));
}

export async function createBranch(data: Omit<Branch, 'id'>): Promise<string> {
  const ref = await addDoc(collection(db, 'branches'), data);
  return ref.id;
}

export async function deleteBranch(id: string): Promise<void> {
  await deleteDoc(doc(db, 'branches', id));
}

export async function getBranchMembers(branchId: string): Promise<BranchMember[]> {
  const q = query(collection(db, 'branchMembers'), where('branchId', '==', branchId));
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...d.data() } as BranchMember));
}

export async function createBranchMember(data: Omit<BranchMember, 'id'>): Promise<string> {
  const ref = await addDoc(collection(db, 'branchMembers'), data);
  return ref.id;
}

// ── Doctors (additional) ──────────────────────────────────────────────────────

export interface DoctorRecord {
  id: string;
  uid: string;
  email: string;
  displayName: string;
  specialty?: string;
  phone?: string;
  clinicId: string;
  parentDoctorId: string;
  createdAt: string;
}

export async function getDoctors(clinicId: string): Promise<DoctorRecord[]> {
  const q = query(collection(db, 'doctors'), where('clinicId', '==', clinicId));
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...d.data() } as DoctorRecord));
}

export async function deleteDoctor(id: string): Promise<void> {
  await deleteDoc(doc(db, 'doctors', id));
}

// ── Warehouse ─────────────────────────────────────────────────────────────────

export async function getWarehouseItems(clinicId: string): Promise<WarehouseItem[]> {
  const q = query(collection(db, 'warehouse'), where('clinicId', '==', clinicId));
  const snap = await getDocs(q);
  return snap.docs
    .map((d) => ({ id: d.id, ...d.data() } as WarehouseItem))
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
}

export async function createWarehouseItem(data: Omit<WarehouseItem, 'id'>): Promise<string> {
  const ref = await addDoc(collection(db, 'warehouse'), { ...data, createdAt: serverTimestamp() });
  return ref.id;
}

export async function updateWarehouseItem(id: string, data: Partial<WarehouseItem>): Promise<void> {
  await updateDoc(doc(db, 'warehouse', id), data as Record<string, unknown>);
}

export async function deleteWarehouseItem(id: string): Promise<void> {
  await deleteDoc(doc(db, 'warehouse', id));
}

// ── Accounting: Salaries ──────────────────────────────────────────────────────

export async function getSalaries(clinicId: string): Promise<Salary[]> {
  const q = query(collection(db, 'salaries'), where('clinicId', '==', clinicId));
  const snap = await getDocs(q);
  return snap.docs
    .map((d) => ({ id: d.id, ...d.data() } as Salary))
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
}

export async function createSalary(data: Omit<Salary, 'id'>): Promise<string> {
  const ref = await addDoc(collection(db, 'salaries'), { ...data, createdAt: serverTimestamp() });
  return ref.id;
}

export async function deleteSalary(id: string): Promise<void> {
  await deleteDoc(doc(db, 'salaries', id));
}

// ── Accounting: Bills ─────────────────────────────────────────────────────────

export async function getBills(clinicId: string): Promise<Bill[]> {
  const q = query(collection(db, 'bills'), where('clinicId', '==', clinicId));
  const snap = await getDocs(q);
  return snap.docs
    .map((d) => ({ id: d.id, ...d.data() } as Bill))
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
}

export async function createBill(data: Omit<Bill, 'id'>): Promise<string> {
  const ref = await addDoc(collection(db, 'bills'), { ...data, createdAt: serverTimestamp() });
  return ref.id;
}

export async function deleteBill(id: string): Promise<void> {
  await deleteDoc(doc(db, 'bills', id));
}

// ── Clinic Settings (appearance) ─────────────────────────────────────────────

export async function getClinicSettings(clinicId: string): Promise<ClinicSettings> {
  try {
    const snap = await getDoc(doc(db, 'clinicSettings', clinicId));
    if (snap.exists()) return snap.data() as ClinicSettings;
  } catch { /* offline */ }
  const raw = localStorage.getItem(`clinicSettings_${clinicId}`);
  return raw ? JSON.parse(raw) as ClinicSettings : {};
}

export async function saveClinicSettings(clinicId: string, data: ClinicSettings): Promise<void> {
  localStorage.setItem(`clinicSettings_${clinicId}`, JSON.stringify(data));
  try {
    const { setDoc } = await import('firebase/firestore');
    await setDoc(doc(db, 'clinicSettings', clinicId), data, { merge: true });
  } catch { /* offline — saved to localStorage only */ }
}
