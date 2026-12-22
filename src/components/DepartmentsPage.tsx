import { useMemo, useState } from 'react';
import { Calendar, Search, Users } from 'lucide-react';
import type { DepartmentCategory, DepartmentId, Doctor } from '../types';
import { DEPARTMENTS, getDoctorsByDepartment } from '../data/hospitalData';
import { DepartmentVisual } from './DepartmentVisual';
import { DoctorAvatar } from './DoctorAvatar';

interface DepartmentsPageProps {
  onSelectDepartment: (deptId: DepartmentId) => void;
  onBookWithDepartment: (deptId: DepartmentId) => void;
  onViewDoctor: (doctor: Doctor) => void;
}

const CATEGORIES: Array<'All' | DepartmentCategory> = [
  'All',
  'Surgical & Specialty',
  'Internal & Primary',
  'Women & Family',
  'Sensory & Dental',
];

export function DepartmentsPage({
  onSelectDepartment,
  onBookWithDepartment,
  onViewDoctor,
}: DepartmentsPageProps) {
  const [selectedCategory, setSelectedCategory] = useState<'All' | DepartmentCategory>('All');
  const [query, setQuery] = useState('');

  const filteredDepartments = useMemo(() => {
    const q = query.trim().toLowerCase();
    return DEPARTMENTS.filter((dept) => {
      const matchesCat = selectedCategory === 'All' || dept.category === selectedCategory;
      if (!matchesCat) return false;
      if (!q) return true;
      return (
        dept.name.toLowerCase().includes(q) ||
        dept.shortDescription.toLowerCase().includes(q) ||
        dept.services.some((s) => s.toLowerCase().includes(q))
      );
    });
  }, [selectedCategory, query]);

  return (
    <div className="bg-white">
      {/* Header Band */}
      <section className="bg-[#F0F7FC] py-14 sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl">
            <p className="text-sm font-semibold text-[#0D9488]">Clinical Specialties</p>
            <h1 className="mt-2 font-display text-[clamp(2rem,3.6vw,3rem)] font-bold tracking-tight text-[#0B3A66]">
              Our Medical Departments
            </h1>
            <p className="mt-3 text-[16px] leading-relaxed text-slate-600">
              Explore all 12 departments at WeCare Hospitals. Each unit is staffed with its own
              dedicated team of 3 sample specialists ready for outpatient consultations.
            </p>
          </div>

          {/* Search & Category Filter Controls */}
          <div className="mt-8 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex flex-wrap items-center gap-1.5 rounded-xl bg-white p-1.5 shadow-[0_1px_4px_rgba(11,58,102,0.06)] ring-1 ring-slate-200">
              {CATEGORIES.map((category) => {
                const active = selectedCategory === category;
                return (
                  <button
                    key={category}
                    type="button"
                    onClick={() => setSelectedCategory(category)}
                    className={`cursor-pointer rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 sm:text-sm ${
                      active
                        ? 'bg-[#0B5FA5] text-white'
                        : 'text-slate-600 hover:bg-slate-50 hover:text-[#0B3A66]'
                    }`}
                  >
                    {category}
                  </button>
                );
              })}
            </div>

            <div className="relative w-full lg:w-72">
              <Search
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search departments or services..."
                aria-label="Search departments or services"
                className="h-11 w-full rounded-xl border border-slate-200 bg-white pl-10 pr-4 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#0B5FA5] focus:outline-none focus:ring-2 focus:ring-sky-100"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Department Grid */}
      <section className="py-14 sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-6 flex items-center justify-between text-sm text-slate-500">
            <span className="tabular-nums">
              Showing {filteredDepartments.length} of {DEPARTMENTS.length} departments
            </span>
            {(selectedCategory !== 'All' || query.trim()) && (
              <button
                type="button"
                onClick={() => {
                  setSelectedCategory('All');
                  setQuery('');
                }}
                className="cursor-pointer font-medium text-[#0B5FA5] hover:underline"
              >
                Clear filters
              </button>
            )}
          </div>

          {filteredDepartments.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 bg-[#F8FAFC] px-6 py-16 text-center">
              <p className="font-display text-lg font-bold text-[#0B3A66]">
                No departments match your search.
              </p>
              <p className="mt-2 text-sm text-slate-600">
                Try clearing your filters or searching by a different specialty or treatment.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSelectedCategory('All');
                  setQuery('');
                }}
                className="mt-5 inline-flex h-10 cursor-pointer items-center rounded-lg bg-[#0B5FA5] px-5 text-sm font-semibold text-white hover:bg-[#0B3A66]"
              >
                Show All 12 Departments
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-7 md:grid-cols-2 lg:grid-cols-3">
              {filteredDepartments.map((dept) => {
                const deptDoctors = getDoctorsByDepartment(dept.id);
                return (
                  <article
                    key={dept.id}
                    className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-[0_2px_12px_rgba(11,58,102,0.04)] transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_12px_28px_rgba(11,58,102,0.08)]"
                  >
                    <DepartmentVisual department={dept} className="h-44" />

                    <div className="flex flex-1 flex-col p-6">
                      <p className="text-xs font-medium text-[#0D9488]">
                        {dept.category} · {dept.wing}
                      </p>
                      <h2 className="mt-1 font-display text-xl font-bold text-[#0B3A66]">
                        {dept.name}
                      </h2>
                      <p className="mt-2.5 text-sm leading-relaxed text-slate-600">
                        {dept.shortDescription}
                      </p>

                      {/* Available Doctors List */}
                      <div className="mt-5 flex-1 border-t border-slate-100 pt-4">
                        <p className="text-xs font-semibold text-slate-700 tabular-nums">
                          Available Doctors ({deptDoctors.length})
                        </p>
                        <ul className="mt-3 space-y-2.5">
                          {deptDoctors.map((doc) => (
                            <li key={doc.id}>
                              <button
                                type="button"
                                onClick={() => onViewDoctor(doc)}
                                className="flex w-full cursor-pointer items-center gap-3 rounded-lg p-1.5 -mx-1.5 text-left transition-colors hover:bg-sky-50/70"
                              >
                                <DoctorAvatar
                                  doctor={doc}
                                  variant="compact"
                                  className="h-8 w-8 shrink-0"
                                />
                                <div className="min-w-0 flex-1">
                                  <p className="truncate text-sm font-semibold text-[#0B3A66]">
                                    {doc.name}
                                  </p>
                                  <p className="truncate text-xs text-slate-500">
                                    {doc.specialization}
                                  </p>
                                </div>
                              </button>
                            </li>
                          ))}
                        </ul>
                      </div>

                      {/* Actions */}
                      <div className="mt-6 grid grid-cols-2 gap-2.5 pt-4 border-t border-slate-100">
                        <button
                          type="button"
                          onClick={() => onSelectDepartment(dept.id)}
                          className="inline-flex h-10 cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-slate-200 px-3 text-xs font-semibold text-[#0B3A66] transition-colors hover:border-[#0B5FA5] hover:bg-sky-50 whitespace-nowrap shrink-0 sm:text-sm"
                        >
                          <Users className="h-3.5 w-3.5" aria-hidden="true" />
                          View Doctors
                        </button>
                        <button
                          type="button"
                          onClick={() => onBookWithDepartment(dept.id)}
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
