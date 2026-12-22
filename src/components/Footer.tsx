import { Mail, MapPin, Phone, Clock } from 'lucide-react';
import type { DepartmentId, PageRoute } from '../types';
import { DEPARTMENTS, HOSPITAL_CONTACT } from '../data/hospitalData';
import { BrandLogo } from './BrandLogo';

interface FooterProps {
  onNavigate: (page: PageRoute) => void;
  onSelectDepartment: (deptId: DepartmentId) => void;
}

const SOCIAL_LINKS = [
  {
    name: 'Facebook',
    href: '#facebook',
    svg: (
      <path d="M14 13.5h2.5l1-4H14v-2c0-1.03 0-2 2-2h1.5V2.14c-.326-.043-1.557-.14-2.857-.14C11.928 2 10 3.657 10 6.7v2.8H7v4h3V22h4v-8.5z" />
    ),
  },
  {
    name: 'X',
    href: '#x',
    svg: (
      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
    ),
  },
  {
    name: 'Instagram',
    href: '#instagram',
    svg: (
      <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838a6.162 6.162 0 1 0 0 12.324 6.162 6.162 0 0 0 0-12.324zM12 16a4 4 0 1 1 0-8 4 4 0 0 1 0 8zm6.406-11.845a1.44 1.44 0 1 0 0 2.881 1.44 1.44 0 0 0 0-2.881z" />
    ),
  },
  {
    name: 'LinkedIn',
    href: '#linkedin',
    svg: (
      <path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37h2.77z" />
    ),
  },
];

export function Footer({ onNavigate, onSelectDepartment }: FooterProps) {
  const firstHalfDepts = DEPARTMENTS.slice(0, 6);
  const secondHalfDepts = DEPARTMENTS.slice(6, 12);

  return (
    <footer className="bg-[#0B2D4E] text-slate-200">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8 lg:py-16">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-2 lg:grid-cols-12">
          {/* Brand Column */}
          <div className="lg:col-span-4">
            <button
              type="button"
              onClick={() => onNavigate('home')}
              className="cursor-pointer rounded-lg focus-visible:outline-2 focus-visible:outline-offset-4"
            >
              <BrandLogo inverted />
            </button>
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-slate-300">
              Compassionate Care. Advanced Technology. Better Lives. WeCare Hospitals brings
              together dedicated specialists, modern diagnostic technology, and streamlined patient
              scheduling across 12 medical departments.
            </p>
            <div className="mt-6 flex items-center gap-3">
              {SOCIAL_LINKS.map((item) => (
                <a
                  key={item.name}
                  href={item.href}
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate('contact');
                  }}
                  aria-label={`WeCare Hospitals on ${item.name}`}
                  className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-white/15 bg-white/5 text-slate-200 transition-colors hover:border-teal-400/50 hover:bg-white/15 hover:text-white"
                >
                  <svg viewBox="0 0 24 24" className="h-4 w-4 fill-current" aria-hidden="true">
                    {item.svg}
                  </svg>
                </a>
              ))}
            </div>
          </div>

          {/* Quick Links */}
          <div className="lg:col-span-2">
            <h3 className="font-display text-sm font-semibold text-white">Quick Links</h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              {(
                [
                  { id: 'home', label: 'Home' },
                  { id: 'about', label: 'About Us' },
                  { id: 'departments', label: 'Departments' },
                  { id: 'doctors', label: 'Our Doctors' },
                  { id: 'book', label: 'Book Appointment' },
                  { id: 'contact', label: 'Contact Us' },
                  { id: 'admin', label: 'Admin Portal' },
                ] as Array<{ id: PageRoute; label: string }>
              ).map((item) => (
                <li key={item.id}>
                  <button
                    type="button"
                    onClick={() => onNavigate(item.id)}
                    className="cursor-pointer text-slate-300 transition-colors hover:text-teal-200"
                  >
                    {item.label}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          {/* Departments */}
          <div className="lg:col-span-3">
            <h3 className="font-display text-sm font-semibold text-white">Departments</h3>
            <div className="mt-4 grid grid-cols-2 gap-x-4 gap-y-2.5 text-sm">
              <ul className="space-y-2.5">
                {firstHalfDepts.map((dept) => (
                  <li key={dept.id}>
                    <button
                      type="button"
                      onClick={() => onSelectDepartment(dept.id)}
                      className="cursor-pointer text-left text-slate-300 transition-colors hover:text-teal-200"
                    >
                      {dept.name}
                    </button>
                  </li>
                ))}
              </ul>
              <ul className="space-y-2.5">
                {secondHalfDepts.map((dept) => (
                  <li key={dept.id}>
                    <button
                      type="button"
                      onClick={() => onSelectDepartment(dept.id)}
                      className="cursor-pointer text-left text-slate-300 transition-colors hover:text-teal-200"
                    >
                      {dept.name}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Contact Info */}
          <div className="lg:col-span-3">
            <h3 className="font-display text-sm font-semibold text-white">Contact Information</h3>
            <ul className="mt-4 space-y-3 text-sm text-slate-300">
              <li className="flex items-start gap-2.5">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-teal-300" aria-hidden="true" />
                <span>
                  {HOSPITAL_CONTACT.addressLine1}
                  <br />
                  {HOSPITAL_CONTACT.addressLine2}
                </span>
              </li>
              <li className="flex items-center gap-2.5">
                <Phone className="h-4 w-4 shrink-0 text-teal-300" aria-hidden="true" />
                <span className="tabular-nums">{HOSPITAL_CONTACT.mainPhone} (Sample)</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Mail className="h-4 w-4 shrink-0 text-teal-300" aria-hidden="true" />
                <span className="break-all">{HOSPITAL_CONTACT.email}</span>
              </li>
              <li className="flex items-start gap-2.5">
                <Clock className="mt-0.5 h-4 w-4 shrink-0 text-teal-300" aria-hidden="true" />
                <span>Emergency Care Open 24/7</span>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col gap-3 border-t border-white/10 pt-6 text-xs text-slate-400 sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} WeCare Hospitals. All rights reserved.</p>
          <p>
            Sample healthcare demonstration — doctor profiles, testimonials, and contact details are
            fictional. Accounts and bookings are stored in Firebase.
          </p>
        </div>
      </div>
    </footer>
  );
}
