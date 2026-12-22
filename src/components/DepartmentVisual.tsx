import { useState } from 'react';
import type { Department } from '../types';
import { DepartmentIcon } from './DepartmentIcon';

interface DepartmentVisualProps {
  department: Department;
  className?: string;
}

export function DepartmentVisual({ department, className = 'h-44' }: DepartmentVisualProps) {
  const [imgFailed, setImgFailed] = useState(false);

  if (department.imageUrl && !imgFailed) {
    return (
      <div className={`relative overflow-hidden bg-sky-50 ${className}`}>
        <img
          src={department.imageUrl}
          alt={`${department.name} care environment at WeCare Hospitals`}
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
        />
        <div
          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0B3A66]/35 via-transparent to-transparent"
          aria-hidden="true"
        />
      </div>
    );
  }

  // Cohesive architectural medical visual for departments beyond image generation slots
  const isTeal = department.id === 'neurology' || department.id === 'gynecology' || department.id === 'ent';
  const isIndigo = department.id === 'oncology' || department.id === 'orthopedics';
  const gradientClass = isTeal
    ? 'from-[#E6F6F4] via-[#F0F9F9] to-[#DCEEF6]'
    : isIndigo
    ? 'from-[#EBF1FA] via-[#F2F6FC] to-[#E2EDF8]'
    : 'from-[#E6F2FB] via-[#F1F8FD] to-[#E6F6F4]';

  return (
    <div
      className={`relative flex items-center justify-between overflow-hidden bg-gradient-to-br px-6 ${gradientClass} ${className}`}
    >
      <svg
        viewBox="0 0 320 180"
        className="pointer-events-none absolute inset-0 h-full w-full opacity-60"
        fill="none"
        aria-hidden="true"
      >
        <circle cx="275" cy="25" r="78" stroke="#0B5FA5" strokeOpacity="0.09" strokeWidth="1.2" />
        <circle cx="275" cy="25" r="118" stroke="#0D9488" strokeOpacity="0.08" strokeWidth="1.2" />
        <path
          d="M0 132H74L94 102L116 154L138 118L156 132H320"
          stroke="#0B5FA5"
          strokeOpacity="0.1"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>

      <div className="relative flex h-14 w-14 items-center justify-center rounded-2xl bg-white text-[#0B5FA5] shadow-[0_6px_20px_rgba(11,58,102,0.08)] ring-1 ring-slate-200/70 transition-transform duration-200 group-hover:-translate-y-0.5">
        <DepartmentIcon name={department.icon} className="h-7 w-7" />
      </div>

      <div className="relative text-right">
        <p className="font-mono text-xs font-medium text-[#0B3A66]/70 tabular-nums">
          {department.wing}
        </p>
        <p className="text-xs text-slate-500">{department.floor}</p>
      </div>
    </div>
  );
}
