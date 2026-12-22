import { useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Copy,
  Download,
  Edit3,
  Loader2,
  Lock,
  LogOut,
  Mail,
  MessageSquare,
  Plus,
  Search,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import type { AppointmentRecord, AppointmentStatus, ContactSubmission, DepartmentId } from '../types';
import { DEPARTMENTS } from '../data/hospitalData';
import { formatReadableDate, getTodayISO, validateEmail } from '../utils/storage';
import {
  ADMIN_EMAIL,
  deleteAppointmentAdminAtomic,
  getFriendlyFirebaseError,
  subscribeToAllAppointmentsAdmin,
  subscribeToContactInquiriesAdmin,
  updateAppointmentAdminAtomic,
} from '../services/firestoreService';
import { formatAuthError, useAuth } from '../contexts/AuthContext';
import { FirestoreRulesNotice } from './FirestoreRulesNotice';
import { AdminBookingModal } from './AdminBookingModal';

export function AdminPortalPage() {
  const {
    user,
    authReady,
    isAdmin,
    firestorePermissionDenied,
    markPermissionDenied,
    clearPermissionDenied,
    signInWithEmail,
    sendVerificationEmail,
    signOutUser,
  } = useAuth();

  // Admin Login Form state (no hardcoded password)
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginLoading, setLoginLoading] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);

  // Dashboard Data
  const [activeSection, setActiveSection] = useState<'bookings' | 'inquiries'>('bookings');
  const [bookings, setBookings] = useState<AppointmentRecord[]>([]);
  const [inquiries, setInquiries] = useState<ContactSubmission[]>([]);
  const [loadingBookings, setLoadingBookings] = useState(false);
  const [loadingInquiries, setLoadingInquiries] = useState(false);
  const [retryToken, setRetryToken] = useState(0);

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | AppointmentStatus>('All');
  const [deptFilter, setDeptFilter] = useState<'all' | DepartmentId>('all');
  const [dateFilter, setDateFilter] = useState('');

  // Actions & Feedback
  const [feedback, setFeedback] = useState<string | null>(null);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);
  const [verifySent, setVerifySent] = useState(false);
  const [verifyBusy, setVerifyBusy] = useState(false);
  const [copiedUid, setCopiedUid] = useState(false);

  // Modals & Delete confirm
  const [modalOpen, setModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState<'create' | 'edit'>('create');
  const [editingRecord, setEditingRecord] = useState<AppointmentRecord | null>(null);
  const [deleteTargetId, setDeleteTargetId] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  // Subscribe to all bookings and inquiries strictly when authenticated admin
  useEffect(() => {
    if (!authReady || !user || !isAdmin) {
      setBookings([]);
      setInquiries([]);
      return;
    }

    setLoadingBookings(true);
    setLoadingInquiries(true);
    setErrorBanner(null);

    const unsubBookings = subscribeToAllAppointmentsAdmin(
      (items) => {
        setBookings(items);
        setLoadingBookings(false);
        clearPermissionDenied();
      },
      (msg) => {
        setLoadingBookings(false);
        if (msg.includes('permissions denied')) {
          markPermissionDenied();
        } else {
          setErrorBanner(msg);
        }
      }
    );

    const unsubInquiries = subscribeToContactInquiriesAdmin(
      (items) => {
        setInquiries(items);
        setLoadingInquiries(false);
      },
      (msg) => {
        setLoadingInquiries(false);
        if (msg.includes('permissions denied')) {
          markPermissionDenied();
        }
      }
    );

    return () => {
      unsubBookings();
      unsubInquiries();
    };
  }, [authReady, user, isAdmin, retryToken, clearPermissionDenied, markPermissionDenied]);

  const handleAdminLogin = async (e: FormEvent) => {
    e.preventDefault();
    setLoginError(null);

    if (!validateEmail(loginEmail)) {
      setLoginError('Please enter a valid admin email address.');
      return;
    }
    if (loginEmail.trim().toLowerCase() !== ADMIN_EMAIL) {
      setLoginError('Access restricted. Only the authorized WeCare admin account can sign in here.');
      return;
    }
    if (!loginPassword) {
      setLoginError('Please enter the admin password.');
      return;
    }

    setLoginLoading(true);
    try {
      await signInWithEmail(loginEmail.trim(), loginPassword);
      setLoginPassword('');
    } catch (err) {
      setLoginError(formatAuthError(err));
    } finally {
      setLoginLoading(false);
    }
  };

  const handleSendVerify = async () => {
    setVerifyBusy(true);
    setErrorBanner(null);
    try {
      await sendVerificationEmail();
      setVerifySent(true);
    } catch (err) {
      setErrorBanner(formatAuthError(err));
    } finally {
      setVerifyBusy(false);
    }
  };

  const handleCopyUid = async () => {
    if (!user) return;
    try {
      await navigator.clipboard.writeText(user.uid);
      setCopiedUid(true);
      setTimeout(() => setCopiedUid(false), 2000);
    } catch {
      // Clipboard blocked
    }
  };

  const handleQuickStatusChange = async (
    record: AppointmentRecord,
    nextStatus: AppointmentStatus
  ) => {
    if (!user || record.status === nextStatus) return;
    setBusyId(record.id);
    setErrorBanner(null);
    setFeedback(null);
    try {
      await updateAppointmentAdminAtomic(
        record,
        {
          patientName: record.patientName,
          email: record.email,
          phone: record.phone,
          departmentId: record.departmentId,
          departmentName: record.departmentName,
          doctorId: record.doctorId,
          doctorName: record.doctorName,
          doctorSpecialization: record.doctorSpecialization,
          date: record.date,
          timeSlot: record.timeSlot,
          reason: record.reason,
          status: nextStatus,
        },
        user.uid
      );
      setFeedback(`Booking ${record.id} marked as ${nextStatus}.`);
    } catch (err) {
      const msg = getFriendlyFirebaseError(err, 'Could not update booking status.');
      if (msg.includes('permissions denied')) {
        markPermissionDenied();
      }
      setErrorBanner(msg);
    } finally {
      setBusyId(null);
    }
  };

  const handleDeleteBooking = async (record: AppointmentRecord) => {
    setBusyId(record.id);
    setErrorBanner(null);
    setFeedback(null);
    try {
      await deleteAppointmentAdminAtomic(record);
      setDeleteTargetId(null);
      setFeedback(`Booking ${record.id} deleted and its slot lock released.`);
    } catch (err) {
      const msg = getFriendlyFirebaseError(err, 'Could not delete this booking.');
      if (msg.includes('permissions denied')) {
        markPermissionDenied();
      }
      setErrorBanner(msg);
    } finally {
      setBusyId(null);
    }
  };

  const todayISO = getTodayISO();

  const stats = useMemo(() => {
    let confirmed = 0;
    let completed = 0;
    let cancelled = 0;
    let today = 0;
    for (const b of bookings) {
      if (b.status === 'Confirmed') confirmed++;
      else if (b.status === 'Completed') completed++;
      else if (b.status === 'Cancelled') cancelled++;
      if (b.date === todayISO && b.status !== 'Cancelled') today++;
    }
    return { total: bookings.length, confirmed, completed, cancelled, today };
  }, [bookings, todayISO]);

  const filteredBookings = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return bookings.filter((b) => {
      if (statusFilter !== 'All' && b.status !== statusFilter) return false;
      if (deptFilter !== 'all' && b.departmentId !== deptFilter) return false;
      if (dateFilter && b.date !== dateFilter) return false;
      if (!q) return true;
      return (
        b.id.toLowerCase().includes(q) ||
        b.patientName.toLowerCase().includes(q) ||
        b.email.toLowerCase().includes(q) ||
        b.phone.toLowerCase().includes(q) ||
        b.doctorName.toLowerCase().includes(q) ||
        b.departmentName.toLowerCase().includes(q)
      );
    });
  }, [bookings, searchQuery, statusFilter, deptFilter, dateFilter]);

  const exportCsv = () => {
    const headers = [
      'Appointment ID',
      'Status',
      'Patient Name',
      'Email',
      'Phone',
      'Department',
      'Doctor',
      'Date',
      'Time Slot',
      'Reason',
      'Source',
    ];
    const escape = (val: string) => `"${String(val).replace(/"/g, '""')}"`;
    const rows = filteredBookings.map((b) =>
      [
        b.id,
        b.status,
        b.patientName,
        b.email,
        b.phone,
        b.departmentName,
        b.doctorName,
        b.date,
        b.timeSlot,
        b.reason,
        b.bookedBy ?? 'patient',
      ]
        .map(escape)
        .join(',')
    );
    const csv = [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `wecare-bookings-${todayISO}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (!authReady) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center bg-white text-sm text-slate-500">
        <Loader2 className="mr-2.5 h-5 w-5 animate-spin text-[#0B5FA5]" aria-hidden="true" />
        Verifying session...
      </div>
    );
  }

  // Non-admin or logged-out Login Gate
  if (!user || !isAdmin) {
    return (
      <div className="bg-[#F0F7FC] py-16 sm:py-24">
        <div className="mx-auto max-w-md px-4 sm:px-6">
          <div className="rounded-2xl border border-slate-200 bg-white p-7 shadow-[0_8px_32px_rgba(11,58,102,0.08)] sm:p-8">
            <div className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-sky-50 text-[#0B5FA5]">
              <ShieldCheck className="h-6 w-6" aria-hidden="true" />
            </div>
            <h1 className="mt-4 font-display text-2xl font-bold tracking-tight text-[#0B3A66]">
              Admin Portal Sign In
            </h1>
            <p className="mt-1.5 text-sm text-slate-600">
              Restricted area for authorized WeCare Hospitals administrators to manage appointments
              and create new bookings.
            </p>

            {user && !isAdmin && (
              <div
                role="alert"
                className="mt-5 rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs leading-relaxed text-amber-900"
              >
                <p className="font-semibold">Signed in as non-admin ({user.email})</p>
                <p className="mt-1">
                  This account does not have permission to access the admin portal. Sign out to
                  continue with the administrator account.
                </p>
                <button
                  type="button"
                  onClick={() => void signOutUser()}
                  className="mt-3 inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-lg bg-[#0B3A66] px-3.5 text-xs font-semibold text-white hover:bg-[#0B5FA5]"
                >
                  <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                  Sign Out
                </button>
              </div>
            )}

            {(!user || !isAdmin) && (
              <form onSubmit={handleAdminLogin} noValidate className="mt-6 space-y-4">
                {loginError && (
                  <div
                    role="alert"
                    className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-800 sm:text-sm"
                  >
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" aria-hidden="true" />
                    <span>{loginError}</span>
                  </div>
                )}

                <div>
                  <label
                    htmlFor="admin-email"
                    className="mb-1 block text-xs font-semibold text-slate-700"
                  >
                    Admin Email
                  </label>
                  <div className="relative">
                    <Mail
                      className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                      aria-hidden="true"
                    />
                    <input
                      id="admin-email"
                      type="email"
                      autoComplete="username"
                      value={loginEmail}
                      onChange={(e) => setLoginEmail(e.target.value)}
                      placeholder="admin@example.com"
                      className="h-11 w-full rounded-lg border border-slate-200 pl-10 pr-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#0B5FA5] focus:outline-none focus:ring-2 focus:ring-sky-100"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="admin-password"
                    className="mb-1 block text-xs font-semibold text-slate-700"
                  >
                    Password
                  </label>
                  <div className="relative">
                    <Lock
                      className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                      aria-hidden="true"
                    />
                    <input
                      id="admin-password"
                      type="password"
                      autoComplete="current-password"
                      value={loginPassword}
                      onChange={(e) => setLoginPassword(e.target.value)}
                      placeholder="Enter admin password"
                      className="h-11 w-full rounded-lg border border-slate-200 pl-10 pr-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#0B5FA5] focus:outline-none focus:ring-2 focus:ring-sky-100"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loginLoading}
                  className="inline-flex h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-lg bg-[#0B5FA5] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#0B3A66] disabled:opacity-70"
                >
                  {loginLoading && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
                  Sign In to Admin Portal
                </button>
              </form>
            )}

            <p className="mt-5 border-t border-slate-100 pt-4 text-xs leading-relaxed text-slate-500">
              Admin authentication is verified directly by Firebase Authentication. Passwords are
              never stored in the website source code.
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white">
      {/* Top Band */}
      <section className="bg-[#0B3A66] py-10 text-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <p className="text-xs font-semibold text-teal-200">
                WeCare Hospitals · Administration
              </p>
              <h1 className="mt-1 font-display text-3xl font-bold tracking-tight text-white">
                Bookings Management Portal
              </h1>
              <p className="mt-1.5 text-sm text-sky-100">
                Signed in as {user.email}
                {user.emailVerified ? ' · Verified' : ' · Email unverified'}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setModalMode('create');
                  setEditingRecord(null);
                  setModalOpen(true);
                }}
                className="inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-lg bg-[#0D9488] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#0F766E] whitespace-nowrap shrink-0"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                Add New Booking
              </button>
              <button
                type="button"
                onClick={exportCsv}
                disabled={filteredBookings.length === 0}
                className="inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-lg border border-white/25 bg-white/10 px-4 text-sm font-medium text-white transition-colors hover:bg-white/20 disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap shrink-0"
              >
                <Download className="h-4 w-4" aria-hidden="true" />
                Export CSV
              </button>
              <button
                type="button"
                onClick={() => void signOutUser()}
                className="inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-lg border border-white/25 bg-transparent px-3.5 text-sm font-medium text-sky-100 transition-colors hover:bg-white/10 whitespace-nowrap shrink-0"
              >
                <LogOut className="h-4 w-4" aria-hidden="true" />
                Sign Out
              </button>
            </div>
          </div>

          {/* KPI Strip */}
          <div className="mt-8 grid grid-cols-2 gap-6 border-t border-white/15 pt-6 sm:grid-cols-3 lg:grid-cols-5">
            <div>
              <p className="font-display text-3xl font-bold text-white tabular-nums">{stats.total}</p>
              <p className="mt-0.5 text-xs text-sky-200">Total Bookings</p>
            </div>
            <div>
              <p className="font-display text-3xl font-bold text-teal-200 tabular-nums">
                {stats.confirmed}
              </p>
              <p className="mt-0.5 text-xs text-sky-200">Confirmed</p>
            </div>
            <div>
              <p className="font-display text-3xl font-bold text-white tabular-nums">
                {stats.today}
              </p>
              <p className="mt-0.5 text-xs text-sky-200">Scheduled Today</p>
            </div>
            <div>
              <p className="font-display text-3xl font-bold text-sky-200 tabular-nums">
                {stats.completed}
              </p>
              <p className="mt-0.5 text-xs text-sky-200">Completed</p>
            </div>
            <div>
              <p className="font-display text-3xl font-bold text-slate-300 tabular-nums">
                {stats.cancelled}
              </p>
              <p className="mt-0.5 text-xs text-sky-200">Cancelled</p>
            </div>
          </div>
        </div>
      </section>

      <section className="py-10 sm:py-12">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          {/* Email Verification / UID Allowlist Notice */}
          {!user.emailVerified && (
            <div className="mb-6 flex flex-col gap-3 rounded-2xl border border-sky-200 bg-[#F0F7FC] p-4 text-sm text-[#0B3A66] lg:flex-row lg:items-center lg:justify-between">
              <div className="space-y-1">
                <p className="font-semibold">Admin verification required by Firestore security rules</p>
                <p className="text-xs text-slate-600">
                  Verify <span className="font-medium">{user.email}</span> or create a document in
                  Firestore at <code className="font-mono font-semibold">admins/{user.uid}</code>{' '}
                  to grant database admin access.
                </p>
              </div>
              <div className="flex flex-wrap gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => void handleCopyUid()}
                  className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 text-xs font-semibold text-[#0B3A66] hover:bg-slate-50"
                >
                  {copiedUid ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-[#0D9488]" aria-hidden="true" />
                      UID Copied
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                      Copy UID
                    </>
                  )}
                </button>
                <button
                  type="button"
                  disabled={verifyBusy || verifySent}
                  onClick={() => void handleSendVerify()}
                  className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-lg bg-[#0B5FA5] px-3.5 text-xs font-semibold text-white hover:bg-[#0B3A66] disabled:opacity-60"
                >
                  {verifyBusy && <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />}
                  {verifySent ? 'Verification Email Sent' : 'Send Verification Email'}
                </button>
              </div>
            </div>
          )}

          {firestorePermissionDenied && (
            <FirestoreRulesNotice onRetry={() => setRetryToken((t) => t + 1)} />
          )}

          {errorBanner && (
            <div
              role="alert"
              className="mb-6 flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" aria-hidden="true" />
              <span>{errorBanner}</span>
            </div>
          )}

          {feedback && (
            <div
              role="status"
              className="mb-6 flex items-center gap-2.5 rounded-xl border border-teal-200 bg-teal-50 px-4 py-3 text-sm font-medium text-teal-900"
            >
              <CheckCircle2 className="h-4 w-4 shrink-0 text-[#0D9488]" aria-hidden="true" />
              <span>{feedback}</span>
            </div>
          )}

          {/* Section Switch Tabs */}
          <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
            <div className="inline-flex rounded-xl bg-slate-100 p-1">
              <button
                type="button"
                onClick={() => setActiveSection('bookings')}
                className={`cursor-pointer rounded-lg px-4 py-2 text-sm font-semibold transition-colors tabular-nums ${
                  activeSection === 'bookings'
                    ? 'bg-white text-[#0B3A66] shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                All Bookings ({bookings.length})
              </button>
              <button
                type="button"
                onClick={() => setActiveSection('inquiries')}
                className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-4 py-2 text-sm font-semibold transition-colors tabular-nums ${
                  activeSection === 'inquiries'
                    ? 'bg-white text-[#0B3A66] shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <MessageSquare className="h-4 w-4" aria-hidden="true" />
                Contact Messages ({inquiries.length})
              </button>
            </div>
          </div>

          {activeSection === 'bookings' ? (
            <>
              {/* Filter Bar */}
              <div className="mb-6 grid grid-cols-1 gap-3 rounded-2xl border border-slate-200 bg-[#F8FAFC] p-4 md:grid-cols-12">
                <div className="relative md:col-span-4">
                  <Search
                    className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                    aria-hidden="true"
                  />
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search ID, patient, phone, doctor..."
                    aria-label="Search bookings"
                    className="h-10 w-full rounded-lg border border-slate-200 bg-white pl-9 pr-3 text-sm text-slate-900 focus:border-[#0B5FA5] focus:outline-none focus:ring-2 focus:ring-sky-100"
                  />
                </div>

                <div className="md:col-span-3">
                  <select
                    value={deptFilter}
                    onChange={(e) => setDeptFilter(e.target.value as 'all' | DepartmentId)}
                    aria-label="Filter by department"
                    className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 focus:border-[#0B5FA5] focus:outline-none focus:ring-2 focus:ring-sky-100"
                  >
                    <option value="all">All Departments</option>
                    {DEPARTMENTS.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="md:col-span-2">
                  <select
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value as 'All' | AppointmentStatus)}
                    aria-label="Filter by status"
                    className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 focus:border-[#0B5FA5] focus:outline-none focus:ring-2 focus:ring-sky-100"
                  >
                    <option value="All">All Statuses</option>
                    <option value="Confirmed">Confirmed</option>
                    <option value="Completed">Completed</option>
                    <option value="Cancelled">Cancelled</option>
                  </select>
                </div>

                <div className="flex gap-2 md:col-span-3">
                  <input
                    type="date"
                    value={dateFilter}
                    onChange={(e) => setDateFilter(e.target.value)}
                    aria-label="Filter by date"
                    className="h-10 flex-1 rounded-lg border border-slate-200 bg-white px-2.5 text-sm text-slate-900 tabular-nums focus:border-[#0B5FA5] focus:outline-none focus:ring-2 focus:ring-sky-100"
                  />
                  {dateFilter && (
                    <button
                      type="button"
                      onClick={() => setDateFilter('')}
                      className="h-10 cursor-pointer rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-600 hover:bg-slate-50"
                    >
                      Clear
                    </button>
                  )}
                </div>
              </div>

              {loadingBookings ? (
                <div className="flex items-center justify-center rounded-2xl border border-slate-200 py-16 text-sm text-slate-500">
                  <Loader2 className="mr-2.5 h-5 w-5 animate-spin text-[#0B5FA5]" aria-hidden="true" />
                  Loading hospital bookings...
                </div>
              ) : filteredBookings.length === 0 ? (
                <div className="rounded-2xl border border-slate-200 bg-[#F8FAFC] px-6 py-16 text-center">
                  <p className="font-display text-lg font-bold text-[#0B3A66]">
                    No bookings match the current view.
                  </p>
                  <p className="mt-2 text-sm text-slate-600">
                    Try adjusting your filters or add a new appointment from the admin desk.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setModalMode('create');
                      setEditingRecord(null);
                      setModalOpen(true);
                    }}
                    className="mt-5 inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-lg bg-[#0B5FA5] px-5 text-sm font-semibold text-white hover:bg-[#0B3A66]"
                  >
                    <Plus className="h-4 w-4" aria-hidden="true" />
                    Add New Booking
                  </button>
                </div>
              ) : (
                <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-[0_2px_12px_rgba(11,58,102,0.03)]">
                  <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
                    <thead className="bg-[#F8FAFC] text-xs font-semibold text-slate-600">
                      <tr>
                        <th className="px-4 py-3.5 whitespace-nowrap">Booking ID</th>
                        <th className="px-4 py-3.5 whitespace-nowrap">Patient</th>
                        <th className="px-4 py-3.5 whitespace-nowrap">Department &amp; Doctor</th>
                        <th className="px-4 py-3.5 whitespace-nowrap">Date &amp; Time</th>
                        <th className="px-4 py-3.5 whitespace-nowrap">Status</th>
                        <th className="px-4 py-3.5 text-right whitespace-nowrap">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredBookings.map((appt) => {
                        const isBusy = busyId === appt.id;
                        return (
                          <tr key={appt.id} className="align-top hover:bg-sky-50/35">
                            <td className="px-4 py-4">
                              <p className="font-mono text-xs font-bold text-[#0B5FA5] tabular-nums whitespace-nowrap">
                                {appt.id}
                              </p>
                              <p className="mt-0.5 text-[11px] text-slate-500">
                                {appt.bookedBy === 'admin' ? 'Admin entry' : 'Patient portal'}
                              </p>
                            </td>

                            <td className="px-4 py-4">
                              <p className="font-semibold text-[#0B3A66]">{appt.patientName}</p>
                              <p className="text-xs text-slate-500">{appt.email}</p>
                              <p className="text-xs text-slate-500 tabular-nums">{appt.phone}</p>
                            </td>

                            <td className="px-4 py-4">
                              <p className="font-medium text-slate-800">{appt.doctorName}</p>
                              <p className="text-xs text-[#0D9488]">{appt.departmentName}</p>
                              <p className="mt-1 max-w-xs truncate text-xs text-slate-500" title={appt.reason}>
                                {appt.reason}
                              </p>
                            </td>

                            <td className="px-4 py-4 whitespace-nowrap">
                              <p className="font-medium text-slate-800 tabular-nums">
                                {formatReadableDate(appt.date)}
                              </p>
                              <p className="font-mono text-xs font-semibold text-[#0D9488] tabular-nums">
                                {appt.timeSlot}
                              </p>
                            </td>

                            <td className="px-4 py-4">
                              <select
                                value={appt.status}
                                disabled={isBusy}
                                aria-label={`Status for booking ${appt.id}`}
                                onChange={(e) =>
                                  void handleQuickStatusChange(
                                    appt,
                                    e.target.value as AppointmentStatus
                                  )
                                }
                                className={`h-9 rounded-lg border px-2.5 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-sky-100 ${
                                  appt.status === 'Confirmed'
                                    ? 'border-teal-200 bg-teal-50/60 text-[#0F766E]'
                                    : appt.status === 'Completed'
                                    ? 'border-sky-200 bg-sky-50/70 text-[#0B5FA5]'
                                    : 'border-slate-200 bg-slate-100 text-slate-600'
                                }`}
                              >
                                <option value="Confirmed">Confirmed</option>
                                <option value="Completed">Completed</option>
                                <option value="Cancelled">Cancelled</option>
                              </select>
                            </td>

                            <td className="px-4 py-4 text-right whitespace-nowrap">
                              {deleteTargetId === appt.id ? (
                                <div className="inline-flex items-center gap-1.5">
                                  <button
                                    type="button"
                                    disabled={isBusy}
                                    onClick={() => void handleDeleteBooking(appt)}
                                    className="inline-flex h-8 cursor-pointer items-center rounded-md bg-rose-600 px-2.5 text-xs font-semibold text-white hover:bg-rose-700 disabled:opacity-70"
                                  >
                                    Delete
                                  </button>
                                  <button
                                    type="button"
                                    disabled={isBusy}
                                    onClick={() => setDeleteTargetId(null)}
                                    className="inline-flex h-8 cursor-pointer items-center rounded-md border border-slate-200 px-2.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                                  >
                                    Cancel
                                  </button>
                                </div>
                              ) : (
                                <div className="inline-flex items-center gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setModalMode('edit');
                                      setEditingRecord(appt);
                                      setModalOpen(true);
                                    }}
                                    className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-md border border-slate-200 px-2.5 text-xs font-semibold text-[#0B3A66] hover:border-[#0B5FA5] hover:bg-sky-50"
                                  >
                                    <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                                    Edit
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setDeleteTargetId(appt.id)}
                                    aria-label={`Delete booking ${appt.id}`}
                                    className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-md border border-rose-200 text-rose-700 hover:bg-rose-50"
                                  >
                                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                                  </button>
                                </div>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </>
          ) : loadingInquiries ? (
            <div className="flex items-center justify-center rounded-2xl border border-slate-200 py-16 text-sm text-slate-500">
              <Loader2 className="mr-2.5 h-5 w-5 animate-spin text-[#0B5FA5]" aria-hidden="true" />
              Loading contact inquiries...
            </div>
          ) : inquiries.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 bg-[#F8FAFC] px-6 py-16 text-center">
              <p className="font-display text-lg font-bold text-[#0B3A66]">
                No contact inquiries yet.
              </p>
              <p className="mt-2 text-sm text-slate-600">
                Messages submitted through the Contact Us page will appear here automatically.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {inquiries.map((item) => (
                <article
                  key={item.id}
                  className="rounded-2xl border border-slate-200 bg-white p-5 shadow-[0_2px_10px_rgba(11,58,102,0.03)]"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-mono text-xs font-semibold text-[#0B5FA5] tabular-nums">
                        {item.id}
                      </p>
                      <h3 className="mt-0.5 font-display text-base font-bold text-[#0B3A66]">
                        {item.name}
                      </h3>
                      <p className="text-xs text-slate-500">
                        {item.email}
                        {item.phone ? ` · ${item.phone}` : ''}
                      </p>
                    </div>
                    <span className="text-xs font-medium text-[#0D9488]">{item.subject}</span>
                  </div>
                  <p className="mt-3 text-sm leading-relaxed text-slate-700">{item.message}</p>
                  <p className="mt-3 text-[11px] text-slate-400 tabular-nums">
                    Received {new Date(item.createdAt).toLocaleString()}
                  </p>
                </article>
              ))}
            </div>
          )}
        </div>
      </section>

      <AdminBookingModal
        open={modalOpen}
        mode={modalMode}
        adminUid={user.uid}
        existingAppointments={bookings}
        editingAppointment={editingRecord}
        onClose={() => setModalOpen(false)}
        onSuccess={(msg) => {
          setFeedback(msg);
          setErrorBanner(null);
        }}
        onPermissionDenied={markPermissionDenied}
      />
    </div>
  );
}
