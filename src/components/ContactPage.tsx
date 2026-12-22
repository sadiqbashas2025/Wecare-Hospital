import { useState, type FormEvent } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Loader2,
  Mail,
  MapPin,
  Navigation,
  Phone,
  Send,
} from 'lucide-react';
import { DEPARTMENTS, HOSPITAL_CONTACT } from '../data/hospitalData';
import { validateEmail, validatePhone } from '../utils/storage';
import { getFriendlyFirebaseError, submitContactInquiry } from '../services/firestoreService';
import { useAuth } from '../contexts/AuthContext';

interface ContactErrors {
  name?: string;
  email?: string;
  phone?: string;
  message?: string;
}

export function ContactPage() {
  const { user, profile } = useAuth();
  const [name, setName] = useState(profile?.fullName ?? '');
  const [email, setEmail] = useState(profile?.email ?? user?.email ?? '');
  const [phone, setPhone] = useState(profile?.phone ?? '');
  const [subject, setSubject] = useState('General Inquiry');
  const [message, setMessage] = useState('');
  const [errors, setErrors] = useState<ContactErrors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submittedRef, setSubmittedRef] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitError(null);
    const nextErrors: ContactErrors = {};

    if (name.trim().length < 2) {
      nextErrors.name = 'Please enter your full name.';
    }
    if (!validateEmail(email)) {
      nextErrors.email = 'Please enter a valid email address.';
    }
    if (phone.trim() && !validatePhone(phone)) {
      nextErrors.phone = 'Please enter a valid phone number (at least 10 digits).';
    }
    if (message.trim().length < 10) {
      nextErrors.message = 'Please include a message of at least 10 characters.';
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    setSubmitting(true);
    try {
      const record = await submitContactInquiry(
        {
          name: name.trim(),
          email: email.trim(),
          phone: phone.trim(),
          subject,
          message: message.trim(),
        },
        user?.uid ?? null
      );

      setSubmittedRef(record.id);
      setName('');
      setEmail('');
      setPhone('');
      setSubject('General Inquiry');
      setMessage('');
      setErrors({});
    } catch (err) {
      setSubmitError(
        getFriendlyFirebaseError(err, 'Could not send your message right now. Please try again.')
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="bg-white">
      {/* Header Band */}
      <section className="bg-[#F0F7FC] py-14 sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <p className="text-sm font-semibold text-[#0D9488]">
              WeCare Care Desk · Sample Contact Details
            </p>
            <h1 className="mt-2 font-display text-[clamp(2rem,3.6vw,3rem)] font-bold tracking-tight text-[#0B3A66]">
              Contact Us
            </h1>
            <p className="mt-3 text-[16px] leading-relaxed text-slate-600">
              Reach our outpatient reception, ask a question about departments or visiting hours,
              or locate our main campus. All contact numbers and address details shown below are
              sample placeholders.
            </p>
          </div>
        </div>
      </section>

      {/* Emergency Contact Banner */}
      <section className="bg-white pt-10">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-4 rounded-2xl bg-[#0B3A66] p-6 text-white sm:flex-row sm:items-center sm:justify-between sm:px-8">
            <div className="flex items-start gap-4">
              <div className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-teal-500/20 text-teal-200">
                <AlertCircle className="h-6 w-6" aria-hidden="true" />
              </div>
              <div>
                <h2 className="font-display text-lg font-bold text-white">
                  24/7 Emergency &amp; Trauma Care
                </h2>
                <p className="mt-0.5 text-sm text-sky-100">
                  For urgent medical emergencies, our Emergency Department and ambulance bay remain
                  open around the clock.
                </p>
              </div>
            </div>
            <div className="sm:text-right shrink-0">
              <p className="text-xs text-teal-200">Emergency Hotline (Sample)</p>
              <p className="font-mono text-2xl font-bold tracking-tight text-white tabular-nums">
                {HOSPITAL_CONTACT.emergencyPhone}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Main Content Split */}
      <section className="py-12 sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
            {/* Contact Info + Hours */}
            <div className="space-y-8 lg:col-span-5">
              <div className="space-y-5">
                <h2 className="font-display text-2xl font-bold text-[#0B3A66]">
                  Hospital Information
                </h2>

                <div className="flex items-start gap-3.5 rounded-xl border border-slate-200 bg-white p-4">
                  <div className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-sky-50 text-[#0B5FA5]">
                    <MapPin className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <div>
                    <h3 className="text-sm font-semibold text-[#0B3A66]">Sample Address</h3>
                    <p className="mt-1 text-sm text-slate-600">
                      {HOSPITAL_CONTACT.addressLine1}
                      <br />
                      {HOSPITAL_CONTACT.addressLine2}
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3.5 rounded-xl border border-slate-200 bg-white p-4">
                  <div className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-teal-50 text-[#0D9488]">
                    <Phone className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <div>
                    <h3 className="text-sm font-semibold text-[#0B3A66]">Sample Phone Numbers</h3>
                    <p className="mt-1 text-sm text-slate-600 tabular-nums">
                      Main Reception: {HOSPITAL_CONTACT.mainPhone}
                      <br />
                      Emergency Desk: {HOSPITAL_CONTACT.emergencyPhone}
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3.5 rounded-xl border border-slate-200 bg-white p-4">
                  <div className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-sky-50 text-[#0B5FA5]">
                    <Mail className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <div>
                    <h3 className="text-sm font-semibold text-[#0B3A66]">Sample Email Addresses</h3>
                    <p className="mt-1 text-sm text-slate-600 break-all">
                      General: {HOSPITAL_CONTACT.email}
                      <br />
                      Appointments: {HOSPITAL_CONTACT.appointmentsEmail}
                    </p>
                  </div>
                </div>
              </div>

              {/* Opening Hours */}
              <div className="rounded-2xl border border-slate-200 bg-[#F8FAFC] p-6">
                <div className="flex items-center gap-2.5">
                  <Clock className="h-5 w-5 text-[#0B5FA5]" aria-hidden="true" />
                  <h2 className="font-display text-lg font-bold text-[#0B3A66]">
                    Opening Hours
                  </h2>
                </div>
                <dl className="mt-4 divide-y divide-slate-200/80 text-sm">
                  {HOSPITAL_CONTACT.hours.map((row) => (
                    <div key={row.label} className="flex flex-col gap-0.5 py-3 sm:flex-row sm:items-center sm:justify-between">
                      <dt className="font-medium text-slate-700">{row.label}</dt>
                      <dd className="text-xs font-medium text-[#0B5FA5] tabular-nums sm:text-right">
                        {row.time}
                      </dd>
                    </div>
                  ))}
                </dl>
              </div>
            </div>

            {/* Contact Form */}
            <div className="lg:col-span-7">
              <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-[0_2px_16px_rgba(11,58,102,0.04)] sm:p-8">
                <h2 className="font-display text-2xl font-bold text-[#0B3A66]">
                  Send Us a Message
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  Have a question about specialists, reports, or directions? Our care desk responds
                  promptly during clinic hours.
                </p>

                {submitError && (
                  <div
                    role="alert"
                    className="mt-5 flex items-start gap-3 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800"
                  >
                    <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" aria-hidden="true" />
                    <span>{submitError}</span>
                  </div>
                )}

                {submittedRef && (
                  <div
                    role="status"
                    className="mt-5 flex items-start gap-3 rounded-xl border border-teal-200 bg-teal-50 p-4 text-sm text-teal-900"
                  >
                    <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#0D9488]" aria-hidden="true" />
                    <div>
                      <p className="font-semibold">Message received — thank you for contacting WeCare.</p>
                      <p className="mt-0.5 text-xs text-teal-800 tabular-nums">
                        Reference ID: {submittedRef} (saved to Firebase Firestore).
                      </p>
                    </div>
                  </div>
                )}

                <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-5">
                  <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="contact-name"
                        className="mb-1.5 block text-sm font-semibold text-slate-700"
                      >
                        Full Name *
                      </label>
                      <input
                        id="contact-name"
                        type="text"
                        value={name}
                        onChange={(e) => {
                          setName(e.target.value);
                          setErrors((prev) => ({ ...prev, name: undefined }));
                        }}
                        placeholder="Your full name"
                        className={`h-11 w-full rounded-lg border px-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 ${
                          errors.name
                            ? 'border-rose-400 focus:border-rose-500 focus:ring-rose-100'
                            : 'border-slate-200 focus:border-[#0B5FA5] focus:ring-sky-100'
                        }`}
                      />
                      {errors.name && (
                        <p className="mt-1 text-xs text-rose-600">{errors.name}</p>
                      )}
                    </div>

                    <div>
                      <label
                        htmlFor="contact-email"
                        className="mb-1.5 block text-sm font-semibold text-slate-700"
                      >
                        Email Address *
                      </label>
                      <input
                        id="contact-email"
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
                  </div>

                  <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="contact-phone"
                        className="mb-1.5 block text-sm font-semibold text-slate-700"
                      >
                        Phone Number (Optional)
                      </label>
                      <input
                        id="contact-phone"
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

                    <div>
                      <label
                        htmlFor="contact-subject"
                        className="mb-1.5 block text-sm font-semibold text-slate-700"
                      >
                        Department / Topic
                      </label>
                      <select
                        id="contact-subject"
                        value={subject}
                        onChange={(e) => setSubject(e.target.value)}
                        className="h-11 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 focus:border-[#0B5FA5] focus:outline-none focus:ring-2 focus:ring-sky-100"
                      >
                        <option value="General Inquiry">General Inquiry</option>
                        <option value="Appointment Assistance">Appointment Assistance</option>
                        <option value="Billing & Insurance">Billing &amp; Insurance</option>
                        <option value="Diagnostics & Lab Reports">Diagnostics &amp; Lab Reports</option>
                        {DEPARTMENTS.map((dept) => (
                          <option key={dept.id} value={dept.name}>
                            {dept.name} Department
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="contact-message"
                      className="mb-1.5 block text-sm font-semibold text-slate-700"
                    >
                      Message *
                    </label>
                    <textarea
                      id="contact-message"
                      rows={5}
                      value={message}
                      onChange={(e) => {
                        setMessage(e.target.value);
                        setErrors((prev) => ({ ...prev, message: undefined }));
                      }}
                      placeholder="How can our team assist you?"
                      className={`w-full rounded-lg border px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 ${
                        errors.message
                          ? 'border-rose-400 focus:border-rose-500 focus:ring-rose-100'
                          : 'border-slate-200 focus:border-[#0B5FA5] focus:ring-sky-100'
                      }`}
                    />
                    {errors.message && (
                      <p className="mt-1 text-xs text-rose-600">{errors.message}</p>
                    )}
                  </div>

                  <button
                    type="submit"
                    disabled={submitting}
                    className="inline-flex h-12 cursor-pointer items-center justify-center gap-2 rounded-lg bg-[#0B5FA5] px-7 text-[15px] font-semibold text-white transition-colors hover:bg-[#0B3A66] disabled:cursor-not-allowed disabled:opacity-70"
                  >
                    {submitting ? (
                      <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    ) : (
                      <Send className="h-4 w-4" aria-hidden="true" />
                    )}
                    {submitting ? 'Sending...' : 'Send Message'}
                  </button>
                </form>
              </div>
            </div>
          </div>

          {/* Google Maps Location Placeholder */}
          <div className="mt-12 overflow-hidden rounded-2xl border border-slate-200 bg-[#EAF3FA]">
            <div className="relative h-80 w-full sm:h-96">
              {/* Architectural vector street grid placeholder */}
              <svg
                viewBox="0 0 1200 420"
                className="h-full w-full object-cover"
                preserveAspectRatio="xMidYMid slice"
                aria-hidden="true"
              >
                <rect width="1200" height="420" fill="#E8F2FA" />
                {/* Water bay edge */}
                <path d="M980 0H1200V420H900C920 310 960 190 980 0Z" fill="#CFE6F7" />
                {/* Parks */}
                <rect x="130" y="70" width="160" height="110" rx="18" fill="#D5EFEA" />
                <rect x="690" y="255" width="150" height="105" rx="16" fill="#D5EFEA" />
                {/* Secondary roads */}
                <g stroke="#FFFFFF" strokeWidth="10" strokeLinecap="round">
                  <line x1="0" y1="115" x2="970" y2="115" />
                  <line x1="0" y1="220" x2="940" y2="220" />
                  <line x1="0" y1="325" x2="915" y2="325" />
                  <line x1="185" y1="0" x2="185" y2="420" />
                  <line x1="400" y1="0" x2="400" y2="420" />
                  <line x1="600" y1="0" x2="600" y2="420" />
                  <line x1="800" y1="0" x2="800" y2="420" />
                </g>
                {/* Main Parkway */}
                <path
                  d="M0 245 Q300 185 600 205 T960 165"
                  stroke="#FFFFFF"
                  strokeWidth="18"
                  fill="none"
                />
                <path
                  d="M0 245 Q300 185 600 205 T960 165"
                  stroke="#B8D4EA"
                  strokeWidth="2"
                  strokeDasharray="10 10"
                  fill="none"
                />
                {/* Campus Footprint */}
                <rect x="520" y="135" width="160" height="62" rx="10" fill="#BBD9F0" />
                <rect x="538" y="148" width="60" height="36" rx="5" fill="#0B5FA5" fillOpacity="0.22" />
                <rect x="608" y="148" width="54" height="36" rx="5" fill="#0D9488" fillOpacity="0.26" />
              </svg>

              {/* Center Pin Marker */}
              <div className="pointer-events-none absolute left-1/2 top-[43%] -translate-x-1/2 -translate-y-1/2">
                <div className="flex flex-col items-center">
                  <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#0B5FA5] text-white shadow-lg ring-4 ring-white">
                    <MapPin className="h-6 w-6" aria-hidden="true" />
                  </div>
                  <div className="mt-2 rounded-lg bg-white px-3 py-1.5 text-center shadow-md ring-1 ring-slate-200">
                    <p className="font-display text-xs font-bold text-[#0B3A66]">
                      WeCare Hospitals Campus
                    </p>
                    <p className="font-mono text-[10px] text-slate-500 tabular-nums">
                      {HOSPITAL_CONTACT.coordinates}
                    </p>
                  </div>
                </div>
              </div>

              {/* Info Card Overlay */}
              <div className="absolute bottom-4 left-4 right-4 flex flex-col gap-2 rounded-xl bg-white/95 p-4 shadow-md backdrop-blur-sm ring-1 ring-slate-200 sm:right-auto sm:max-w-sm">
                <p className="text-xs font-semibold text-[#0D9488]">
                  Google Maps Location Placeholder (Sample)
                </p>
                <p className="text-sm font-medium text-[#0B3A66]">
                  {HOSPITAL_CONTACT.addressLine1}, {HOSPITAL_CONTACT.addressLine2}
                </p>
                <div className="flex items-center gap-1.5 text-xs text-slate-600">
                  <Navigation className="h-3.5 w-3.5 text-[#0B5FA5]" aria-hidden="true" />
                  <span>Main entrance parking &amp; ambulance drop-off on Harborview Pkwy</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
