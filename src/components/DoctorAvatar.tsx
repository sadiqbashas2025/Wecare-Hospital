import { useState } from 'react';
import type { Doctor } from '../types';
import { getDepartmentById } from '../data/hospitalData';
import { DepartmentIcon } from './DepartmentIcon';

interface DoctorAvatarProps {
  doctor: Doctor;
  variant?: 'card' | 'modal' | 'compact';
  className?: string;
}

const TONE_CLASSES: Record<Doctor['avatarTone'], { bg: string; ring: string; badge: string }> = {
  navy: {
    bg: 'bg-gradient-to-br from-[#0B3A66] via-[#0F4C81] to-[#1D6FA5]',
    ring: 'bg-white/15 border-white/25 text-white',
    badge: 'text-sky-100/80',
  },
  teal: {
    bg: 'bg-gradient-to-br from-[#0F766E] via-[#0D9488] to-[#14B8A6]',
    ring: 'bg-white/15 border-white/25 text-white',
    badge: 'text-teal-50/85',
  },
  sky: {
    bg: 'bg-gradient-to-br from-[#0369A1] via-[#0284C7] to-[#38BDF8]',
    ring: 'bg-white/18 border-white/30 text-white',
    badge: 'text-sky-50/85',
  },
  slate: {
    bg: 'bg-gradient-to-br from-[#1E3A5F] via-[#334E68] to-[#486581]',
    ring: 'bg-white/15 border-white/25 text-white',
    badge: 'text-slate-100/80',
  },
  indigo: {
    bg: 'bg-gradient-to-br from-[#1E40AF] via-[#1D4ED8] to-[#0E7490]',
    ring: 'bg-white/15 border-white/25 text-white',
    badge: 'text-blue-100/85',
  },
  cyan: {
    bg: 'bg-gradient-to-br from-[#0E7490] via-[#0891B2] to-[#0D9488]',
    ring: 'bg-white/15 border-white/25 text-white',
    badge: 'text-cyan-50/85',
  },
};

export function DoctorAvatar({ doctor, variant = 'card', className = '' }: DoctorAvatarProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const dept = getDepartmentById(doctor.departmentId);
  const tone = TONE_CLASSES[doctor.avatarTone];

  if (doctor.imageUrl && !imgFailed) {
    return (
      <div className={`relative overflow-hidden bg-slate-100 ${className}`}>
        <img
          src={doctor.imageUrl}
          alt={`Portrait of ${doctor.name}, ${doctor.specialization}`}
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="h-full w-full object-cover object-top"
        />
      </div>
    );
  }

  if (variant === 'compact') {
    return (
      <div
        className={`relative flex items-center justify-center overflow-hidden rounded-full ${tone.bg} ${className}`}
        aria-label={`${doctor.name} initials`}
      >
        <span className="font-display text-xs font-semibold tracking-wide text-white">
          {doctor.initials}
        </span>
      </div>
    );
  }

  return (
    <div
      className={`relative flex flex-col items-center justify-center overflow-hidden ${tone.bg} ${className}`}
      role="img"
      aria-label={`Clinical profile emblem for ${doctor.name}`}
    >
      {/* Subtle architectural concentric line pattern */}
      <svg
        viewBox="0 0 240 240"
        className="pointer-events-none absolute inset-0 h-full w-full opacity-[0.14]"
        fill="none"
        aria-hidden="true"
      >
        <circle cx="195" cy="45" r="78" stroke="white" strokeWidth="1.2" />
        <circle cx="195" cy="45" r="110" stroke="white" strokeWidth="0.9" />
        <circle cx="42" cy="205" r="72" stroke="white" strokeWidth="1.1" />
      </svg>

      <div
        className={`relative flex ${variant === 'modal' ? 'h-24 w-24' : 'h-20 w-20'} items-center justify-center rounded-full border backdrop-blur-sm ${tone.ring}`}
      >
        <span className={`font-display font-bold tracking-tight ${variant === 'modal' ? 'text-2xl' : 'text-xl'}`}>
          {doctor.initials}
        </span>
      </div>

      {dept && (
        <div className={`relative mt-3 flex items-center gap-1.5 text-xs font-medium ${tone.badge}`}>
          <DepartmentIcon name={dept.icon} className="h-3.5 w-3.5" />
          <span>{dept.name}</span>
        </div>
      )}
    </div>
  );
}
