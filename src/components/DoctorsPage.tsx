import { useEffect, useMemo, useState } from 'react';
import { Calendar, Clock, RotateCcw, Search } from 'lucide-react';
import type { DepartmentId, Doctor } from '../types';
import { DEPARTMENTS, DOCTORS, getDepartmentById } from '../data/hospitalData';
import { DoctorAvatar } from './DoctorAvatar';

interface DoctorsPageProps {
  initialDepartmentId: DepartmentId | 'all';
  onViewDoctor: (doctor: Doctor) => void;
  onBookDoctor: (doctor: Doctor) => void;
}

export function DoctorsPage({
  initialDepartmentId,
  onViewDoctor,
  onBookDoctor,
}: DoctorsPageProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedDepartment, setSelectedDepartment] = useState<DepartmentId | 'all'>(
    initialDepartmentId
  );
  const [selectedSpecialization, setSelectedSpecialization] = useState<string>('all');

  useEffect(() => {
    setSelectedDepartment(initialDepartmentId);
    setSelectedSpecialization('all');
  }, [initialDepartmentId]);

  // Scoped specializations based on selected department
  const specializationOptions = useMemo(() => {
    const pool =
      selectedDepartment === 'all'
        ? DOCTORS
        : DOCTORS.filter((d) => d.departmentId === selectedDepartment);
    return Array.from(new Set(pool.map((d) => d.specialization))).sort((a, b) =>
      a.localeCompare(b)
    );
  }, [selectedDepartment]);

  const handleDepartmentChange = (value: DepartmentId | 'all') => {
    setSelectedDepartment(value);
    setSelectedSpecialization('all');
  };

  const filteredDoctors = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return DOCTORS.filter((doctor) => {
      if (selectedDepartment !== 'all' && doctor.departmentId !== selectedDepartment) {
        return false;
      }
      if (
        selectedSpecialization !== 'all' &&
        doctor.specialization !== selectedSpecialization
      ) {
        return false;
      }
      if (!q) return true;
      const deptName = getDepartmentById(doctor.departmentId)?.name.toLowerCase() ?? '';
      return (
        doctor.name.toLowerCase().includes(q) ||
        doctor.specialization.toLowerCase().includes(q) ||
        doctor.qualification.toLowerCase().includes(q) ||
        deptName.includes(q)
      );
    });
  }, [searchQuery, selectedDepartment, selectedSpecialization]);

  const hasFilters =
    searchQuery.trim() !== '' ||
    selectedDepartment !== 'all' ||
    selectedSpecialization !== 'all';

  const resetFilters = () => {
    setSearchQuery('');
    setSelectedDepartment('all');
    setSelectedSpecialization('all');
  };

  return (
    <div className="bg-white">
      {/* Page Hero + Filter Bar */}
      <section className="bg-[#F0F7FC] py-14 sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl">
            <p className="text-sm font-semibold text-[#0D9488]">
              Doctors Directory · Sample Clinician Profiles
            </p>
            <h1 className="mt-2 font-display text-[clamp(2rem,3.6vw,3rem)] font-bold tracking-tight text-[#0B3A66]">
              Meet Our Specialists
            </h1>
            <p className="mt-3 text-[16px] leading-relaxed text-slate-600">
              Browse 36 fictional sample doctors across 12 medical departments. Search by name or
              narrow by department and clinical specialization to book directly.
            </p>
          </div>

          {/* Filters */}
          <div className="mt-8 rounded-2xl border border-slate-200 bg-white p-4 shadow-[0_2px_12px_rgba(11,58,102,0.04)] sm:p-5">
            <div className="grid grid-cols-1 gap-4 md:grid-cols-12">
              <div className="md:col-span-5">
                <label
                  htmlFor="doctor-search"
                  className="mb-1.5 block text-xs font-semibold text-slate-600"
                >
                  Search by name or keyword
                </label>
                <div className="relative">
                  <Search
                    className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                    aria-hidden="true"
                  />
                  <input
                    id="doctor-search"
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="e.g. Dr. Eleanor Vance, spine, asthma..."
                    className="h-11 w-full rounded-lg border border-slate-200 bg-slate-50/40 pl-10 pr-4 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#0B5FA5] focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-100"
                  />
                </div>
              </div>

              <div className="md:col-span-3">
                <label
                  htmlFor="department-filter"
                  className="mb-1.5 block text-xs font-semibold text-slate-600"
                >
                  Department
                </label>
                <select
                  id="department-filter"
                  value={selectedDepartment}
                  onChange={(e) =>
                    handleDepartmentChange(e.target.value as DepartmentId | 'all')
                  }
                  className="h-11 w-full rounded-lg border border-slate-200 bg-slate-50/40 px-3 text-sm text-slate-900 focus:border-[#0B5FA5] focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-100"
                >
                  <option value="all">All Departments (12)</option>
                  {DEPARTMENTS.map((dept) => (
                    <option key={dept.id} value={dept.id}>
                      {dept.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="md:col-span-4">
                <label
                  htmlFor="specialization-filter"
                  className="mb-1.5 block text-xs font-semibold text-slate-600"
                >
                  Specialization
                </label>
                <select
                  id="specialization-filter"
                  value={selectedSpecialization}
                  onChange={(e) => setSelectedSpecialization(e.target.value)}
                  className="h-11 w-full rounded-lg border border-slate-200 bg-slate-50/40 px-3 text-sm text-slate-900 focus:border-[#0B5FA5] focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-100"
                >
                  <option value="all">All Specializations ({specializationOptions.length})</option>
                  {specializationOptions.map((spec) => (
                    <option key={spec} value={spec}>
                      {spec}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Doctors Grid */}
      <section className="py-12 sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-slate-600 tabular-nums">
              Showing <span className="font-semibold text-[#0B3A66]">{filteredDoctors.length}</span>{' '}
              of {DOCTORS.length} specialists
              {selectedDepartment !== 'all' && (
                <span> in {getDepartmentById(selectedDepartment)?.name}</span>
              )}
            </p>
            {hasFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex cursor-pointer items-center gap-1.5 text-sm font-medium text-[#0B5FA5] hover:underline"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                Reset filters
              </button>
            )}
          </div>

          {filteredDoctors.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 bg-[#F8FAFC] px-6 py-16 text-center">
              <p className="font-display text-lg font-bold text-[#0B3A66]">
                No doctors match your current filters.
              </p>
              <p className="mt-2 text-sm text-slate-600">
                Try broadening your search term or resetting the department and specialization
                selectors.
              </p>
              <button
                type="button"
                onClick={resetFilters}
                className="mt-5 inline-flex h-10 cursor-pointer items-center gap-2 rounded-lg bg-[#0B5FA5] px-5 text-sm font-semibold text-white hover:bg-[#0B3A66]"
              >
                Show All 36 Doctors
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {filteredDoctors.map((doctor) => {
                const dept = getDepartmentById(doctor.departmentId);
                return (
                  <article
                    key={doctor.id}
                    className="flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-[0_2px_10px_rgba(11,58,102,0.03)] transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_12px_28px_rgba(11,58,102,0.08)]"
                  >
                    <DoctorAvatar doctor={doctor} className="h-60 w-full" />

                    <div className="flex flex-1 flex-col p-6">
                      <p className="text-xs font-medium text-[#0D9488]">
                        {dept?.name} · Sample Profile
                      </p>
                      <h2 className="mt-1 font-display text-xl font-bold text-[#0B3A66]">
                        {doctor.name}
                      </h2>
                      <p className="mt-0.5 text-sm font-medium text-slate-700">
                        {doctor.specialization}
                      </p>
                      <p className="mt-1.5 text-xs text-slate-500 tabular-nums">
                        {doctor.qualification} · {doctor.experienceYears} years experience
                      </p>

                      <div className="mt-4 flex items-start gap-2 border-t border-slate-100 pt-3.5 text-xs text-slate-600">
                        <Clock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#0B5FA5]" aria-hidden="true" />
                        <span>{doctor.availabilityLabel}</span>
                      </div>

                      <div className="mt-5 grid grid-cols-2 gap-2.5 pt-1">
                        <button
                          type="button"
                          onClick={() => onViewDoctor(doctor)}
                          className="inline-flex h-10 cursor-pointer items-center justify-center rounded-lg border border-slate-200 px-3 text-xs font-semibold text-[#0B3A66] transition-colors hover:border-[#0B5FA5] hover:bg-sky-50 whitespace-nowrap shrink-0 sm:text-sm"
                        >
                          View Profile
                        </button>
                        <button
                          type="button"
                          onClick={() => onBookDoctor(doctor)}
                          className="inline-flex h-10 cursor-pointer items-center justify-center gap-1.5 rounded-lg bg-[#0B5FA5] px-3 text-xs font-semibold text-white transition-colors hover:bg-[#0B3A66] whitespace-nowrap shrink-0 sm:text-sm"
                        >
                          <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                          Book Visit
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
