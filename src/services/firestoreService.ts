import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  where,
  type DocumentData,
  type Unsubscribe,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import type {
  AppointmentRecord,
  AppointmentStatus,
  ContactSubmission,
  DepartmentId,
  UserProfile,
} from '../types';

export const ADMIN_EMAIL = 'darshiainteam@gmail.com';

export function isAdminEmail(email: string | null | undefined): boolean {
  return Boolean(email && email.trim().toLowerCase() === ADMIN_EMAIL);
}

export function buildSlotKey(doctorId: string, date: string, timeSlot: string): string {
  const normalizedSlot = timeSlot.replace(/[^a-zA-Z0-9]/g, '').toUpperCase();
  return `${doctorId}_${date}_${normalizedSlot}`;
}

export function getFriendlyFirebaseError(error: unknown, fallback: string): string {
  const raw = error instanceof Error ? error.message : String(error);

  if (raw.includes('SLOT_ALREADY_BOOKED')) {
    return 'This time slot has already been booked by another patient. Please select a different available time.';
  }

  let message = raw;
  try {
    const parsed = JSON.parse(raw) as { error?: string };
    if (parsed?.error) message = parsed.error;
  } catch {
    // Plain error message
  }

  if (message.includes('Missing or insufficient permissions') || message.includes('permission-denied')) {
    return 'Firestore permissions denied. Please publish the latest firestore.rules in your Firebase Console (Firestore Database → Rules) and verify the admin email if prompted.';
  }
  if (message.includes('the client is offline') || message.includes('unavailable')) {
    return 'Unable to reach Firebase right now. Please check your internet connection and verify Cloud Firestore is enabled.';
  }
  if (message.includes('failed-precondition') || message.includes('not found')) {
    return 'Cloud Firestore database may not be created yet in your Firebase project (wecare-hospitals-aa31c). Please create it in the Firebase Console.';
  }

  return fallback;
}

function timestampToISO(value: unknown): string {
  if (
    value &&
    typeof value === 'object' &&
    'toDate' in value &&
    typeof (value as { toDate: () => Date }).toDate === 'function'
  ) {
    return (value as { toDate: () => Date }).toDate().toISOString();
  }
  if (typeof value === 'string') return value;
  return new Date().toISOString();
}

function mapAppointmentDoc(id: string, data: DocumentData): AppointmentRecord {
  const rawStatus = String(data.status ?? 'Confirmed');
  const status: AppointmentStatus =
    rawStatus === 'Cancelled'
      ? 'Cancelled'
      : rawStatus === 'Completed'
      ? 'Completed'
      : 'Confirmed';

  return {
    id: String(data.id ?? id),
    userId: String(data.userId ?? ''),
    slotKey: String(
      data.slotKey ??
        buildSlotKey(
          String(data.doctorId ?? ''),
          String(data.date ?? ''),
          String(data.timeSlot ?? '')
        )
    ),
    patientName: String(data.patientName ?? ''),
    email: String(data.email ?? ''),
    phone: String(data.phone ?? ''),
    departmentId: data.departmentId as DepartmentId,
    departmentName: String(data.departmentName ?? ''),
    doctorId: String(data.doctorId ?? ''),
    doctorName: String(data.doctorName ?? ''),
    doctorSpecialization: String(data.doctorSpecialization ?? ''),
    date: String(data.date ?? ''),
    timeSlot: String(data.timeSlot ?? ''),
    reason: String(data.reason ?? ''),
    status,
    bookedBy: data.bookedBy === 'admin' ? 'admin' : 'patient',
    createdAt: timestampToISO(data.createdAt),
  };
}

