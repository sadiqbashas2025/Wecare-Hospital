import type { AppointmentRecord, ContactSubmission, Doctor } from '../types';

const APPOINTMENTS_KEY = 'wecare_appointments_v1';
const CONTACTS_KEY = 'wecare_contacts_v1';

export function getTodayISO(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getNextAvailableDateForDoctor(doctor: Doctor): string {
  const cursor = new Date();
  for (let i = 0; i < 14; i++) {
    const candidate = new Date(cursor);
    candidate.setDate(cursor.getDate() + i);
    if (doctor.availableDays.includes(candidate.getDay())) {
      const year = candidate.getFullYear();
      const month = String(candidate.getMonth() + 1).padStart(2, '0');
      const day = String(candidate.getDate()).padStart(2, '0');
      return `${year}-${month}-${day}`;
    }
  }
  return getTodayISO();
}

export function isPastDate(dateISO: string): boolean {
  if (!dateISO) return true;
  return dateISO < getTodayISO();
}

export function getDayOfWeekFromISO(dateISO: string): number | null {
  if (!dateISO || !/^\d{4}-\d{2}-\d{2}$/.test(dateISO)) return null;
  const [y, m, d] = dateISO.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  if (Number.isNaN(dt.getTime())) return null;
  return dt.getDay();
}

export function formatReadableDate(dateISO: string): string {
  if (!dateISO || !/^\d{4}-\d{2}-\d{2}$/.test(dateISO)) return dateISO;
  const [y, m, d] = dateISO.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  return dt.toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });
}

export function formatShortDate(dateISO: string): string {
  if (!dateISO || !/^\d{4}-\d{2}-\d{2}$/.test(dateISO)) return dateISO;
  const [y, m, d] = dateISO.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  return dt.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function getDayNameShort(dayIndex: number): string {
  return ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][dayIndex] ?? '';
}

export function generateAppointmentId(existing: AppointmentRecord[]): string {
  const year = new Date().getFullYear();
  const existingIds = new Set(existing.map((a) => a.id));
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  for (let attempt = 0; attempt < 50; attempt++) {
    let suffix = '';
    for (let i = 0; i < 4; i++) {
      suffix += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    const digits = String(Math.floor(10 + Math.random() * 89));
    const candidate = `WC-${year}-${digits}${suffix}`;
    if (!existingIds.has(candidate)) return candidate;
  }
  return `WC-${year}-${Date.now().toString().slice(-6)}`;
}

export function loadAppointments(): AppointmentRecord[] {
  try {
    const raw = localStorage.getItem(APPOINTMENTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed;
  } catch {
    return [];
  }
}

export function saveAppointments(appointments: AppointmentRecord[]): void {
  try {
    localStorage.setItem(APPOINTMENTS_KEY, JSON.stringify(appointments));
  } catch {
    // Storage quota or privacy mode fallback
  }
}

export function isSlotBooked(
  appointments: AppointmentRecord[],
  doctorId: string,
  date: string,
  timeSlot: string
): boolean {
  return appointments.some(
    (appt) =>
      appt.status === 'Confirmed' &&
      appt.doctorId === doctorId &&
      appt.date === date &&
      appt.timeSlot === timeSlot
  );
}

export function validateEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim());
}

export function validatePhone(phone: string): boolean {
  const digits = phone.replace(/\D/g, '');
  return digits.length >= 10 && digits.length <= 15;
}

export function loadContactSubmissions(): ContactSubmission[] {
  try {
    const raw = localStorage.getItem(CONTACTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveContactSubmission(
  submission: Omit<ContactSubmission, 'id' | 'createdAt'>
): ContactSubmission {
  const list = loadContactSubmissions();
  const record: ContactSubmission = {
    ...submission,
    id: `INQ-${Date.now().toString().slice(-6)}`,
    createdAt: new Date().toISOString(),
  };
  try {
    localStorage.setItem(CONTACTS_KEY, JSON.stringify([record, ...list]));
  } catch {
    // Ignore storage error
  }
  return record;
}
