export type PageRoute =
  | 'home'
  | 'about'
  | 'departments'
  | 'doctors'
  | 'book'
  | 'contact'
  | 'admin';

export type DepartmentId =
  | 'cardiology'
  | 'neurology'
  | 'orthopedics'
  | 'dermatology'
  | 'pediatrics'
  | 'gynecology'
  | 'general-medicine'
  | 'dentistry'
  | 'ophthalmology'
  | 'ent'
  | 'gastroenterology'
  | 'oncology';

export type DepartmentCategory =
  | 'Surgical & Specialty'
  | 'Internal & Primary'
  | 'Women & Family'
  | 'Sensory & Dental';

export type DepartmentIconName =
  | 'HeartPulse'
  | 'Brain'
  | 'Bone'
  | 'Sparkles'
  | 'Baby'
  | 'Flower2'
  | 'Stethoscope'
  | 'Smile'
  | 'Eye'
  | 'Ear'
  | 'Activity'
  | 'ShieldPlus';

export interface Department {
  id: DepartmentId;
  name: string;
  shortDescription: string;
  fullDescription: string;
  category: DepartmentCategory;
  icon: DepartmentIconName;
  wing: string;
  floor: string;
  services: string[];
  accentBg: string;
  accentText: string;
  imageUrl?: string;
}

export interface Doctor {
  id: string;
  name: string;
  departmentId: DepartmentId;
  specialization: string;
  qualification: string;
  experienceYears: number;
  availabilityLabel: string;
  availableDays: number[]; // 0 = Sun, 1 = Mon ... 6 = Sat
  timeSlots: string[];
  languages: string[];
  education: string;
  bio: string;
  consultationFee: number;
  roomNumber: string;
  featured?: boolean;
  imageUrl?: string;
  avatarTone: 'navy' | 'teal' | 'sky' | 'slate' | 'indigo' | 'cyan';
  initials: string;
}

export interface UserProfile {
  uid: string;
  fullName: string;
  email: string;
  phone: string;
  createdAt?: string;
  updatedAt?: string;
}

export type AppointmentStatus = 'Confirmed' | 'Cancelled' | 'Completed';

export interface AppointmentRecord {
  id: string; // Unique ID e.g. WC-2026-48AB21
  userId: string;
  slotKey: string; // Deterministic doctorId_date_slot key for atomic duplicate prevention
  patientName: string;
  email: string;
  phone: string;
  departmentId: DepartmentId;
  departmentName: string;
  doctorId: string;
  doctorName: string;
  doctorSpecialization: string;
  date: string; // YYYY-MM-DD
  timeSlot: string;
  reason: string;
  createdAt: string; // ISO string for UI display
  status: AppointmentStatus;
  bookedBy?: 'patient' | 'admin';
}

export interface ContactSubmission {
  id: string;
  name: string;
  email: string;
  phone: string;
  subject: string;
  message: string;
  createdAt: string;
}

export interface Testimonial {
  id: string;
  patientName: string;
  location: string;
  department: string;
  rating: number;
  quote: string;
  visitMonth: string;
}
