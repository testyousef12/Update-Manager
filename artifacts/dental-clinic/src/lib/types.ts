export type UserRole = "superAdmin" | "doctor" | "secretary";

export interface AppUser {
  uid: string;
  email: string;
  name: string;
  role: UserRole;
  specialty?: string;
  phone?: string;
  clinicId: string;
  active: boolean;
  joinedAt: string;
}

export interface Patient {
  id: string;
  name: string;
  phone: string;
  age?: number;
  gender?: "male" | "female";
  address?: string;
  medicalHistory?: string;
  notes?: string;
  treatments?: Treatment[];
  payments?: Payment[];
  createdAt: string;
  lastEditedBy?: string;
  lastEditedAt?: string;
  assignedDoctorId?: string;
  assignedDoctorName?: string;
}

export interface Treatment {
  id: string;
  type: string;
  description?: string;
  cost: number;
  date: string;
  doctorId: string;
  doctorName: string;
}

export interface Payment {
  id: string;
  amount: number;
  date: string;
  method?: string;
  notes?: string;
}

export interface Appointment {
  id: string;
  patientId: string;
  patientName: string;
  doctorId: string;
  doctorName: string;
  date: string;
  time: string;
  status: "scheduled" | "completed" | "cancelled";
  notes?: string;
  treatmentType?: string;
  createdAt: string;
}

export interface WarehouseItem {
  id: string;
  itemType: "medical" | "medicine" | "other";
  customTypeName?: string;
  name: string;
  quantity: number;
  alertThreshold: number;
  costPrice: number;
  supplierName: string;
  supplierPhone: string;
  fullyPaid: boolean;
  remainingAmount?: number;
  notes?: string;
  createdAt: string;
}

export interface Salary {
  id: string;
  employeeName: string;
  monthlysalary: number;
  paidAmount: number;
  paymentDate: string;
  notes?: string;
}

export interface Bill {
  id: string;
  billType: "electricity" | "water" | "rent" | "other";
  customTypeName?: string;
  period: string;
  totalAmount: number;
  paidAmount: number;
  paymentStatus: "paid" | "partial" | "unpaid";
  notes?: string;
  createdAt: string;
}

export interface ClinicSettings {
  backgroundImage?: string;
}
