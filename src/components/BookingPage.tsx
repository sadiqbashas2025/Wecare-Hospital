import { useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  AlertCircle,
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  FileText,
  Loader2,
  LogOut,
  MapPin,
  Printer,
  Search,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import type { AppointmentRecord, DepartmentId } from '../types';
import {
  DEPARTMENTS,
  getDepartmentById,
  getDoctorById,
  getDoctorsByDepartment,
} from '../data/hospitalData';
import {
  formatReadableDate,
  formatShortDate,
  generateAppointmentId,
  getDayNameShort,
  getDayOfWeekFromISO,
  getNextAvailableDateForDoctor,
  getTodayISO,
  isPastDate,
  validateEmail,
  validatePhone,
} from '../utils/storage';
import {
  cancelAppointmentAtomic,
  createAppointmentAtomic,
  fetchBookedSlotsForDoctorDate,
  getFriendlyFirebaseError,
  upsertUserProfile,
} from '../services/firestoreService';
import { useAuth } from '../contexts/AuthContext';
import { DoctorAvatar } from './DoctorAvatar';
import { AuthFormCard } from './AuthFormCard';
import { FirestoreRulesNotice } from './FirestoreRulesNotice';

interface BookingPageProps {
  appointments: AppointmentRecord[];
  appointmentsLoading: boolean;
  appointmentsError: string | null;
  initialDepartmentId?: DepartmentId;
  initialDoctorId?: string;
  initialTab?: 'book' | 'lookup';
  onRetryFirestore?: () => void;
}

interface FormErrors {
  patientName?: string;
  email?: string;
  phone?: string;
  departmentId?: string;
  doctorId?: string;
  date?: string;
  timeSlot?: string;
  reason?: string;
  general?: string;
}

export function BookingPage({
  appointments,
  appointmentsLoading,
  appointmentsError,
  initialDepartmentId,
  initialDoctorId,
  initialTab = 'book',
  onRetryFirestore,
}: BookingPageProps) {
  const {
    user,
    profile,
    authReady,
    firestorePermissionDenied,
    markPermissionDenied,
    signOutUser,
    updateLocalProfile,
  } = useAuth();

  const [activeTab, setActiveTab] = useState<'book' | 'lookup'>(initialTab);

  const defaultDeptId: DepartmentId = initialDepartmentId ?? 'cardiology';
  const defaultDoctors = getDoctorsByDepartment(defaultDeptId);
  const initialDoc =
    initialDoctorId && getDoctorById(initialDoctorId)?.departmentId === defaultDeptId
      ? getDoctorById(initialDoctorId)
      : defaultDoctors[0];

  const [patientName, setPatientName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [departmentId, setDepartmentId] = useState<DepartmentId>(defaultDeptId);
  const [doctorId, setDoctorId] = useState<string>(initialDoc?.id ?? '');
  const [date, setDate] = useState<string>(() =>
    initialDoc ? getNextAvailableDateForDoctor(initialDoc) : getTodayISO()
  );
  const [timeSlot, setTimeSlot] = useState<string>('');
  const [reason, setReason] = useState('');
  const [errors, setErrors] = useState<FormErrors>({});
  const [confirmedBooking, setConfirmedBooking] = useState<AppointmentRecord | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [copiedId, setCopiedId] = useState(false);

  // Remote booked slots for currently selected doctor + date
  const [remoteBookedSlots, setRemoteBookedSlots] = useState<string[]>([]);
  const [slotsLoading, setSlotsLoading] = useState(false);
  const [slotsError, setSlotsError] = useState<string | null>(null);

  // Lookup tab state
  const [lookupQuery, setLookupQuery] = useState('');
  const [cancelTargetId, setCancelTargetId] = useState<string | null>(null);
  const [cancellingId, setCancellingId] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  // Sync tab prop
  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);

  // Pre-fill patient fields from signed-in Firebase profile
  useEffect(() => {
    if (!user) return;
    setPatientName((prev) => prev || profile?.fullName || user.displayName || '');
    setEmail((prev) => prev || profile?.email || user.email || '');
    setPhone((prev) => prev || profile?.phone || '');
  }, [user, profile]);

  // Sync incoming preselection when navigating from Doctors / Departments
  useEffect(() => {
    if (!initialDepartmentId && !initialDoctorId) return;
    const targetDoc = initialDoctorId ? getDoctorById(initialDoctorId) : undefined;
    const targetDept: DepartmentId =
      targetDoc?.departmentId ?? initialDepartmentId ?? 'cardiology';
    const docsInDept = getDoctorsByDepartment(targetDept);
    const chosenDoc = targetDoc ?? docsInDept[0];

    setDepartmentId(targetDept);
    setDoctorId(chosenDoc?.id ?? '');
    if (chosenDoc) {
      setDate(getNextAvailableDateForDoctor(chosenDoc));
    }
    setTimeSlot('');
    setErrors({});
    setConfirmedBooking(null);
  }, [initialDepartmentId, initialDoctorId]);

  const departmentDoctors = useMemo(
    () => getDoctorsByDepartment(departmentId),
    [departmentId]
  );

  const selectedDoctor = useMemo(() => getDoctorById(doctorId), [doctorId]);
  const selectedDepartment = useMemo(() => getDepartmentById(departmentId), [departmentId]);

  const selectedWeekday = getDayOfWeekFromISO(date);
  const isDoctorAvailableOnDate =
    selectedDoctor && selectedWeekday !== null
      ? selectedDoctor.availableDays.includes(selectedWeekday)
      : true;

  // Fetch booked slots from Firestore whenever signed-in user changes doctor or date
  useEffect(() => {
    let active = true;
    if (!user || !selectedDoctor || !date || isPastDate(date) || !isDoctorAvailableOnDate) {
      setRemoteBookedSlots([]);
      setSlotsError(null);
      return;
    }

    setSlotsLoading(true);
    setSlotsError(null);
    fetchBookedSlotsForDoctorDate(selectedDoctor.id, date)
      .then((slots) => {
        if (!active) return;
        setRemoteBookedSlots(slots);
      })
      .catch((err) => {
        if (!active) return;
        setRemoteBookedSlots([]);
        const msg = getFriendlyFirebaseError(
          err,
          'Could not verify existing booked slots right now.'
        );
        if (msg.includes('permissions denied')) {
          markPermissionDenied();
        }
        setSlotsError(msg);
      })
      .finally(() => {
        if (active) setSlotsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [user, selectedDoctor, date, isDoctorAvailableOnDate, appointments.length]);

  const bookedSlotsSet = useMemo(() => {
    const set = new Set<string>(remoteBookedSlots);
    if (selectedDoctor && date) {
      for (const appt of appointments) {
        if (
          appt.status === 'Confirmed' &&
          appt.doctorId === selectedDoctor.id &&
          appt.date === date
        ) {
          set.add(appt.timeSlot);
        }
      }
    }
    return set;
  }, [remoteBookedSlots, appointments, selectedDoctor, date]);

  const availableSlotInfo = useMemo(() => {
    if (!selectedDoctor || !date || isPastDate(date) || !isDoctorAvailableOnDate) {
      return [];
    }
    return selectedDoctor.timeSlots.map((slot) => ({
      slot,
      booked: bookedSlotsSet.has(slot),
    }));
  }, [selectedDoctor, date, bookedSlotsSet, isDoctorAvailableOnDate]);

  const handleDepartmentChange = (nextDept: DepartmentId) => {
    setDepartmentId(nextDept);
    const docs = getDoctorsByDepartment(nextDept);
    const firstDoc = docs[0];
    setDoctorId(firstDoc?.id ?? '');
    if (firstDoc) {
      setDate(getNextAvailableDateForDoctor(firstDoc));
    }
    setTimeSlot('');
    setErrors((prev) => ({
      ...prev,
      departmentId: undefined,
      doctorId: undefined,
      timeSlot: undefined,
      general: undefined,
    }));
  };

  const handleDoctorChange = (nextDoctorId: string) => {
    setDoctorId(nextDoctorId);
    const doc = getDoctorById(nextDoctorId);
    if (doc) {
      const weekday = getDayOfWeekFromISO(date);
      if (weekday === null || isPastDate(date) || !doc.availableDays.includes(weekday)) {
        setDate(getNextAvailableDateForDoctor(doc));
      }
    }
    setTimeSlot('');
    setErrors((prev) => ({
      ...prev,
      doctorId: undefined,
      timeSlot: undefined,
      general: undefined,
    }));
  };

  const handleDateChange = (nextDate: string) => {
    setDate(nextDate);
    setTimeSlot('');
    setErrors((prev) => ({
      ...prev,
      date: undefined,
      timeSlot: undefined,
      general: undefined,
    }));
  };

  const handleCopyId = async (id: string) => {
    try {
      await navigator.clipboard.writeText(id);
      setCopiedId(true);
      setTimeout(() => setCopiedId(false), 2000);
    } catch {
      // Clipboard blocked in restricted contexts
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setActionError(null);

    const nextErrors: FormErrors = {};

    if (patientName.trim().length < 2) {
      nextErrors.patientName = 'Please enter the patient’s full name.';
    }
    if (!email.trim()) {
      nextErrors.email = 'Please enter an email address.';
    } else if (!validateEmail(email)) {
      nextErrors.email = 'Please enter a valid email address (e.g. name@example.com).';
    }
    if (!phone.trim()) {
      nextErrors.phone = 'Please enter a contact phone number.';
    } else if (!validatePhone(phone)) {
      nextErrors.phone = 'Please enter a valid phone number with at least 10 digits.';
    }
    if (!selectedDepartment) {
      nextErrors.departmentId = 'Please select a medical department.';
    }
    if (!selectedDoctor || selectedDoctor.departmentId !== departmentId) {
      nextErrors.doctorId = 'Please select a doctor belonging to this department.';
    }
    if (!date) {
      nextErrors.date = 'Please choose an appointment date.';
    } else if (isPastDate(date)) {
      nextErrors.date = 'Past dates cannot be booked. Please select today or a future date.';
    } else if (selectedDoctor && !isDoctorAvailableOnDate) {
      nextErrors.date = `${selectedDoctor.name} does not consult on ${
        selectedWeekday !== null ? getDayNameShort(selectedWeekday) : 'this day'
      }. Please pick one of their available days.`;
    }
    if (!timeSlot) {
      nextErrors.timeSlot = 'Please select an available time slot.';
    } else if (bookedSlotsSet.has(timeSlot)) {
      nextErrors.timeSlot =
        'This time slot has already been booked. Please choose another available time.';
      nextErrors.general =
        'Duplicate booking prevented: the selected doctor already has a confirmed appointment at this date and time.';
    }
    if (reason.trim().length < 5) {
      nextErrors.reason =
        'Please briefly describe the reason for your visit (at least 5 characters).';
    }

    if (Object.keys(nextErrors).length > 0) {
      if (!nextErrors.general) {
        nextErrors.general =
          'Please review the highlighted fields before submitting your appointment.';
      }
      setErrors(nextErrors);
      return;
    }

    if (!selectedDoctor || !selectedDepartment) return;

    setSubmitting(true);
    setErrors({});

    try {
      const appointmentId = generateAppointmentId(appointments);
      const record = await createAppointmentAtomic({
        id: appointmentId,
        userId: user.uid,
        patientName: patientName.trim(),
        email: email.trim(),
        phone: phone.trim(),
        departmentId: selectedDepartment.id,
        departmentName: selectedDepartment.name,
        doctorId: selectedDoctor.id,
        doctorName: selectedDoctor.name,
        doctorSpecialization: selectedDoctor.specialization,
        date,
        timeSlot,
        reason: reason.trim(),
      });

      // Keep user's Firestore profile phone/name up to date
      try {
        const updatedProfile = await upsertUserProfile({
          uid: user.uid,
          fullName: patientName.trim(),
          email: user.email ?? email.trim(),
          phone: phone.trim(),
        });
        updateLocalProfile(updatedProfile);
      } catch {
        // Non-blocking profile sync
      }

      setRemoteBookedSlots((prev) => (prev.includes(timeSlot) ? prev : [...prev, timeSlot]));
      setConfirmedBooking(record);
      setTimeSlot('');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      const msg = getFriendlyFirebaseError(
        err,
        'Could not save your appointment. Please try again.'
      );
      if (msg.includes('permissions denied')) {
        markPermissionDenied();
      }
      setErrors({
        general: msg,
        timeSlot: msg.includes('already been booked')
          ? 'Please pick another available time slot.'
          : undefined,
      });
      // Refresh slot state in case someone just booked it (skip if rules are missing)
      if (!msg.includes('permissions denied')) {
        try {
          const refreshed = await fetchBookedSlotsForDoctorDate(selectedDoctor.id, date);
          setRemoteBookedSlots(refreshed);
        } catch {
          // Ignore secondary refresh error
        }
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleCancelConfirmed = async (appt: AppointmentRecord) => {
    setCancellingId(appt.id);
    setActionError(null);
    try {
      await cancelAppointmentAtomic(appt);
      setCancelTargetId(null);
      setStatusMessage(
        `Appointment ${appt.id} has been cancelled and the time slot is now open again.`
      );
    } catch (err) {
      setActionError(
        getFriendlyFirebaseError(err, 'Could not cancel this appointment. Please try again.')
      );
    } finally {
      setCancellingId(null);
    }
  };

  const resetForNewBooking = () => {
    setConfirmedBooking(null);
    setReason('');
    setTimeSlot('');
    setErrors({});
  };

  const filteredBookings = useMemo(() => {
    const q = lookupQuery.trim().toLowerCase();
    if (!q) return appointments;
    return appointments.filter(
      (a) =>
        a.id.toLowerCase().includes(q) ||
        a.patientName.toLowerCase().includes(q) ||
        a.doctorName.toLowerCase().includes(q) ||
        a.departmentName.toLowerCase().includes(q) ||
        a.email.toLowerCase().includes(q)
    );
  }, [appointments, lookupQuery]);

  const confirmedCount = appointments.filter((a) => a.status === 'Confirmed').length;

  return (
    <div className="bg-white">
      {/* Header Band */}
      <section className="bg-[#F0F7FC] py-12 sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
            <div className="max-w-2xl">
              <p className="text-sm font-semibold text-[#0D9488]">Online Scheduling</p>
              <h1 className="mt-2 font-display text-[clamp(2rem,3.6vw,3rem)] font-bold tracking-tight text-[#0B3A66]">
                Book an Appointment
              </h1>
              <p className="mt-3 text-[16px] leading-relaxed text-slate-600">
                Sign in or create your patient account to reserve an open consultation slot. Your
                profile and appointments are securely stored in Firebase Cloud Firestore.
              </p>
            </div>

            {user && (
              <div className="inline-flex self-start rounded-xl bg-white p-1.5 shadow-[0_1px_4px_rgba(11,58,102,0.06)] ring-1 ring-slate-200 md:self-auto">
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab('book');
                    setStatusMessage(null);
                  }}
                  className={`cursor-pointer rounded-lg px-4 py-2 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 ${
                    activeTab === 'book'
                      ? 'bg-[#0B5FA5] text-white'
                      : 'text-slate-600 hover:bg-slate-50 hover:text-[#0B3A66]'
                  }`}
                >
                  New Appointment
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab('lookup');
                    setStatusMessage(null);
                  }}
                  className={`cursor-pointer rounded-lg px-4 py-2 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 tabular-nums ${
                    activeTab === 'lookup'
                      ? 'bg-[#0B5FA5] text-white'
                      : 'text-slate-600 hover:bg-slate-50 hover:text-[#0B3A66]'
                  }`}
                >
                  My Bookings ({confirmedCount})
                </button>
              </div>
            )}
          </div>
        </div>
      </section>

      <section className="py-12 sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          {!authReady ? (
            <div className="flex items-center justify-center py-20 text-sm text-slate-500">
              <Loader2 className="mr-2.5 h-5 w-5 animate-spin text-[#0B5FA5]" aria-hidden="true" />
              Checking your patient account...
            </div>
          ) : !user ? (
            /* Sign In / Sign Up Gate before booking */
            <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
              <div className="rounded-2xl border border-slate-200 bg-[#F8FAFC] p-6 sm:p-8 lg:col-span-5">
                <div className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-sky-50 text-[#0B5FA5]">
                  <ShieldCheck className="h-6 w-6" aria-hidden="true" />
                </div>
                <h2 className="mt-5 font-display text-2xl font-bold text-[#0B3A66]">
                  Patient Account Required
                </h2>
                <p className="mt-2.5 text-sm leading-relaxed text-slate-600">
                  Before confirming an appointment, please sign in or create a free WeCare account
                  so we can safely store your contact details, prevent duplicate bookings, and let
                  you manage your visits from any device.
                </p>

                {selectedDoctor && selectedDepartment && (
                  <div className="mt-6 rounded-xl border border-slate-200 bg-white p-4">
                    <p className="text-xs font-semibold text-[#0D9488]">
                      Ready to book after sign-in
                    </p>
                    <div className="mt-3 flex items-center gap-3">
                      <DoctorAvatar
                        doctor={selectedDoctor}
                        variant="compact"
                        className="h-11 w-11 shrink-0"
                      />
                      <div className="min-w-0">
                        <p className="truncate font-display text-sm font-bold text-[#0B3A66]">
                          {selectedDoctor.name}
                        </p>
                        <p className="truncate text-xs text-slate-600">
                          {selectedDepartment.name} · {selectedDoctor.specialization}
                        </p>
                      </div>
                    </div>
                  </div>
                )}

                <ul className="mt-6 space-y-2.5 border-t border-slate-200 pt-5 text-sm text-slate-700">
                  <li className="flex items-start gap-2.5">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#0D9488]" aria-hidden="true" />
                    <span>Pre-fills your name, email, and phone on every booking</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#0D9488]" aria-hidden="true" />
                    <span>Private access to all your upcoming and past appointments</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#0D9488]" aria-hidden="true" />
                    <span>Atomic slot locking prevents double-booking across patients</span>
                  </li>
                </ul>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-[0_6px_28px_rgba(11,58,102,0.06)] sm:p-8 lg:col-span-7">
                <AuthFormCard
                  initialMode="signin"
                  heading="Sign in or create an account"
                  subheading="Sign in to continue booking with WeCare Hospitals."
                />
              </div>
            </div>
          ) : (
            /* Authenticated Booking & My Bookings Experience */
            <>
              {/* Compact Signed-in Account Bar */}
              <div className="mb-6 flex flex-col gap-3 rounded-xl border border-slate-200 bg-[#F8FAFC] px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="text-sm text-slate-700">
                  Signed in as{' '}
                  <span className="font-semibold text-[#0B3A66]">
                    {profile?.fullName || user.displayName || user.email}
                  </span>
                  <span className="mx-2 text-slate-300" aria-hidden="true">·</span>
                  <span className="text-slate-500">{user.email}</span>
                </div>
                <button
                  type="button"
                  onClick={() => void signOutUser()}
                  className="inline-flex cursor-pointer items-center gap-1.5 self-start text-xs font-semibold text-slate-600 transition-colors hover:text-[#0B3A66] sm:self-auto"
                >
                  <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                  Sign Out
                </button>
              </div>

              {firestorePermissionDenied && (
                <FirestoreRulesNotice onRetry={onRetryFirestore} />
              )}

              {(actionError || (appointmentsError && !firestorePermissionDenied)) && (
                <div
                  role="alert"
                  className="mb-6 flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" aria-hidden="true" />
                  <span>{actionError || appointmentsError}</span>
                </div>
              )}

              {statusMessage && (
                <div
                  role="status"
                  className="mb-6 flex items-center gap-2.5 rounded-xl border border-teal-200 bg-teal-50 px-4 py-3 text-sm font-medium text-teal-900"
                >
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-[#0D9488]" aria-hidden="true" />
                  <span>{statusMessage}</span>
                </div>
              )}

              {activeTab === 'book' ? (
                confirmedBooking ? (
                  /* Confirmation View */
                  <div className="mx-auto max-w-3xl overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-[0_8px_32px_rgba(11,58,102,0.08)] animate-fade-up">
                    <div className="bg-gradient-to-r from-[#0B3A66] to-[#0D9488] px-6 py-8 text-white sm:px-8">
                      <div className="flex items-center gap-3">
                        <div className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-white/20">
                          <CheckCircle2 className="h-6 w-6 text-white" aria-hidden="true" />
                        </div>
                        <div>
                          <p className="text-xs font-medium text-teal-100">
                            Appointment Confirmed · Saved to Your Account
                          </p>
                          <h2 className="font-display text-2xl font-bold">
                            We look forward to caring for you.
                          </h2>
                        </div>
                      </div>

                      <div className="mt-6 flex flex-wrap items-center justify-between gap-4 rounded-xl bg-white/12 px-4 py-3.5 ring-1 ring-white/20">
                        <div>
                          <p className="text-xs text-sky-100">Unique Appointment ID</p>
                          <p className="mt-0.5 font-mono text-xl font-bold tracking-wide text-white tabular-nums">
                            {confirmedBooking.id}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => void handleCopyId(confirmedBooking.id)}
                          className="no-print inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-lg bg-white px-3.5 text-xs font-semibold text-[#0B3A66] transition-colors hover:bg-sky-50"
                        >
                          {copiedId ? (
                            <>
                              <Check className="h-3.5 w-3.5 text-[#0D9488]" aria-hidden="true" />
                              Copied
                            </>
                          ) : (
                            <>
                              <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                              Copy ID
                            </>
                          )}
                        </button>
                      </div>
                    </div>

                    <div className="p-6 sm:p-8">
                      <dl className="grid grid-cols-1 gap-x-8 gap-y-5 sm:grid-cols-2">
                        <div>
                          <dt className="text-xs font-medium text-slate-500">Patient Name</dt>
                          <dd className="mt-1 text-sm font-semibold text-[#0B3A66]">
                            {confirmedBooking.patientName}
                          </dd>
                        </div>
                        <div>
                          <dt className="text-xs font-medium text-slate-500">Contact Details</dt>
                          <dd className="mt-1 text-sm text-slate-800">
                            {confirmedBooking.email}
                            <span className="block text-xs text-slate-500 tabular-nums">
                              {confirmedBooking.phone}
                            </span>
                          </dd>
                        </div>
                        <div>
                          <dt className="text-xs font-medium text-slate-500">Department</dt>
                          <dd className="mt-1 text-sm font-semibold text-[#0B3A66]">
                            {confirmedBooking.departmentName}
                          </dd>
                        </div>
                        <div>
                          <dt className="text-xs font-medium text-slate-500">Doctor</dt>
                          <dd className="mt-1 text-sm font-semibold text-[#0B3A66]">
                            {confirmedBooking.doctorName}
                            <span className="block text-xs font-normal text-slate-500">
                              {confirmedBooking.doctorSpecialization}
                            </span>
                          </dd>
                        </div>
                        <div>
                          <dt className="text-xs font-medium text-slate-500">Appointment Date</dt>
                          <dd className="mt-1 text-sm font-semibold text-[#0B3A66] tabular-nums">
                            {formatReadableDate(confirmedBooking.date)}
                          </dd>
                        </div>
                        <div>
                          <dt className="text-xs font-medium text-slate-500">Confirmed Time Slot</dt>
                          <dd className="mt-1 font-mono text-sm font-semibold text-[#0D9488] tabular-nums">
                            {confirmedBooking.timeSlot}
                          </dd>
                        </div>
                        <div className="sm:col-span-2">
                          <dt className="text-xs font-medium text-slate-500">Reason for Visit</dt>
                          <dd className="mt-1 text-sm text-slate-700">
                            {confirmedBooking.reason}
                          </dd>
                        </div>
                      </dl>

                      <div className="no-print mt-8 flex flex-col gap-3 border-t border-slate-100 pt-6 sm:flex-row sm:items-center sm:justify-between">
                        <div className="flex flex-wrap gap-2.5">
                          <button
                            type="button"
                            onClick={() => window.print()}
                            className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-lg border border-slate-200 px-4 text-sm font-semibold text-[#0B3A66] hover:bg-slate-50"
                          >
                            <Printer className="h-4 w-4" aria-hidden="true" />
                            Print Summary
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setLookupQuery(confirmedBooking.id);
                              setActiveTab('lookup');
                            }}
                            className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-lg border border-slate-200 px-4 text-sm font-semibold text-[#0B3A66] hover:bg-slate-50"
                          >
                            <FileText className="h-4 w-4" aria-hidden="true" />
                            View in My Bookings
                          </button>
                        </div>

                        <button
                          type="button"
                          onClick={resetForNewBooking}
                          className="inline-flex h-10 cursor-pointer items-center justify-center rounded-lg bg-[#0B5FA5] px-5 text-sm font-semibold text-white hover:bg-[#0B3A66]"
                        >
                          Book Another Appointment
                        </button>
                      </div>
                    </div>
                  </div>
                ) : (
                  /* Booking Form + Doctor Summary Sidebar */
                  <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
                    <form
                      onSubmit={handleSubmit}
                      noValidate
                      className="rounded-2xl border border-slate-200 bg-white p-6 shadow-[0_2px_16px_rgba(11,58,102,0.04)] sm:p-8 lg:col-span-8"
                    >
                      <h2 className="font-display text-xl font-bold text-[#0B3A66]">
                        Patient &amp; Appointment Details
                      </h2>
                      <p className="mt-1 text-sm text-slate-500">
                        All fields marked with * are required. Bookings are synced to your WeCare
                        Firebase account.
                      </p>

                      {errors.general && (
                        <div
                          role="alert"
                          className="mt-5 flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
                        >
                          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" aria-hidden="true" />
                          <span>{errors.general}</span>
                        </div>
                      )}

                      {slotsError && (
                        <div className="mt-5 flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900">
                          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" aria-hidden="true" />
                          <span>{slotsError}</span>
                        </div>
                      )}

                      {/* Patient Details */}
                      <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2">
                        <div className="sm:col-span-2">
                          <label
                            htmlFor="patientName"
                            className="mb-1.5 block text-sm font-semibold text-slate-700"
                          >
                            1. Patient Full Name *
                          </label>
                          <input
                            id="patientName"
                            type="text"
                            value={patientName}
                            onChange={(e) => {
                              setPatientName(e.target.value);
                              setErrors((prev) => ({ ...prev, patientName: undefined }));
                            }}
                            placeholder="e.g. Jordan Matthews"
                            className={`h-11 w-full rounded-lg border px-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 ${
                              errors.patientName
                                ? 'border-rose-400 focus:border-rose-500 focus:ring-rose-100'
                                : 'border-slate-200 focus:border-[#0B5FA5] focus:ring-sky-100'
                            }`}
                          />
                          {errors.patientName && (
                            <p className="mt-1 text-xs text-rose-600">{errors.patientName}</p>
                          )}
                        </div>

                        <div>
                          <label
                            htmlFor="email"
                            className="mb-1.5 block text-sm font-semibold text-slate-700"
                          >
                            2. Email Address *
                          </label>
                          <input
                            id="email"
                            type="email"
                            value={email}
                            onChange={(e) => {
                              setEmail(e.target.value);
                              setErrors((prev) => ({ ...prev, email: undefined }));
                            }}
                            placeholder="name@example.com"
                            className={`h-11 w-full rounded-lg border px-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 ${
                              errors.email
                                ? 'border-rose-400 focus:border-rose-500 focus:ring-rose-100'
                                : 'border-slate-200 focus:border-[#0B5FA5] focus:ring-sky-100'
                            }`}
                          />
                          {errors.email && (
                            <p className="mt-1 text-xs text-rose-600">{errors.email}</p>
                          )}
                        </div>

                        <div>
                          <label
                            htmlFor="phone"
                            className="mb-1.5 block text-sm font-semibold text-slate-700"
                          >
                            3. Phone Number *
                          </label>
                          <input
                            id="phone"
                            type="tel"
                            value={phone}
                            onChange={(e) => {
                              setPhone(e.target.value);
                              setErrors((prev) => ({ ...prev, phone: undefined }));
                            }}
                            placeholder="+1 (555) 234-5678"
                            className={`h-11 w-full rounded-lg border px-3.5 text-sm text-slate-900 placeholder:text-slate-400 tabular-nums focus:outline-none focus:ring-2 ${
                              errors.phone
                                ? 'border-rose-400 focus:border-rose-500 focus:ring-rose-100'
                                : 'border-slate-200 focus:border-[#0B5FA5] focus:ring-sky-100'
                            }`}
                          />
                          {errors.phone && (
                            <p className="mt-1 text-xs text-rose-600">{errors.phone}</p>
                          )}
                        </div>
                      </div>

                      {/* Department, Doctor, Date */}
                      <div className="mt-6 grid grid-cols-1 gap-5 border-t border-slate-100 pt-6 sm:grid-cols-2">
                        <div>
                          <label
                            htmlFor="departmentId"
                            className="mb-1.5 block text-sm font-semibold text-slate-700"
                          >
                            4. Select Department *
                          </label>
                          <select
                            id="departmentId"
                            value={departmentId}
                            onChange={(e) =>
                              handleDepartmentChange(e.target.value as DepartmentId)
                            }
                            className="h-11 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 focus:border-[#0B5FA5] focus:outline-none focus:ring-2 focus:ring-sky-100"
                          >
                            {DEPARTMENTS.map((dept) => (
                              <option key={dept.id} value={dept.id}>
                                {dept.name}
                              </option>
                            ))}
                          </select>
                          {errors.departmentId && (
                            <p className="mt-1 text-xs text-rose-600">{errors.departmentId}</p>
                          )}
                        </div>

                        <div>
                          <label
                            htmlFor="doctorId"
                            className="mb-1.5 block text-sm font-semibold text-slate-700"
                          >
                            5. Select Doctor *
                          </label>
                          <select
                            id="doctorId"
                            value={doctorId}
                            onChange={(e) => handleDoctorChange(e.target.value)}
                            className="h-11 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 focus:border-[#0B5FA5] focus:outline-none focus:ring-2 focus:ring-sky-100"
                          >
                            {departmentDoctors.map((doc) => (
                              <option key={doc.id} value={doc.id}>
                                {doc.name} — {doc.specialization}
                              </option>
                            ))}
                          </select>
                          {errors.doctorId && (
                            <p className="mt-1 text-xs text-rose-600">{errors.doctorId}</p>
                          )}
                        </div>

                        <div className="sm:col-span-2">
                          <label
                            htmlFor="appointmentDate"
                            className="mb-1.5 block text-sm font-semibold text-slate-700"
                          >
                            6. Select Appointment Date *
                          </label>
                          <input
                            id="appointmentDate"
                            type="date"
                            min={getTodayISO()}
                            value={date}
                            onChange={(e) => handleDateChange(e.target.value)}
                            className={`h-11 w-full rounded-lg border px-3.5 text-sm text-slate-900 tabular-nums focus:outline-none focus:ring-2 sm:max-w-xs ${
                              errors.date
                                ? 'border-rose-400 focus:border-rose-500 focus:ring-rose-100'
                                : 'border-slate-200 focus:border-[#0B5FA5] focus:ring-sky-100'
                            }`}
                          />
                          {selectedDoctor && (
                            <p className="mt-1.5 text-xs text-slate-500">
                              Consultation days for {selectedDoctor.name}:{' '}
                              <span className="font-medium text-slate-700">
                                {selectedDoctor.availableDays.map(getDayNameShort).join(', ')}
                              </span>
                            </p>
                          )}
                          {errors.date && (
                            <p className="mt-1 text-xs text-rose-600">{errors.date}</p>
                          )}
                        </div>
                      </div>

                      {/* Time Slots */}
                      <div className="mt-6 border-t border-slate-100 pt-6">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="block text-sm font-semibold text-slate-700">
                            7. Select Available Time Slot *
                          </span>
                          <span className="inline-flex items-center gap-1.5 text-xs text-slate-500">
                            {slotsLoading && (
                              <Loader2 className="h-3 w-3 animate-spin text-[#0B5FA5]" aria-hidden="true" />
                            )}
                            Booked slots are locked in real time
                          </span>
                        </div>

                        {isPastDate(date) ? (
                          <div className="mt-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
                            Past dates cannot be booked. Please choose today or a future date.
                          </div>
                        ) : !isDoctorAvailableOnDate && selectedDoctor ? (
                          <div className="mt-3 flex flex-col gap-3 rounded-xl border border-sky-200 bg-sky-50 px-4 py-3.5 text-sm text-[#0B3A66] sm:flex-row sm:items-center sm:justify-between">
                            <span>
                              {selectedDoctor.name} is not available on{' '}
                              {selectedWeekday !== null ? getDayNameShort(selectedWeekday) : 'this day'}.
                            </span>
                            <button
                              type="button"
                              onClick={() => handleDateChange(getNextAvailableDateForDoctor(selectedDoctor))}
                              className="cursor-pointer rounded-lg bg-[#0B5FA5] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#0B3A66] whitespace-nowrap shrink-0"
                            >
                              Next Available Day ({formatShortDate(getNextAvailableDateForDoctor(selectedDoctor))})
                            </button>
                          </div>
                        ) : (
                          <div className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:grid-cols-4">
                            {availableSlotInfo.map(({ slot, booked }) => {
                              const selected = timeSlot === slot;
                              return (
                                <button
                                  key={slot}
                                  type="button"
                                  disabled={booked || slotsLoading}
                                  onClick={() => {
                                    setTimeSlot(slot);
                                    setErrors((prev) => ({
                                      ...prev,
                                      timeSlot: undefined,
                                      general: undefined,
                                    }));
                                  }}
                                  className={`flex h-11 flex-col items-center justify-center rounded-lg border font-mono text-xs font-semibold tabular-nums transition-all duration-150 ${
                                    booked
                                      ? 'cursor-not-allowed border-slate-200 bg-slate-100 text-slate-400'
                                      : selected
                                      ? 'cursor-pointer border-[#0B5FA5] bg-[#0B5FA5] text-white shadow-sm'
                                      : 'cursor-pointer border-slate-200 bg-white text-slate-700 hover:border-[#0B5FA5] hover:bg-sky-50 hover:text-[#0B3A66]'
                                  }`}
                                >
                                  <span>{slot}</span>
                                  {booked && (
                                    <span className="font-sans text-[10px] font-medium text-slate-500">
                                      Booked
                                    </span>
                                  )}
                                </button>
                              );
                            })}
                          </div>
                        )}
                        {errors.timeSlot && (
                          <p className="mt-2 text-xs text-rose-600">{errors.timeSlot}</p>
                        )}
                      </div>

                      {/* Reason for Visit */}
                      <div className="mt-6 border-t border-slate-100 pt-6">
                        <label
                          htmlFor="reason"
                          className="mb-1.5 block text-sm font-semibold text-slate-700"
                        >
                          8. Reason for Visit *
                        </label>
                        <textarea
                          id="reason"
                          rows={3}
                          value={reason}
                          onChange={(e) => {
                            setReason(e.target.value);
                            setErrors((prev) => ({ ...prev, reason: undefined }));
                          }}
                          placeholder="Briefly describe your symptoms, follow-up need, or checkup request..."
                          className={`w-full rounded-lg border px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 ${
                            errors.reason
                              ? 'border-rose-400 focus:border-rose-500 focus:ring-rose-100'
                              : 'border-slate-200 focus:border-[#0B5FA5] focus:ring-sky-100'
                          }`}
                        />
                        {errors.reason && (
                          <p className="mt-1 text-xs text-rose-600">{errors.reason}</p>
                        )}
                      </div>

                      <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                        <p className="text-xs text-slate-500">
                          Instant confirmation ID saved to your Firebase account.
                        </p>
                        <button
                          type="submit"
                          disabled={submitting}
                          className="inline-flex h-12 cursor-pointer items-center justify-center gap-2 rounded-lg bg-[#0B5FA5] px-7 text-[15px] font-semibold text-white shadow-[0_6px_16px_rgba(11,95,165,0.2)] transition-all duration-150 hover:bg-[#0B3A66] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-70 whitespace-nowrap shrink-0"
                        >
                          {submitting ? (
                            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                          ) : (
                            <Calendar className="h-4 w-4" aria-hidden="true" />
                          )}
                          {submitting ? 'Confirming...' : 'Submit Appointment'}
                        </button>
                      </div>
                    </form>

                    {/* Live Summary Sidebar */}
                    <aside className="rounded-2xl border border-slate-200 bg-[#F8FAFC] p-6 lg:sticky lg:top-24 lg:col-span-4">
                      <p className="text-xs font-semibold text-[#0D9488]">Booking Summary</p>

                      {selectedDoctor && (
                        <div className="mt-4 flex items-center gap-3.5">
                          <DoctorAvatar
                            doctor={selectedDoctor}
                            variant="compact"
                            className="h-12 w-12 shrink-0"
                          />
                          <div className="min-w-0">
                            <p className="truncate font-display text-base font-bold text-[#0B3A66]">
                              {selectedDoctor.name}
                            </p>
                            <p className="truncate text-xs text-slate-600">
                              {selectedDoctor.specialization}
                            </p>
                            <p className="text-xs text-slate-500 tabular-nums">
                              {selectedDoctor.qualification} · {selectedDoctor.experienceYears} yrs
                            </p>
                          </div>
                        </div>
                      )}

                      <dl className="mt-5 space-y-3.5 border-t border-slate-200 pt-4 text-sm">
                        <div className="flex items-start gap-2.5">
                          <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#0B5FA5]" aria-hidden="true" />
                          <div>
                            <dt className="text-xs text-slate-500">Department &amp; Room</dt>
                            <dd className="font-medium text-slate-800">
                              {selectedDepartment?.name} · {selectedDoctor?.roomNumber}
                            </dd>
                          </div>
                        </div>
                        <div className="flex items-start gap-2.5">
                          <Calendar className="mt-0.5 h-4 w-4 shrink-0 text-[#0B5FA5]" aria-hidden="true" />
                          <div>
                            <dt className="text-xs text-slate-500">Selected Date</dt>
                            <dd className="font-medium text-slate-800 tabular-nums">
                              {date ? formatReadableDate(date) : 'Not selected'}
                            </dd>
                          </div>
                        </div>
                        <div className="flex items-start gap-2.5">
                          <Clock className="mt-0.5 h-4 w-4 shrink-0 text-[#0B5FA5]" aria-hidden="true" />
                          <div>
                            <dt className="text-xs text-slate-500">Selected Slot</dt>
                            <dd className="font-mono font-semibold text-[#0D9488] tabular-nums">
                              {timeSlot || 'Choose a time slot'}
                            </dd>
                          </div>
                        </div>
                      </dl>

                      {selectedDoctor && (
                        <div className="mt-5 flex items-center justify-between border-t border-slate-200 pt-4">
                          <span className="text-xs text-slate-500">Sample Consultation Fee</span>
                          <span className="font-display text-lg font-bold text-[#0B3A66] tabular-nums">
                            ${selectedDoctor.consultationFee}
                          </span>
                        </div>
                      )}

                      <p className="mt-5 border-t border-slate-200 pt-4 text-xs leading-relaxed text-slate-500">
                        Please arrive 15 minutes before your scheduled slot with a valid photo ID.
                        Review or cancel your saved appointments anytime in{' '}
                        <button
                          type="button"
                          onClick={() => setActiveTab('lookup')}
                          className="cursor-pointer font-semibold text-[#0B5FA5] hover:underline"
                        >
                          My Bookings
                        </button>
                        .
                      </p>
                    </aside>
                  </div>
                )
              ) : (
                /* My Bookings & Lookup View */
                <div className="mx-auto max-w-4xl">
                  <div className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-[#F8FAFC] p-5 sm:flex-row sm:items-center sm:justify-between">
                    <div className="relative flex-1">
                      <Search
                        className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                        aria-hidden="true"
                      />
                      <input
                        type="search"
                        value={lookupQuery}
                        onChange={(e) => setLookupQuery(e.target.value)}
                        placeholder="Search by Appointment ID (WC-2026-...), patient, or doctor..."
                        aria-label="Search bookings"
                        className="h-11 w-full rounded-lg border border-slate-200 bg-white pl-10 pr-4 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#0B5FA5] focus:outline-none focus:ring-2 focus:ring-sky-100"
                      />
                    </div>
                    <span className="text-xs font-medium text-slate-500 tabular-nums whitespace-nowrap shrink-0">
                      {filteredBookings.length} booking{filteredBookings.length === 1 ? '' : 's'} shown
                    </span>
                  </div>

                  {appointmentsLoading ? (
                    <div className="mt-6 flex items-center justify-center rounded-2xl border border-slate-200 bg-white py-16 text-sm text-slate-500">
                      <Loader2 className="mr-2.5 h-5 w-5 animate-spin text-[#0B5FA5]" aria-hidden="true" />
                      Loading your appointments...
                    </div>
                  ) : filteredBookings.length === 0 ? (
                    <div className="mt-6 rounded-2xl border border-slate-200 bg-white px-6 py-16 text-center">
                      <p className="font-display text-lg font-bold text-[#0B3A66]">
                        {appointments.length === 0
                          ? 'No appointments booked yet.'
                          : 'No matching bookings found.'}
                      </p>
                      <p className="mt-2 text-sm text-slate-600">
                        {appointments.length === 0
                          ? 'Schedule your first consultation to receive an instant Appointment ID synced to your account.'
                          : 'Try searching with a different appointment ID, email, or patient name.'}
                      </p>
                      <button
                        type="button"
                        onClick={() => setActiveTab('book')}
                        className="mt-5 inline-flex h-10 cursor-pointer items-center gap-2 rounded-lg bg-[#0B5FA5] px-5 text-sm font-semibold text-white hover:bg-[#0B3A66]"
                      >
                        <Calendar className="h-4 w-4" aria-hidden="true" />
                        Book an Appointment
                      </button>
                    </div>
                  ) : (
                    <div className="mt-6 space-y-4">
                      {filteredBookings.map((appt) => {
                        const isConfirmed = appt.status === 'Confirmed';
                        const isCompleted = appt.status === 'Completed';
                        const isCancelling = cancellingId === appt.id;
                        return (
                          <article
                            key={appt.id}
                            className="rounded-2xl border border-slate-200 bg-white p-6 shadow-[0_2px_10px_rgba(11,58,102,0.03)]"
                          >
                            <div className="flex flex-col gap-3 border-b border-slate-100 pb-4 sm:flex-row sm:items-center sm:justify-between">
                              <div>
                                <div className="flex flex-wrap items-center gap-2 text-xs">
                                  <span className="font-mono font-bold text-[#0B5FA5] tabular-nums">
                                    {appt.id}
                                  </span>
                                  <span className="text-slate-300" aria-hidden="true">·</span>
                                  <span
                                    className={`font-semibold ${
                                      isConfirmed
                                        ? 'text-[#0D9488]'
                                        : isCompleted
                                        ? 'text-[#0B5FA5]'
                                        : 'text-slate-500'
                                    }`}
                                  >
                                    {appt.status}
                                  </span>
                                  <span className="text-slate-300" aria-hidden="true">·</span>
                                  <span className="text-slate-500">{appt.departmentName}</span>
                                </div>
                                <h3 className="mt-1 font-display text-lg font-bold text-[#0B3A66]">
                                  {appt.doctorName}
                                  <span className="ml-2 text-sm font-normal text-slate-500">
                                    {appt.doctorSpecialization}
                                  </span>
                                </h3>
                              </div>

                              <div className="text-left sm:text-right">
                                <p className="text-sm font-semibold text-[#0B3A66] tabular-nums">
                                  {formatReadableDate(appt.date)}
                                </p>
                                <p className="font-mono text-sm font-semibold text-[#0D9488] tabular-nums">
                                  {appt.timeSlot}
                                </p>
                              </div>
                            </div>

                            <div className="mt-4 grid grid-cols-1 gap-4 text-sm sm:grid-cols-3">
                              <div>
                                <p className="text-xs text-slate-500">Patient</p>
                                <p className="mt-0.5 font-medium text-slate-800">
                                  {appt.patientName}
                                </p>
                                <p className="text-xs text-slate-500">{appt.email}</p>
                              </div>
                              <div>
                                <p className="text-xs text-slate-500">Phone</p>
                                <p className="mt-0.5 font-medium text-slate-800 tabular-nums">
                                  {appt.phone}
                                </p>
                              </div>
                              <div>
                                <p className="text-xs text-slate-500">Reason for Visit</p>
                                <p className="mt-0.5 text-slate-700">{appt.reason}</p>
                              </div>
                            </div>

                            <div className="mt-5 flex flex-wrap items-center justify-end gap-2.5 border-t border-slate-100 pt-4">
                              <button
                                type="button"
                                onClick={() => void handleCopyId(appt.id)}
                                className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                              >
                                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                                Copy ID
                              </button>

                              {isConfirmed &&
                                (cancelTargetId === appt.id ? (
                                  <div className="flex items-center gap-2">
                                    <span className="text-xs font-medium text-rose-700">
                                      Cancel this booking?
                                    </span>
                                    <button
                                      type="button"
                                      disabled={isCancelling}
                                      onClick={() => void handleCancelConfirmed(appt)}
                                      className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-lg bg-rose-600 px-3 text-xs font-semibold text-white hover:bg-rose-700 disabled:opacity-70"
                                    >
                                      {isCancelling && (
                                        <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />
                                      )}
                                      Confirm Cancel
                                    </button>
                                    <button
                                      type="button"
                                      disabled={isCancelling}
                                      onClick={() => setCancelTargetId(null)}
                                      className="h-9 cursor-pointer rounded-lg border border-slate-200 px-3 text-xs font-medium text-slate-700 hover:bg-slate-50"
                                    >
                                      Keep
                                    </button>
                                  </div>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => setCancelTargetId(appt.id)}
                                    className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-lg border border-rose-200 px-3 text-xs font-semibold text-rose-700 hover:bg-rose-50"
                                  >
                                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                                    Cancel Appointment
                                  </button>
                                ))}
                            </div>
                          </article>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}
            </>
          )}
        </div>
      </section>
    </div>
  );
}
