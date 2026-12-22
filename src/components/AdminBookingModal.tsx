import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { AlertCircle, Calendar, Loader2, X } from 'lucide-react';
import type { AppointmentRecord, AppointmentStatus, DepartmentId } from '../types';
import {
  DEPARTMENTS,
  getDepartmentById,
  getDoctorById,
  getDoctorsByDepartment,
} from '../data/hospitalData';
import {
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
  createAppointmentAtomic,
  fetchBookedSlotsForDoctorDate,
  getFriendlyFirebaseError,
  updateAppointmentAdminAtomic,
} from '../services/firestoreService';

interface AdminBookingModalProps {
  open: boolean;
  mode: 'create' | 'edit';
  adminUid: string;
  existingAppointments: AppointmentRecord[];
  editingAppointment?: AppointmentRecord | null;
  onClose: () => void;
  onSuccess: (message: string) => void;
  onPermissionDenied: () => void;
}

export function AdminBookingModal({
  open,
  mode,
  adminUid,
  existingAppointments,
  editingAppointment,
  onClose,
  onSuccess,
  onPermissionDenied,
}: AdminBookingModalProps) {
  const [patientName, setPatientName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [departmentId, setDepartmentId] = useState<DepartmentId>('cardiology');
  const [doctorId, setDoctorId] = useState<string>(getDoctorsByDepartment('cardiology')[0]?.id ?? '');
  const [date, setDate] = useState<string>(getTodayISO());
  const [timeSlot, setTimeSlot] = useState<string>('');
  const [reason, setReason] = useState('');
  const [status, setStatus] = useState<AppointmentStatus>('Confirmed');

  const [bookedSlots, setBookedSlots] = useState<string[]>([]);
  const [slotsLoading, setSlotsLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    if (mode === 'edit' && editingAppointment) {
      setPatientName(editingAppointment.patientName);
      setEmail(editingAppointment.email);
      setPhone(editingAppointment.phone);
      setDepartmentId(editingAppointment.departmentId);
      setDoctorId(editingAppointment.doctorId);
      setDate(editingAppointment.date);
      setTimeSlot(editingAppointment.timeSlot);
      setReason(editingAppointment.reason);
      setStatus(editingAppointment.status);
    } else {
      const defaultDept: DepartmentId = 'cardiology';
      const firstDoc = getDoctorsByDepartment(defaultDept)[0];
      setPatientName('');
      setEmail('');
      setPhone('');
      setDepartmentId(defaultDept);
      setDoctorId(firstDoc?.id ?? '');
      setDate(firstDoc ? getNextAvailableDateForDoctor(firstDoc) : getTodayISO());
      setTimeSlot('');
      setReason('');
      setStatus('Confirmed');
    }
  }, [open, mode, editingAppointment]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [open, onClose]);

  const deptDoctors = useMemo(() => getDoctorsByDepartment(departmentId), [departmentId]);
  const selectedDoctor = useMemo(() => getDoctorById(doctorId), [doctorId]);
  const selectedDepartment = useMemo(() => getDepartmentById(departmentId), [departmentId]);

  const weekday = getDayOfWeekFromISO(date);
  const doctorAvailable =
    selectedDoctor && weekday !== null ? selectedDoctor.availableDays.includes(weekday) : true;

  useEffect(() => {
    let active = true;
    if (!open || !selectedDoctor || !date) {
      setBookedSlots([]);
      return;
    }

    setSlotsLoading(true);
    fetchBookedSlotsForDoctorDate(selectedDoctor.id, date)
      .then((slots) => {
        if (!active) return;
        setBookedSlots(slots);
      })
      .catch(() => {
        if (!active) return;
        setBookedSlots([]);
      })
      .finally(() => {
        if (active) setSlotsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [open, selectedDoctor, date]);

  const isSlotTaken = (slot: string): boolean => {
    if (
      mode === 'edit' &&
      editingAppointment &&
      editingAppointment.doctorId === doctorId &&
      editingAppointment.date === date &&
      editingAppointment.timeSlot === slot
    ) {
      return false;
    }
    if (bookedSlots.includes(slot)) return true;
    return existingAppointments.some(
      (a) =>
        a.id !== editingAppointment?.id &&
        a.status === 'Confirmed' &&
        a.doctorId === doctorId &&
        a.date === date &&
        a.timeSlot === slot
    );
  };

  if (!open) return null;

  const handleDepartmentChange = (nextDept: DepartmentId) => {
    setDepartmentId(nextDept);
    const docs = getDoctorsByDepartment(nextDept);
    const firstDoc = docs[0];
    setDoctorId(firstDoc?.id ?? '');
    if (firstDoc && mode === 'create') {
      setDate(getNextAvailableDateForDoctor(firstDoc));
    }
    setTimeSlot('');
    setError(null);
  };

  const handleDoctorChange = (nextDocId: string) => {
    setDoctorId(nextDocId);
    const doc = getDoctorById(nextDocId);
    if (doc && mode === 'create') {
      const wd = getDayOfWeekFromISO(date);
      if (wd === null || isPastDate(date) || !doc.availableDays.includes(wd)) {
        setDate(getNextAvailableDateForDoctor(doc));
      }
    }
    setTimeSlot('');
    setError(null);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (patientName.trim().length < 2) {
      setError('Please enter the patient’s full name.');
      return;
    }
    if (!validateEmail(email)) {
      setError('Please enter a valid patient email address.');
      return;
    }
    if (!validatePhone(phone)) {
      setError('Please enter a valid phone number (at least 10 digits).');
      return;
    }
    if (!selectedDoctor || !selectedDepartment) {
      setError('Please choose a department and doctor.');
      return;
    }
    if (!date) {
      setError('Please select an appointment date.');
      return;
    }
    if (mode === 'create' && isPastDate(date)) {
      setError('Past dates cannot be booked for new appointments.');
      return;
    }
    if (!timeSlot) {
      setError('Please select an available time slot.');
      return;
    }
    if (status === 'Confirmed' && isSlotTaken(timeSlot)) {
      setError('That doctor/date/time slot is already booked. Please choose another slot.');
      return;
    }
    if (reason.trim().length < 5) {
      setError('Please enter a brief reason for the visit (at least 5 characters).');
      return;
    }

    setSubmitting(true);
    try {
      if (mode === 'edit' && editingAppointment) {
        await updateAppointmentAdminAtomic(
          editingAppointment,
          {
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
            status,
          },
          adminUid
        );
        onSuccess(`Appointment ${editingAppointment.id} updated successfully.`);
      } else {
        const newId = generateAppointmentId(existingAppointments);
        await createAppointmentAtomic({
          id: newId,
          userId: adminUid,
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
          status,
          bookedBy: 'admin',
        });
        onSuccess(`New booking ${newId} created for ${patientName.trim()}.`);
      }
      onClose();
    } catch (err) {
      const msg = getFriendlyFirebaseError(
        err,
        'Could not save this appointment. Please try again.'
      );
      if (msg.includes('permissions denied')) {
        onPermissionDenied();
      }
      setError(msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B2D4E]/55 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="admin-booking-modal-title"
      onClick={onClose}
    >
      <div
        className="relative max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl sm:p-7 animate-modal-reveal"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close booking form"
          className="absolute right-4 top-4 inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full text-slate-500 hover:bg-slate-100 hover:text-slate-900"
        >
          <X className="h-5 w-5" />
        </button>

        <h2
          id="admin-booking-modal-title"
          className="font-display text-2xl font-bold text-[#0B3A66]"
        >
          {mode === 'edit'
            ? `Manage Booking ${editingAppointment?.id ?? ''}`
            : 'Add New Booking'}
        </h2>
        <p className="mt-1 text-sm text-slate-500">
          {mode === 'edit'
            ? 'Update patient details, reschedule date/time, or change booking status.'
            : 'Create an appointment directly from the WeCare admin desk.'}
        </p>

        {error && (
          <div
            role="alert"
            className="mt-4 flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-800"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label htmlFor="adm-name" className="mb-1 block text-xs font-semibold text-slate-700">
                Patient Full Name *
              </label>
              <input
                id="adm-name"
                type="text"
                value={patientName}
                onChange={(e) => setPatientName(e.target.value)}
                placeholder="e.g. Morgan Ellis"
                className="h-10 w-full rounded-lg border border-slate-200 px-3 text-sm text-slate-900 focus:border-[#0B5FA5] focus:outline-none focus:ring-2 focus:ring-sky-100"
              />
            </div>

            <div>
              <label htmlFor="adm-email" className="mb-1 block text-xs font-semibold text-slate-700">
                Email Address *
              </label>
              <input
                id="adm-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="patient@example.com"
                className="h-10 w-full rounded-lg border border-slate-200 px-3 text-sm text-slate-900 focus:border-[#0B5FA5] focus:outline-none focus:ring-2 focus:ring-sky-100"
              />
            </div>

            <div>
              <label htmlFor="adm-phone" className="mb-1 block text-xs font-semibold text-slate-700">
                Phone Number *
              </label>
              <input
                id="adm-phone"
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+1 (555) 234-5678"
                className="h-10 w-full rounded-lg border border-slate-200 px-3 text-sm text-slate-900 tabular-nums focus:border-[#0B5FA5] focus:outline-none focus:ring-2 focus:ring-sky-100"
              />
            </div>

            <div>
              <label htmlFor="adm-dept" className="mb-1 block text-xs font-semibold text-slate-700">
                Department *
              </label>
              <select
                id="adm-dept"
                value={departmentId}
                onChange={(e) => handleDepartmentChange(e.target.value as DepartmentId)}
                className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 focus:border-[#0B5FA5] focus:outline-none focus:ring-2 focus:ring-sky-100"
              >
                {DEPARTMENTS.map((dept) => (
                  <option key={dept.id} value={dept.id}>
                    {dept.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="adm-doc" className="mb-1 block text-xs font-semibold text-slate-700">
                Doctor *
              </label>
              <select
                id="adm-doc"
                value={doctorId}
                onChange={(e) => handleDoctorChange(e.target.value)}
                className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 focus:border-[#0B5FA5] focus:outline-none focus:ring-2 focus:ring-sky-100"
              >
                {deptDoctors.map((doc) => (
                  <option key={doc.id} value={doc.id}>
                    {doc.name} — {doc.specialization}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="adm-date" className="mb-1 block text-xs font-semibold text-slate-700">
                Appointment Date *
              </label>
              <input
                id="adm-date"
                type="date"
                min={mode === 'create' ? getTodayISO() : undefined}
                value={date}
                onChange={(e) => {
                  setDate(e.target.value);
                  setTimeSlot('');
                }}
                className="h-10 w-full rounded-lg border border-slate-200 px-3 text-sm text-slate-900 tabular-nums focus:border-[#0B5FA5] focus:outline-none focus:ring-2 focus:ring-sky-100"
              />
              {selectedDoctor && (
                <p className="mt-1 text-[11px] text-slate-500">
                  Days: {selectedDoctor.availableDays.map(getDayNameShort).join(', ')}
                </p>
              )}
            </div>

            <div>
              <label htmlFor="adm-status" className="mb-1 block text-xs font-semibold text-slate-700">
                Booking Status *
              </label>
              <select
                id="adm-status"
                value={status}
                onChange={(e) => setStatus(e.target.value as AppointmentStatus)}
                disabled={mode === 'create'}
                className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 disabled:bg-slate-50 disabled:text-slate-500 focus:border-[#0B5FA5] focus:outline-none focus:ring-2 focus:ring-sky-100"
              >
                <option value="Confirmed">Confirmed</option>
                <option value="Completed">Completed</option>
                <option value="Cancelled">Cancelled</option>
              </select>
            </div>
          </div>

          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-700">Time Slot *</span>
              {slotsLoading && (
                <span className="inline-flex items-center gap-1 text-[11px] text-slate-500">
                  <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />
                  Checking slots...
                </span>
              )}
            </div>

            {!doctorAvailable && selectedDoctor && (
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-sky-200 bg-sky-50 px-3 py-2 text-xs text-[#0B3A66]">
                <span>
                  Outside {selectedDoctor.name}’s regular days.
                </span>
                <button
                  type="button"
                  onClick={() => {
                    const next = getNextAvailableDateForDoctor(selectedDoctor);
                    setDate(next);
                    setTimeSlot('');
                  }}
                  className="cursor-pointer font-semibold text-[#0B5FA5] underline"
                >
                  Use {formatShortDate(getNextAvailableDateForDoctor(selectedDoctor))}
                </button>
              </div>
            )}

            <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
              {(selectedDoctor?.timeSlots ?? []).map((slot) => {
                const taken = status === 'Confirmed' && isSlotTaken(slot);
                const selected = timeSlot === slot;
                return (
                  <button
                    key={slot}
                    type="button"
                    disabled={taken}
                    onClick={() => setTimeSlot(slot)}
                    className={`h-10 rounded-lg border font-mono text-xs font-semibold tabular-nums transition-colors ${
                      taken
                        ? 'cursor-not-allowed border-slate-200 bg-slate-100 text-slate-400'
                        : selected
                        ? 'cursor-pointer border-[#0B5FA5] bg-[#0B5FA5] text-white'
                        : 'cursor-pointer border-slate-200 bg-white text-slate-700 hover:border-[#0B5FA5] hover:bg-sky-50'
                    }`}
                  >
                    {slot}
                    {taken && <span className="ml-1 font-sans text-[10px]">(Full)</span>}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label htmlFor="adm-reason" className="mb-1 block text-xs font-semibold text-slate-700">
              Reason for Visit *
            </label>
            <textarea
              id="adm-reason"
              rows={3}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Symptoms, checkup note, or referral details..."
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-[#0B5FA5] focus:outline-none focus:ring-2 focus:ring-sky-100"
            />
          </div>

          <div className="flex flex-col-reverse gap-2.5 border-t border-slate-100 pt-4 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={onClose}
              className="inline-flex h-10 cursor-pointer items-center justify-center rounded-lg border border-slate-200 px-4 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex h-10 cursor-pointer items-center justify-center gap-2 rounded-lg bg-[#0B5FA5] px-5 text-sm font-semibold text-white hover:bg-[#0B3A66] disabled:opacity-70"
            >
              {submitting ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <Calendar className="h-4 w-4" aria-hidden="true" />
              )}
              {submitting
                ? 'Saving...'
                : mode === 'edit'
                ? 'Save Changes'
                : 'Create Booking'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
