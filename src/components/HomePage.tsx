import { ArrowRight, Calendar, Phone, Star } from 'lucide-react';
import type { DepartmentId, Doctor, PageRoute } from '../types';
import {
  DEPARTMENTS,
  DOCTORS,
  HOSPITAL_CONTACT,
  HOSPITAL_IMAGES,
  HOSPITAL_STATS,
  TESTIMONIALS,
  WHY_CHOOSE_ITEMS,
  getDepartmentById,
} from '../data/hospitalData';
import { DepartmentIcon } from './DepartmentIcon';
import { DepartmentVisual } from './DepartmentVisual';
import { DoctorAvatar } from './DoctorAvatar';

interface HomePageProps {
  onNavigate: (page: PageRoute) => void;
  onSelectDepartment: (deptId: DepartmentId) => void;
  onViewDoctor: (doctor: Doctor) => void;
  onBookWithDepartment: (deptId: DepartmentId) => void;
}

export function HomePage({
  onNavigate,
  onSelectDepartment,
  onViewDoctor,
  onBookWithDepartment,
}: HomePageProps) {
  const featuredDepts = DEPARTMENTS.slice(0, 6);
  const featuredDoctors = DOCTORS.filter((d) => d.featured).slice(0, 4);

  return (
    <div className="bg-white">
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-[#F0F7FC]">
        <div className="absolute inset-0">
          <img
            src={HOSPITAL_IMAGES.heroAtrium}
            alt="Sunlit atrium at WeCare Hospitals with two physicians walking together"
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover object-right md:object-center"
          />
          <div
            className="absolute inset-0 bg-gradient-to-r from-white/95 via-white/88 to-white/20 lg:via-white/80 lg:to-transparent"
            aria-hidden="true"
          />
          <div
            className="absolute inset-0 bg-gradient-to-t from-white/60 via-transparent to-transparent sm:hidden"
            aria-hidden="true"
          />
        </div>

        <div className="relative mx-auto flex min-h-[540px] max-w-7xl items-center px-4 py-16 sm:min-h-[600px] sm:px-6 lg:px-8 lg:py-24">
          <div className="max-w-xl animate-fade-up">
            <p className="text-sm font-semibold text-[#0D9488]">
              WeCare Hospitals · 24/7 Emergency &amp; Specialty Care
            </p>
            <h1 className="mt-4 font-display text-[clamp(2.35rem,4.4vw,3.75rem)] font-bold leading-[1.08] tracking-[-0.025em] text-[#0B3A66]">
              Your Health, Our Priority.
            </h1>
            <p className="mt-5 max-w-lg text-[17px] leading-relaxed text-slate-700 sm:text-lg">
              Compassionate Care. Advanced Technology. Better Lives. Access 12 dedicated medical
              departments, experienced specialists, and instant online appointment booking.
            </p>

            <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
              <button
                type="button"
                onClick={() => onNavigate('book')}
                className="inline-flex h-12 cursor-pointer items-center justify-center gap-2 rounded-lg bg-[#0B5FA5] px-6 text-[15px] font-semibold text-white shadow-[0_8px_20px_rgba(11,95,165,0.22)] transition-all duration-150 hover:bg-[#0B3A66] active:scale-[0.98] whitespace-nowrap shrink-0"
              >
                <Calendar className="h-4 w-4" aria-hidden="true" />
                Book an Appointment
              </button>
              <button
                type="button"
                onClick={() => onNavigate('departments')}
                className="inline-flex h-12 cursor-pointer items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white/90 px-6 text-[15px] font-semibold text-[#0B3A66] backdrop-blur-sm transition-all duration-150 hover:border-[#0B5FA5] hover:bg-white whitespace-nowrap shrink-0"
              >
                Explore Our Departments
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="mt-8 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-slate-600">
              <span className="inline-flex items-center gap-1.5 font-medium text-[#0B3A66]">
                <Phone className="h-4 w-4 text-[#0D9488]" aria-hidden="true" />
                <span className="tabular-nums">Emergency: {HOSPITAL_CONTACT.emergencyPhone}</span>
              </span>
              <span className="text-slate-300" aria-hidden="true">·</span>
              <span>Sample Contact Line</span>
            </div>
          </div>
        </div>
      </section>

      {/* Statistics Band */}
      <section className="bg-[#0B3A66] text-white" aria-label="Hospital highlights">
        <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 lg:py-12">
          <div className="grid grid-cols-2 gap-8 md:grid-cols-4 md:gap-6">
            {HOSPITAL_STATS.map((stat, idx) => (
              <div
                key={stat.label}
                className={`${idx > 0 ? 'md:border-l md:border-white/15 md:pl-8' : ''}`}
              >
                <p className="font-display text-3xl font-bold tracking-tight text-white tabular-nums sm:text-4xl">
                  {stat.value}
                </p>
                <p className="mt-1 text-sm font-semibold text-teal-200">{stat.label}</p>
                <p className="mt-0.5 text-xs text-slate-300">{stat.detail}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Why Choose WeCare */}
      <section className="bg-white py-16 sm:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-end">
            <div className="lg:col-span-6">
              <p className="text-sm font-semibold text-[#0D9488]">Why Choose WeCare</p>
              <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-[#0B3A66] sm:text-4xl">
                Thoughtful clinical standards built around every patient.
              </h2>
            </div>
            <div className="lg:col-span-6 lg:flex lg:justify-end">
              <p className="max-w-md text-[15px] leading-relaxed text-slate-600">
                From preventive checkups to rapid emergency care, our clinicians combine clear
                communication with reliable diagnostics and seamless follow-up.
              </p>
            </div>
          </div>

          <div className="mt-12 grid grid-cols-1 gap-8 border-t border-slate-200 pt-10 sm:grid-cols-2 lg:grid-cols-4">
            {WHY_CHOOSE_ITEMS.map((item) => (
              <div key={item.number} className="flex flex-col">
                <span className="font-mono text-sm font-semibold text-[#0B5FA5] tabular-nums">
                  {item.number}.
                </span>
                <h3 className="mt-3 font-display text-lg font-bold text-[#0B3A66]">
                  {item.title}
                </h3>
                <p className="mt-2.5 text-sm leading-relaxed text-slate-600">
                  {item.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Our Departments */}
      <section className="bg-[#F0F7FC] py-16 sm:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-sm font-semibold text-[#0D9488]">Medical Specialties</p>
              <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-[#0B3A66] sm:text-4xl">
                Our Departments
              </h2>
              <p className="mt-2 max-w-xl text-[15px] text-slate-600">
                Twelve specialized units staffed by dedicated physicians. Explore featured clinics
                below or view the complete directory.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('departments')}
              className="inline-flex cursor-pointer items-center gap-1.5 self-start text-sm font-semibold text-[#0B5FA5] transition-colors hover:text-[#0B3A66] sm:self-auto whitespace-nowrap shrink-0"
            >
              View all 12 departments
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {featuredDepts.map((dept) => {
              const docCount = DOCTORS.filter((d) => d.departmentId === dept.id).length;
              return (
                <article
                  key={dept.id}
                  className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-[0_2px_12px_rgba(11,58,102,0.04)] transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_12px_28px_rgba(11,58,102,0.08)]"
                >
                  <DepartmentVisual department={dept} className="h-44" />
                  <div className="flex flex-1 flex-col p-6">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="font-display text-xl font-bold text-[#0B3A66]">
                        {dept.name}
                      </h3>
                      <span className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${dept.accentBg} ${dept.accentText}`}>
                        <DepartmentIcon name={dept.icon} className="h-4 w-4" />
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-slate-500 tabular-nums">
                      {docCount} specialists available · {dept.wing}
                    </p>
                    <p className="mt-3 flex-1 text-sm leading-relaxed text-slate-600">
                      {dept.shortDescription}
                    </p>
                    <div className="mt-5 flex items-center gap-4 border-t border-slate-100 pt-4">
                      <button
                        type="button"
                        onClick={() => onSelectDepartment(dept.id)}
                        className="cursor-pointer text-sm font-semibold text-[#0B5FA5] transition-colors hover:text-[#0B3A66]"
                      >
                        View Doctors
                      </button>
                      <span className="text-slate-200" aria-hidden="true">|</span>
                      <button
                        type="button"
                        onClick={() => onBookWithDepartment(dept.id)}
                        className="cursor-pointer text-sm font-medium text-[#0D9488] transition-colors hover:text-[#0F766E]"
                      >
                        Book Visit
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* Featured Doctors */}
      <section className="bg-white py-16 sm:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-sm font-semibold text-[#0D9488]">Clinical Leadership</p>
              <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-[#0B3A66] sm:text-4xl">
                Featured Doctors
              </h2>
              <p className="mt-2 max-w-xl text-[15px] text-slate-600">
                Sample profiles representing our medical team of 36 specialists across 12
                departments.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('doctors')}
              className="inline-flex cursor-pointer items-center gap-1.5 self-start text-sm font-semibold text-[#0B5FA5] transition-colors hover:text-[#0B3A66] sm:self-auto whitespace-nowrap shrink-0"
            >
              Meet all 36 doctors
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {featuredDoctors.map((doctor) => {
              const dept = getDepartmentById(doctor.departmentId);
              return (
                <article
                  key={doctor.id}
                  className="flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_12px_28px_rgba(11,58,102,0.08)]"
                >
                  <DoctorAvatar doctor={doctor} className="h-64 w-full" />
                  <div className="flex flex-1 flex-col p-5">
                    <p className="text-xs font-medium text-[#0D9488]">
                      {dept?.name}
                    </p>
                    <h3 className="mt-1 font-display text-lg font-bold text-[#0B3A66]">
                      {doctor.name}
                    </h3>
                    <p className="mt-0.5 text-sm text-slate-600">
                      {doctor.specialization}
                    </p>
                    <p className="mt-2 text-xs text-slate-500 tabular-nums">
                      {doctor.qualification} · {doctor.experienceYears} yrs experience
                    </p>
                    <div className="mt-5 pt-4 border-t border-slate-100">
                      <button
                        type="button"
                        onClick={() => onViewDoctor(doctor)}
                        className="inline-flex h-10 w-full cursor-pointer items-center justify-center rounded-lg border border-slate-200 text-sm font-semibold text-[#0B3A66] transition-colors hover:border-[#0B5FA5] hover:bg-sky-50"
                      >
                        View Profile
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* Patient Testimonials */}
      <section className="bg-[#F0F7FC] py-16 sm:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <p className="text-sm font-semibold text-[#0D9488]">Sample Patient Testimonials</p>
            <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-[#0B3A66] sm:text-4xl">
              Stories of steady recovery and trusted care.
            </h2>
            <p className="mt-2 text-sm text-slate-500">
              Illustrative sample reviews shown for demonstration purposes.
            </p>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-3">
            {TESTIMONIALS.map((item) => (
              <figure
                key={item.id}
                className="flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-7 shadow-[0_2px_10px_rgba(11,58,102,0.03)]"
              >
                <div>
                  <div className="flex items-center gap-0.5 text-amber-500" aria-label={`${item.rating} out of 5 stars`}>
                    {Array.from({ length: item.rating }).map((_, idx) => (
                      <Star key={idx} className="h-4 w-4 fill-current" aria-hidden="true" />
                    ))}
                  </div>
                  <blockquote className="mt-4 text-[15px] leading-relaxed text-slate-700">
                    “{item.quote}”
                  </blockquote>
                </div>

                <figcaption className="mt-6 border-t border-slate-100 pt-4">
                  <p className="font-display text-sm font-bold text-[#0B3A66]">
                    {item.patientName}
                  </p>
                  <p className="mt-0.5 text-xs text-slate-500">
                    {item.department} · {item.location} · {item.visitMonth}
                  </p>
                </figcaption>
              </figure>
            ))}
          </div>
        </div>
      </section>

      {/* Call to Action */}
      <section className="bg-white py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#0B3A66] via-[#0B5FA5] to-[#0D9488] px-6 py-14 text-center sm:px-12 lg:py-16">
            <div className="mx-auto max-w-2xl">
              <h2 className="font-display text-3xl font-bold tracking-tight text-white sm:text-4xl">
                Take the First Step Towards Better Health.
              </h2>
              <p className="mt-4 text-base leading-relaxed text-sky-100 sm:text-lg">
                Choose your preferred department, select an available specialist and time slot, and
                receive an instant appointment ID.
              </p>
              <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
                <button
                  type="button"
                  onClick={() => onNavigate('book')}
                  className="inline-flex h-12 cursor-pointer items-center justify-center gap-2 rounded-lg bg-white px-7 text-[15px] font-semibold text-[#0B3A66] transition-all duration-150 hover:bg-sky-50 active:scale-[0.98] whitespace-nowrap shrink-0"
                >
                  <Calendar className="h-4 w-4 text-[#0B5FA5]" aria-hidden="true" />
                  Book Appointment
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('contact')}
                  className="inline-flex h-12 cursor-pointer items-center justify-center rounded-lg border border-white/30 bg-white/10 px-6 text-[15px] font-medium text-white backdrop-blur-sm transition-colors hover:bg-white/20 whitespace-nowrap shrink-0"
                >
                  Contact Our Care Desk
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
