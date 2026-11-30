export type Role = 'reception' | 'doctor' | 'pharmacy';

export interface User {
  id: number;
  username: string;
  first_name: string;
  last_name: string;
  full_name: string;
  email: string;
  user_type: string;
  role: Role;
  new_appointments_count?: number;
}

export interface Department { id: number; department_name: string; description: string }

export interface Patient {
  id: number;
  patient_id: string;
  patient_name: string;
  patient_address: string;
  mobile_number: string;
  email: string;
}

export interface DoctorBrief { id: number; username: string; full_name: string }

export interface Doctor extends DoctorBrief {
  first_name: string;
  last_name: string;
  email: string;
  department: Department | null;
}

export interface Appointment {
  id: number;
  token_number: string;
  appointment_date: string;
  patient: Patient;
  department: Department;
  doctor: DoctorBrief;
  consulted?: boolean;
}

export interface Consultation {
  id: number;
  timestamp: string;
  illness: string;
  medicine_name: string;
  consumption_time: string;
  appointment: Omit<Appointment, 'consulted'>;
}

export interface Reassignment {
  id: number;
  patient: Patient;
  current_doctor: DoctorBrief;
  new_doctor: DoctorBrief;
  department: Department | null;
  illness: string | null;
  medicine_name: string | null;
  consumption_time: string | null;
  reassignment_date: string;
  reason: string | null;
  consulted: boolean;
}

export interface Medicine {
  id: number;
  name: string;
  description: string;
  quantity: number;
  price: string;
  expiry_date: string;
  added_on: string;
  is_low_stock: boolean;
}

export interface BillItem {
  id: number;
  medicine: { id: number; name: string };
  quantity: number;
  price: string;
  subtotal: string;
}

export interface Bill {
  id: number;
  patient: Patient;
  created_at: string;
  total_amount: string;
  items: BillItem[];
}
