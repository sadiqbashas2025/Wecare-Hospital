import { useEffect } from 'react';
import { Calendar, Clock, GraduationCap, Languages, MapPin, X } from 'lucide-react';
import type { Doctor } from '../types';
import { getDepartmentById } from '../data/hospitalData';
import { DoctorAvatar } from './DoctorAvatar';

interface DoctorDetailModalProps {
  doctor: Doctor | null;
  onClose: () => void;
  onBookDoctor: (doctor: Doctor) => void;
}

export function DoctorDetailModal({ doctor, onClose, onBookDoctor }: DoctorDetailModalProps) {
  useEffect(() => {
    if (!doctor) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', handleKey);
      document.body.style.overflow = originalOverflow;
    };
  }, [doctor, onClose]);

  if (!doctor) return null;
  const department = getDepartmentById(doctor.departmentId);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B2D4E]/55 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="doctor-modal-title"
      onClick={onClose}
    >
      <div
        className="relative max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white shadow-2xl animate-modal-reveal"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close doctor profile"
          className="absolute right-4 top-4 z-10 inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-full bg-white/90 text-slate-600 shadow-sm ring-1 ring-slate-200 transition-colors hover:bg-slate-100 hover:text-slate-900"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="grid grid-cols-1 sm:grid-cols-12">
          <div className="sm:col-span-5">
            <DoctorAvatar
              doctor={doctor}
              variant="modal"
              className="h-64 w-full sm:h-full sm:min-h-[380px]"
            />
          </div>

          <div className="flex flex-col justify-between p-6 sm:col-span-7 sm:p-7">
            <div>
              <p className="text-xs font-medium text-[#0D9488]">
                {department?.name ?? 'Specialty Department'} · Sample Profile
              </p>
              <h2
                id="doctor-modal-title"
                className="mt-1.5 font-display text-2xl font-bold tracking-tight text-[#0B3A66]"
              >
                {doctor.name}
              </h2>
              <p className="mt-1 text-sm font-medium text-slate-700">
                {doctor.specialization}
              </p>
              <p className="mt-1 text-xs text-slate-500 tabular-nums">
                {doctor.qualification} · {doctor.experienceYears} years experience · ${doctor.consultationFee} consultation
              </p>

              <p className="mt-4 text-sm leading-relaxed text-slate-600">
                {doctor.bio}
              </p>

              <div className="mt-5 space-y-3 border-t border-slate-100 pt-4 text-sm">
                <div className="flex items-start gap-2.5 text-slate-700">
                  <GraduationCap className="mt-0.5 h-4 w-4 shrink-0 text-[#0B5FA5]" aria-hidden="true" />
                  <span>{doctor.education}</span>
                </div>
                <div className="flex items-start gap-2.5 text-slate-700">
                  <Clock className="mt-0.5 h-4 w-4 shrink-0 text-[#0B5FA5]" aria-hidden="true" />
                  <span>{doctor.availabilityLabel}</span>
                </div>
                <div className="flex items-start gap-2.5 text-slate-700">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#0B5FA5]" aria-hidden="true" />
                  <span>WeCare Main Campus · {doctor.roomNumber}</span>
                </div>
                <div className="flex items-start gap-2.5 text-slate-700">
                  <Languages className="mt-0.5 h-4 w-4 shrink-0 text-[#0B5FA5]" aria-hidden="true" />
                  <span>Speaks {doctor.languages.join(', ')}</span>
                </div>
              </div>

              <div className="mt-5 border-t border-slate-100 pt-4">
                <p className="text-xs font-semibold text-slate-700">
                  Standard Consultation Slots
                </p>
                <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1.5 font-mono text-xs text-slate-600 tabular-nums">
                  {doctor.timeSlots.map((slot, index) => (
                    <span key={slot}>
                      {slot}
                      {index < doctor.timeSlots.length - 1 && (
                        <span className="ml-3 text-slate-300" aria-hidden="true">·</span>
                      )}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            <div className="mt-6 flex flex-col gap-2.5 sm:flex-row">
              <button
                type="button"
                onClick={() => onBookDoctor(doctor)}
                className="inline-flex h-11 flex-1 cursor-pointer items-center justify-center gap-2 rounded-lg bg-[#0B5FA5] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#0B3A66]"
              >
                <Calendar className="h-4 w-4" aria-hidden="true" />
                Book Appointment
              </button>
              <button
                type="button"
                onClick={onClose}
                className="inline-flex h-11 cursor-pointer items-center justify-center rounded-lg border border-slate-200 px-4 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
