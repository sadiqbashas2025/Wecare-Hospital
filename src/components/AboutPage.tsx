import { ArrowRight, Calendar, CheckCircle2, Eye, Target } from 'lucide-react';
import type { PageRoute } from '../types';
import {
  CORE_VALUES,
  HOSPITAL_IMAGES,
  HOSPITAL_MILESTONES,
  HOSPITAL_STATS,
} from '../data/hospitalData';

interface AboutPageProps {
  onNavigate: (page: PageRoute) => void;
}

const TRUST_REASONS = [
  'Board-certified specialists collaborating across 12 integrated clinical departments',
  'Low-radiation digital imaging and dedicated 3T MRI neuro-diagnostic facilities',
  'Real-time slot scheduling that prevents double-booking and reduces waiting room time',
  'Clear treatment explanations, written discharge summaries, and 24/7 pharmacy access',
];

export function AboutPage({ onNavigate }: AboutPageProps) {
  return (
    <div className="bg-white">
      {/* Page Hero */}
      <section className="bg-[#F0F7FC] py-14 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 items-stretch gap-10 lg:grid-cols-12">
            <div className="flex flex-col justify-center lg:col-span-6">
              <p className="text-sm font-semibold text-[#0D9488]">About WeCare Hospitals</p>
              <h1 className="mt-3 font-display text-[clamp(2rem,3.6vw,3rem)] font-bold leading-tight tracking-tight text-[#0B3A66]">
                Modern medicine guided by human warmth.
              </h1>
              <p className="mt-5 text-[16px] leading-relaxed text-slate-600">
                WeCare Hospitals was built on a straightforward promise: every patient deserves
                timely access to skilled specialists, dependable diagnostic technology, and a calm
                environment where questions are always welcome.
              </p>
              <p className="mt-4 text-sm leading-relaxed text-slate-500">
                Note: Facility figures, story milestones, and clinical directories on this site are
                curated sample content prepared for WeCare Hospitals.
              </p>
              <div className="mt-7 flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => onNavigate('doctors')}
                  className="inline-flex h-11 cursor-pointer items-center gap-2 rounded-lg bg-[#0B5FA5] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#0B3A66]"
                >
                  Meet Our Specialists
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('book')}
                  className="inline-flex h-11 cursor-pointer items-center gap-2 rounded-lg border border-slate-300 bg-white px-5 text-sm font-semibold text-[#0B3A66] transition-colors hover:border-[#0B5FA5]"
                >
                  <Calendar className="h-4 w-4" aria-hidden="true" />
                  Book Appointment
                </button>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="h-72 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm sm:h-96 lg:h-full">
                <img
                  src={HOSPITAL_IMAGES.diagnosticsSuite}
                  alt="WeCare Hospitals advanced diagnostic MRI imaging suite"
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Stats Strip */}
      <section className="border-b border-slate-200 bg-white py-10">
        <div className="mx-auto grid max-w-7xl grid-cols-2 gap-6 px-4 sm:px-6 md:grid-cols-4 lg:px-8">
          {HOSPITAL_STATS.map((stat) => (
            <div key={stat.label}>
              <p className="font-display text-3xl font-bold text-[#0B3A66] tabular-nums">
                {stat.value}
              </p>
              <p className="mt-1 text-sm font-semibold text-[#0D9488]">{stat.label}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Hospital Story */}
      <section className="bg-white py-16 sm:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <p className="text-sm font-semibold text-[#0D9488]">Our Hospital Story</p>
            <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-[#0B3A66] sm:text-4xl">
              Growing alongside the families we care for.
            </h2>
            <p className="mt-3 text-[15px] leading-relaxed text-slate-600">
              Over the past fifteen years, WeCare has expanded from a three-room community clinic
              into a multi-specialty hospital center connecting preventive care, surgery, imaging,
              and 24/7 emergency response under one roof.
            </p>
          </div>

          <div className="mt-12 grid grid-cols-1 gap-8 border-t border-slate-200 pt-10 sm:grid-cols-2 lg:grid-cols-4">
            {HOSPITAL_MILESTONES.map((milestone) => (
              <div key={milestone.year} className="flex flex-col">
                <span className="font-mono text-2xl font-bold text-[#0B5FA5] tabular-nums">
                  {milestone.year}
                </span>
                <h3 className="mt-2 font-display text-lg font-bold text-[#0B3A66]">
                  {milestone.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">
                  {milestone.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Mission & Vision */}
      <section className="bg-[#F0F7FC] py-16 sm:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-8 md:grid-cols-2">
            <div className="rounded-2xl border border-slate-200/80 bg-white p-8 shadow-[0_2px_12px_rgba(11,58,102,0.03)]">
              <div className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-sky-50 text-[#0B5FA5]">
                <Target className="h-5 w-5" aria-hidden="true" />
              </div>
              <h2 className="mt-5 font-display text-2xl font-bold text-[#0B3A66]">Our Mission</h2>
              <p className="mt-3 text-[15px] leading-relaxed text-slate-600">
                To deliver safe, evidence-based medical care with genuine empathy—ensuring every
                patient understands their health, feels heard by their physicians, and experiences
                coordinated support from first appointment to recovery.
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200/80 bg-white p-8 shadow-[0_2px_12px_rgba(11,58,102,0.03)]">
              <div className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-teal-50 text-[#0D9488]">
                <Eye className="h-5 w-5" aria-hidden="true" />
              </div>
              <h2 className="mt-5 font-display text-2xl font-bold text-[#0B3A66]">Our Vision</h2>
              <p className="mt-3 text-[15px] leading-relaxed text-slate-600">
                To be the region’s most trusted healthcare campus—recognized for clinical clarity,
                calm healing spaces, responsible adoption of medical technology, and equitable
                access for every generation.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Core Values */}
      <section className="bg-white py-16 sm:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <p className="text-sm font-semibold text-[#0D9488]">Our Core Values</p>
            <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-[#0B3A66] sm:text-4xl">
              Principles that shape every consultation.
            </h2>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {CORE_VALUES.map((value, idx) => (
              <div
                key={value.title}
                className="rounded-2xl border border-slate-200 bg-white p-6"
              >
                <span className="font-mono text-xs font-semibold text-[#0D9488] tabular-nums">
                  0{idx + 1}
                </span>
                <h3 className="mt-3 font-display text-lg font-bold text-[#0B3A66]">
                  {value.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">
                  {value.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Why Patients Trust Us & Facilities Gallery */}
      <section className="bg-[#F0F7FC] py-16 sm:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <p className="text-sm font-semibold text-[#0D9488]">Facilities &amp; Trust</p>
              <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-[#0B3A66]">
                Why Patients Trust WeCare
              </h2>
              <p className="mt-3 text-[15px] leading-relaxed text-slate-600">
                Our architecture prioritizes daylight, quiet recovery wings, clear wayfinding, and
                seamless communication between imaging, laboratories, and specialist clinics.
              </p>

              <ul className="mt-6 space-y-3.5">
                {TRUST_REASONS.map((reason) => (
                  <li key={reason} className="flex items-start gap-3 text-sm text-slate-700">
                    <CheckCircle2
                      className="mt-0.5 h-5 w-5 shrink-0 text-[#0D9488]"
                      aria-hidden="true"
                    />
                    <span>{reason}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:col-span-7">
              <figure className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
                <img
                  src={HOSPITAL_IMAGES.cardiologyRoom}
                  alt="Cardiologist discussing echocardiogram results with a patient"
                  referrerPolicy="no-referrer"
                  className="h-56 w-full object-cover"
                />
                <figcaption className="p-4">
                  <p className="font-display text-sm font-bold text-[#0B3A66]">
                    Heart &amp; Vascular Consultation Rooms
                  </p>
                  <p className="mt-0.5 text-xs text-slate-500">East Wing · Level 3</p>
                </figcaption>
              </figure>

              <figure className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
                <img
                  src={HOSPITAL_IMAGES.pediatricsRoom}
                  alt="Pediatrician examining a cheerful young child with parent nearby"
                  referrerPolicy="no-referrer"
                  className="h-56 w-full object-cover"
                />
                <figcaption className="p-4">
                  <p className="font-display text-sm font-bold text-[#0B3A66]">
                    Family-Friendly Pediatrics Suites
                  </p>
                  <p className="mt-0.5 text-xs text-slate-500">Family Wing · Level 1</p>
                </figcaption>
              </figure>

              <figure className="overflow-hidden rounded-2xl border border-slate-200 bg-white sm:col-span-2">
                <img
                  src={HOSPITAL_IMAGES.heroAtrium}
                  alt="WeCare Hospitals sunlit central atrium and patient reception area"
                  referrerPolicy="no-referrer"
                  className="h-60 w-full object-cover object-center"
                />
                <figcaption className="p-4">
                  <p className="font-display text-sm font-bold text-[#0B3A66]">
                    Daylit Main Atrium &amp; Accessible Care Pavilions
                  </p>
                  <p className="mt-0.5 text-xs text-slate-500">
                    Central Reception · Ground Level · Barrier-free access across all wings
                  </p>
                </figcaption>
              </figure>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