export async function upsertUserProfile(profile: {
  uid: string;
  fullName: string;
  email: string;
  phone: string;
}): Promise<UserProfile> {
  const path = `users/${profile.uid}`;
  const ref = doc(db, 'users', profile.uid);

  try {
    const existing = await getDoc(ref);
    const cleanName = profile.fullName.trim().slice(0, 100);
    const cleanEmail = profile.email.trim().slice(0, 150);
    const cleanPhone = profile.phone.trim().slice(0, 30);

    if (existing.exists()) {
      const data = existing.data();
      const updatedPhone = cleanPhone || String(data.phone ?? '');
      const updatedName = cleanName || String(data.fullName ?? '');
      await setDoc(
        ref,
        {
          uid: profile.uid,
          fullName: updatedName,
          email: cleanEmail || String(data.email ?? ''),
          phone: updatedPhone,
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      );
      return {
        uid: profile.uid,
        fullName: updatedName,
        email: cleanEmail || String(data.email ?? ''),
        phone: updatedPhone,
        createdAt: timestampToISO(data.createdAt),
        updatedAt: new Date().toISOString(),
      };
    }

    await setDoc(ref, {
      uid: profile.uid,
      fullName: cleanName,
      email: cleanEmail,
      phone: cleanPhone,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    return {
      uid: profile.uid,
      fullName: cleanName,
      email: cleanEmail,
      phone: cleanPhone,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function fetchUserProfile(uid: string): Promise<UserProfile | null> {
  const path = `users/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'users', uid));
    if (!snap.exists()) return null;
    const data = snap.data();
    return {
      uid: String(data.uid ?? uid),
      fullName: String(data.fullName ?? ''),
      email: String(data.email ?? ''),
      phone: String(data.phone ?? ''),
      createdAt: timestampToISO(data.createdAt),
      updatedAt: timestampToISO(data.updatedAt),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export function subscribeToUserAppointments(
  userId: string,
  onData: (appointments: AppointmentRecord[]) => void,
  onError: (message: string) => void
): Unsubscribe {
  const path = 'appointments';
  const q = query(collection(db, path), where('userId', '==', userId), limit(100));

  return onSnapshot(
    q,
    (snapshot) => {
      const items = snapshot.docs.map((d) => mapAppointmentDoc(d.id, d.data()));
      items.sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
      onData(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError(getFriendlyFirebaseError(wrapped, 'Could not load your appointments.'));
      }
    }
  );
}

export function subscribeToAllAppointmentsAdmin(
  onData: (appointments: AppointmentRecord[]) => void,
  onError: (message: string) => void
): Unsubscribe {
  const path = 'appointments';
  const q = query(collection(db, path), limit(300));

  return onSnapshot(
    q,
    (snapshot) => {
      const items = snapshot.docs.map((d) => mapAppointmentDoc(d.id, d.data()));
      items.sort((a, b) => {
        if (a.date !== b.date) return a.date < b.date ? 1 : -1;
        return a.createdAt < b.createdAt ? 1 : -1;
      });
      onData(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError(getFriendlyFirebaseError(wrapped, 'Could not load hospital bookings.'));
      }
    }
  );
}

export function subscribeToContactInquiriesAdmin(
  onData: (inquiries: ContactSubmission[]) => void,
  onError: (message: string) => void
): Unsubscribe {
  const path = 'contactInquiries';
  const q = query(collection(db, path), limit(100));

  return onSnapshot(
    q,
    (snapshot) => {
      const items: ContactSubmission[] = snapshot.docs.map((d) => {
        const data = d.data();
        return {
          id: String(data.id ?? d.id),
          name: String(data.name ?? ''),
          email: String(data.email ?? ''),
          phone: String(data.phone ?? ''),
          subject: String(data.subject ?? ''),
          message: String(data.message ?? ''),
          createdAt: timestampToISO(data.createdAt),
        };
      });
      items.sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
      onData(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError(getFriendlyFirebaseError(wrapped, 'Could not load contact inquiries.'));
      }
    }
  );
}

export async function fetchBookedSlotsForDoctorDate(
  doctorId: string,
  date: string
): Promise<string[]> {
  const path = 'bookedSlots';
  try {
    const q = query(
      collection(db, path),
      where('doctorId', '==', doctorId),
      where('date', '==', date),
      limit(40)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => String(d.data().timeSlot ?? ''));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createAppointmentAtomic(
  input: Omit<AppointmentRecord, 'createdAt' | 'status' | 'slotKey'> & {
    status?: AppointmentStatus;
  }
): Promise<AppointmentRecord> {
  const slotKey = buildSlotKey(input.doctorId, input.date, input.timeSlot);
  const appointmentRef = doc(db, 'appointments', input.id);
  const slotRef = doc(db, 'bookedSlots', slotKey);
  const status: AppointmentStatus = input.status ?? 'Confirmed';

  try {
    await runTransaction(db, async (tx) => {
      const existingSlot = await tx.get(slotRef);
      if (existingSlot.exists()) {
        throw new Error('SLOT_ALREADY_BOOKED');
      }

      tx.set(appointmentRef, {
        id: input.id.slice(0, 64),
        userId: input.userId,
        slotKey,
        patientName: input.patientName.trim().slice(0, 100),
        email: input.email.trim().slice(0, 150),
        phone: input.phone.trim().slice(0, 30),
        departmentId: input.departmentId,
        departmentName: input.departmentName.slice(0, 80),
        doctorId: input.doctorId.slice(0, 64),
        doctorName: input.doctorName.slice(0, 100),
        doctorSpecialization: input.doctorSpecialization.slice(0, 100),
        date: input.date,
        timeSlot: input.timeSlot.slice(0, 20),
        reason: input.reason.trim().slice(0, 1000),
        status,
        bookedBy: input.bookedBy === 'admin' ? 'admin' : 'patient',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      tx.set(slotRef, {
        doctorId: input.doctorId.slice(0, 64),
        date: input.date,
        timeSlot: input.timeSlot.slice(0, 20),
        appointmentId: input.id.slice(0, 64),
        userId: input.userId,
        createdAt: serverTimestamp(),
      });
    });

    return {
      ...input,
      slotKey,
      status,
      bookedBy: input.bookedBy === 'admin' ? 'admin' : 'patient',
      createdAt: new Date().toISOString(),
    };
  } catch (error) {
    if (error instanceof Error && error.message === 'SLOT_ALREADY_BOOKED') {
      throw error;
    }
    handleFirestoreError(error, OperationType.CREATE, `appointments/${input.id}`);
  }
}

export async function cancelAppointmentAtomic(appointment: AppointmentRecord): Promise<void> {
  const appointmentRef = doc(db, 'appointments', appointment.id);
  const slotKey =
    appointment.slotKey || buildSlotKey(appointment.doctorId, appointment.date, appointment.timeSlot);
  const slotRef = doc(db, 'bookedSlots', slotKey);

  try {
    await runTransaction(db, async (tx) => {
      const apptSnap = await tx.get(appointmentRef);
      if (!apptSnap.exists()) {
        throw new Error('Appointment record was not found.');
      }
      const slotSnap = await tx.get(slotRef);

      tx.update(appointmentRef, {
        status: 'Cancelled',
        updatedAt: serverTimestamp(),
      });

      if (slotSnap.exists() && slotSnap.data().appointmentId === appointment.id) {
        tx.delete(slotRef);
      }
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `appointments/${appointment.id}`);
  }
}

export async function updateAppointmentAdminAtomic(
  existing: AppointmentRecord,
  updates: {
    patientName: string;
    email: string;
    phone: string;
    departmentId: DepartmentId;
    departmentName: string;
    doctorId: string;
    doctorName: string;
    doctorSpecialization: string;
    date: string;
    timeSlot: string;
    reason: string;
    status: AppointmentStatus;
  },
  adminUid: string
): Promise<void> {
  const appointmentRef = doc(db, 'appointments', existing.id);
  const oldSlotKey =
    existing.slotKey || buildSlotKey(existing.doctorId, existing.date, existing.timeSlot);
  const newSlotKey = buildSlotKey(updates.doctorId, updates.date, updates.timeSlot);
  const oldSlotRef = doc(db, 'bookedSlots', oldSlotKey);
  const newSlotRef = doc(db, 'bookedSlots', newSlotKey);
  const slotChanged = oldSlotKey !== newSlotKey;
  const shouldHoldNewSlot = updates.status === 'Confirmed';

  try {
    await runTransaction(db, async (tx) => {
      const apptSnap = await tx.get(appointmentRef);
      if (!apptSnap.exists()) {
        throw new Error('Appointment record was not found.');
      }

      const oldSlotSnap = await tx.get(oldSlotRef);
      const newSlotSnap = slotChanged ? await tx.get(newSlotRef) : oldSlotSnap;

      if (shouldHoldNewSlot && newSlotSnap.exists() && newSlotSnap.data().appointmentId !== existing.id) {
        throw new Error('SLOT_ALREADY_BOOKED');
      }

      tx.update(appointmentRef, {
        slotKey: newSlotKey,
        patientName: updates.patientName.trim().slice(0, 100),
        email: updates.email.trim().slice(0, 150),
        phone: updates.phone.trim().slice(0, 30),
        departmentId: updates.departmentId,
        departmentName: updates.departmentName.slice(0, 80),
        doctorId: updates.doctorId.slice(0, 64),
        doctorName: updates.doctorName.slice(0, 100),
        doctorSpecialization: updates.doctorSpecialization.slice(0, 100),
        date: updates.date,
        timeSlot: updates.timeSlot.slice(0, 20),
        reason: updates.reason.trim().slice(0, 1000),
        status: updates.status,
        updatedAt: serverTimestamp(),
      });

      if (slotChanged && oldSlotSnap.exists() && oldSlotSnap.data().appointmentId === existing.id) {
        tx.delete(oldSlotRef);
      }

      if (shouldHoldNewSlot) {
        if (!newSlotSnap.exists() || newSlotSnap.data().appointmentId !== existing.id) {
          tx.set(newSlotRef, {
            doctorId: updates.doctorId.slice(0, 64),
            date: updates.date,
            timeSlot: updates.timeSlot.slice(0, 20),
            appointmentId: existing.id.slice(0, 64),
            userId: existing.userId || adminUid,
            createdAt: serverTimestamp(),
          });
        }
      } else if (!slotChanged && oldSlotSnap.exists() && oldSlotSnap.data().appointmentId === existing.id) {
        tx.delete(oldSlotRef);
      }
    });
  } catch (error) {
    if (error instanceof Error && error.message === 'SLOT_ALREADY_BOOKED') {
      throw error;
    }
    handleFirestoreError(error, OperationType.UPDATE, `appointments/${existing.id}`);
  }
}

export async function deleteAppointmentAdminAtomic(appointment: AppointmentRecord): Promise<void> {
  const appointmentRef = doc(db, 'appointments', appointment.id);
  const slotKey =
    appointment.slotKey || buildSlotKey(appointment.doctorId, appointment.date, appointment.timeSlot);
  const slotRef = doc(db, 'bookedSlots', slotKey);

  try {
    await runTransaction(db, async (tx) => {
      const slotSnap = await tx.get(slotRef);
      tx.delete(appointmentRef);
      if (slotSnap.exists() && slotSnap.data().appointmentId === appointment.id) {
        tx.delete(slotRef);
      }
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `appointments/${appointment.id}`);
  }
}

export async function submitContactInquiry(
  submission: Omit<ContactSubmission, 'id' | 'createdAt'>,
  userId?: string | null
): Promise<ContactSubmission> {
  const id = `INQ-${Date.now().toString().slice(-6)}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
  const path = `contactInquiries/${id}`;
  try {
    await setDoc(doc(db, 'contactInquiries', id), {
      id,
      userId: userId ?? null,
      name: submission.name.trim().slice(0, 100),
      email: submission.email.trim().slice(0, 150),
      phone: submission.phone.trim().slice(0, 30),
      subject: submission.subject.trim().slice(0, 100),
      message: submission.message.trim().slice(0, 2000),
      createdAt: serverTimestamp(),
    });
    return {
      ...submission,
      id,
      createdAt: new Date().toISOString(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}
