export type UserRole = 'superadmin' | 'doctor' | 'secretary';

export interface UserProfile {
  uid: string;
  email: string;
  role: UserRole;
  clinicId: string | null;
  displayName: string;
  doctorId?: string;
}

export interface Clinic {
  id: string;
  name: string;
  logoUrl?: string;
  doctorId: string;
  doctorEmail: string;
  doctorName: string;
  createdAt: string;
}

export interface DentalRow {
  id: string;
  date: string;
  toothNo: string;
  diagnosis: string;
  treatmentProcedure: string;
  price: number;
  payment: number;
  remainingAmount: number;
}

export interface Patient {
  id: string;
  clinicId: string;
  fileNumber: number;
  fullName: string;
  gender: 'male' | 'female';
  phoneNumber: string;
  backupPhoneNumber: string;
  chronicDiseases: string;
  pastSurgeries: string;
  currentMedications: string;
  allergies: string;
  isSmoker: boolean;
  pregnancyOrBreastfeeding: boolean;
  periodDetails: string;
  dentalRows: DentalRow[];
  dentalChart?: DentalChartState;
  nextAppointmentDate: string;
  nextAppointmentTime: string;
  createdAt: string;
  updatedAt: string;
  lastEditedBy?: string;
  lastEditedAt?: string;
}

/** 'none' = white, 'treatment' = red (planned), 'done' = green (completed) */
export type ToothStatus = 'none' | 'treatment' | 'done';

export interface ToothState {
  notes: string;
  status: ToothStatus;
  /** @deprecated kept for backward-compat migration */
  workedOn?: boolean;
}

export type DentalChartState = Record<string, ToothState>;

export interface Secretary {
  id: string;
  uid: string;
  email: string;
  displayName: string;
  clinicId: string;
  doctorId: string;
  createdAt: string;
}

export type PaymentMethod = 'cash' | 'bank' | 'paybefore' | 'jowal_pay';

export interface Payment {
  id: string;
  clinicId: string;
  patientId: string;
  patientName: string;
  fileNumber: number;
  amount: number;
  method: PaymentMethod;
  note: string;
  createdAt: string;
}

export interface Branch {
  id: string;
  name: string;
  parentDoctorId: string;
  address?: string;
  phone?: string;
  createdAt: string;
}

export interface BranchMember {
  id: string;
  uid: string;
  branchId: string;
  parentDoctorId: string;
  role: 'doctor' | 'secretary';
  displayName: string;
  email: string;
  createdAt: string;
}

// ─── Extended Patient with audit fields ──────────────────────────────────────

// Extend Patient to track last editor
// Add optional fields to existing Patient interface via augmentation
declare module './index' {}

// ─── Warehouse ───────────────────────────────────────────────────────────────

export type WarehouseItemType = 'medical' | 'medicine' | 'other';

export interface WarehouseItem {
  id: string;
  clinicId: string;
  itemType: WarehouseItemType;
  customTypeName?: string;
  name: string;
  quantity: number;
  alertThreshold: number;
  costPrice: number;
  supplierName: string;
  supplierPhone: string;
  fullyPaid: boolean;
  remainingAmount: number;
  notes?: string;
  createdAt: string;
}

// ─── Accounting ──────────────────────────────────────────────────────────────

export interface Salary {
  id: string;
  clinicId: string;
  employeeName: string;
  monthlySalary: number;
  paidAmount: number;
  paymentDate: string;
  notes?: string;
  createdAt: string;
}

export type BillType = 'electricity' | 'water' | 'rent' | 'other';
export type BillStatus = 'paid' | 'partial' | 'unpaid';

export interface Bill {
  id: string;
  clinicId: string;
  billType: BillType;
  customTypeName?: string;
  period: string;
  totalAmount: number;
  paidAmount: number;
  dueAmount: number;
  paymentStatus: BillStatus;
  notes?: string;
  createdAt: string;
}

// ─── Clinic settings ─────────────────────────────────────────────────────────

export interface ClinicSettings {
  backgroundImage?: string;
  hotSmsToken?: string;
  hotSmsSender?: string;
  hotSmsAutoSend?: boolean;
}
