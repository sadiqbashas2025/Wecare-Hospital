import { useCallback, useEffect, useState } from 'react';
import type { DepartmentId, Doctor, PageRoute, AppointmentRecord } from './types';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { subscribeToUserAppointments } from './services/firestoreService';
import { Header } from './components/Header';
import { Footer } from './components/Footer';
import { HomePage } from './components/HomePage';
import { AboutPage } from './components/AboutPage';
import { DepartmentsPage } from './components/DepartmentsPage';
import { DoctorsPage } from './components/DoctorsPage';
import { BookingPage } from './components/BookingPage';
import { ContactPage } from './components/ContactPage';
import { DoctorDetailModal } from './components/DoctorDetailModal';
import { AuthModal } from './components/AuthModal';
import { AdminPortalPage } from './components/AdminPortalPage';

function AppShell() {
  const { user, authReady, markPermissionDenied, clearPermissionDenied } = useAuth();
  const [currentPage, setCurrentPage] = useState<PageRoute>(() =>
    window.location.hash === '#admin' ? 'admin' : 'home'
  );
  const [doctorFilterDept, setDoctorFilterDept] = useState<DepartmentId | 'all'>('all');
  const [bookingPreselectDept, setBookingPreselectDept] = useState<DepartmentId | undefined>(
    undefined
  );
  const [bookingPreselectDoctor, setBookingPreselectDoctor] = useState<string | undefined>(
    undefined
  );
  const [bookingInitialTab, setBookingInitialTab] = useState<'book' | 'lookup'>('book');
  const [activeDoctorModal, setActiveDoctorModal] = useState<Doctor | null>(null);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authModalMode, setAuthModalMode] = useState<'signin' | 'signup'>('signin');

  const [appointments, setAppointments] = useState<AppointmentRecord[]>([]);
  const [appointmentsLoading, setAppointmentsLoading] = useState(false);
  const [appointmentsError, setAppointmentsError] = useState<string | null>(null);
  const [retryToken, setRetryToken] = useState(0);

  const handleRetryFirestore = useCallback(() => {
    setAppointmentsError(null);
    clearPermissionDenied();
    setRetryToken((prev) => prev + 1);
  }, [clearPermissionDenied]);

  useEffect(() => {
    if (!authReady) return;
    if (!user) {
      setAppointments([]);
      setAppointmentsLoading(false);
      setAppointmentsError(null);
      return;
    }

    setAppointmentsLoading(true);
    setAppointmentsError(null);
    const unsubscribe = subscribeToUserAppointments(
      user.uid,
      (records) => {
        setAppointments(records);
        setAppointmentsLoading(false);
        clearPermissionDenied();
      },
      (message) => {
        setAppointmentsError(message);
        setAppointmentsLoading(false);
        if (message.includes('permissions denied')) {
          markPermissionDenied();
        }
      }
    );

    return unsubscribe;
  }, [authReady, user, retryToken, clearPermissionDenied, markPermissionDenied]);

  useEffect(() => {
    const onHash = () => {
      if (window.location.hash === '#admin') {
        setCurrentPage('admin');
      }
    };
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  const navigate = useCallback((page: PageRoute) => {
    setCurrentPage(page);
    if (page === 'admin') {
      window.history.replaceState(null, '', '#admin');
    } else if (window.location.hash === '#admin') {
      window.history.replaceState(null, '', window.location.pathname);
    }
    if (page === 'doctors') {
      setDoctorFilterDept('all');
    }
    if (page === 'book') {
      setBookingPreselectDept(undefined);
      setBookingPreselectDoctor(undefined);
      setBookingInitialTab('book');
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleOpenAuth = useCallback((mode: 'signin' | 'signup' = 'signin') => {
    setAuthModalMode(mode);
    setAuthModalOpen(true);
  }, []);

  const handleOpenMyBookings = useCallback(() => {
    setBookingPreselectDept(undefined);
    setBookingPreselectDoctor(undefined);
    setBookingInitialTab('lookup');
    setCurrentPage('book');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleSelectDepartment = useCallback((deptId: DepartmentId) => {
    setDoctorFilterDept(deptId);
    setCurrentPage('doctors');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleBookWithDepartment = useCallback((deptId: DepartmentId) => {
    setBookingPreselectDept(deptId);
    setBookingPreselectDoctor(undefined);
    setBookingInitialTab('book');
    setCurrentPage('book');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleBookDoctor = useCallback((doctor: Doctor) => {
    setActiveDoctorModal(null);
    setBookingPreselectDept(doctor.departmentId);
    setBookingPreselectDoctor(doctor.id);
    setBookingInitialTab('book');
    setCurrentPage('book');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  return (
    <div className="flex min-h-screen flex-col bg-white text-slate-900">
      <Header
        currentPage={currentPage}
        onNavigate={navigate}
        onOpenAuth={handleOpenAuth}
        onOpenMyBookings={handleOpenMyBookings}
      />

      <main className="flex-1">
        {currentPage === 'home' && (
          <HomePage
            onNavigate={navigate}
            onSelectDepartment={handleSelectDepartment}
            onViewDoctor={setActiveDoctorModal}
            onBookWithDepartment={handleBookWithDepartment}
          />
        )}

        {currentPage === 'about' && <AboutPage onNavigate={navigate} />}

        {currentPage === 'departments' && (
          <DepartmentsPage
            onSelectDepartment={handleSelectDepartment}
            onBookWithDepartment={handleBookWithDepartment}
            onViewDoctor={setActiveDoctorModal}
          />
        )}

        {currentPage === 'doctors' && (
          <DoctorsPage
            initialDepartmentId={doctorFilterDept}
            onViewDoctor={setActiveDoctorModal}
            onBookDoctor={handleBookDoctor}
          />
        )}

        {currentPage === 'book' && (
          <BookingPage
            appointments={appointments}
            appointmentsLoading={appointmentsLoading}
            appointmentsError={appointmentsError}
            initialDepartmentId={bookingPreselectDept}
            initialDoctorId={bookingPreselectDoctor}
            initialTab={bookingInitialTab}
            onRetryFirestore={handleRetryFirestore}
          />
        )}

        {currentPage === 'contact' && <ContactPage />}

        {currentPage === 'admin' && <AdminPortalPage />}
      </main>

      <Footer onNavigate={navigate} onSelectDepartment={handleSelectDepartment} />

      <DoctorDetailModal
        doctor={activeDoctorModal}
        onClose={() => setActiveDoctorModal(null)}
        onBookDoctor={handleBookDoctor}
      />

      <AuthModal
        open={authModalOpen}
        initialMode={authModalMode}
        onClose={() => setAuthModalOpen(false)}
      />
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <AppShell />
    </AuthProvider>
  );
}
