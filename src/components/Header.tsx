import { useState, useEffect, useRef } from 'react';
import { Calendar, ChevronDown, LogOut, Menu, ShieldCheck, User, X } from 'lucide-react';
import type { PageRoute } from '../types';
import { useAuth } from '../contexts/AuthContext';
import { BrandLogo } from './BrandLogo';

interface HeaderProps {
  currentPage: PageRoute;
  onNavigate: (page: PageRoute) => void;
  onOpenAuth: (mode?: 'signin' | 'signup') => void;
  onOpenMyBookings: () => void;
}

const NAV_LINKS: Array<{ id: PageRoute; label: string }> = [
  { id: 'home', label: 'Home' },
  { id: 'about', label: 'About Us' },
  { id: 'departments', label: 'Departments' },
  { id: 'doctors', label: 'Doctors' },
  { id: 'contact', label: 'Contact Us' },
];

export function Header({
  currentPage,
  onNavigate,
  onOpenAuth,
  onOpenMyBookings,
}: HeaderProps) {
  const { user, profile, isAdmin, signOutUser } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const onClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setAccountMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', onClickOutside);
    return () => document.removeEventListener('mousedown', onClickOutside);
  }, []);

  const handleLinkClick = (page: PageRoute) => {
    setMobileMenuOpen(false);
    setAccountMenuOpen(false);
    onNavigate(page);
  };

  const displayName =
    profile?.fullName?.split(' ')[0] ||
    user?.displayName?.split(' ')[0] ||
    user?.email?.split('@')[0] ||
    'Account';

  return (
    <header
      className={`sticky top-0 z-40 border-b transition-colors duration-200 ${
        scrolled
          ? 'border-slate-200/90 bg-white/95 backdrop-blur-md shadow-[0_1px_12px_rgba(11,58,102,0.06)]'
          : 'border-slate-100 bg-white'
      }`}
    >
      <div className="mx-auto flex h-[72px] max-w-7xl items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
        {/* Zone 1: Brand Wordmark */}
        <button
          type="button"
          onClick={() => handleLinkClick('home')}
          className="flex cursor-pointer items-center rounded-lg focus-visible:outline-2 focus-visible:outline-offset-4 whitespace-nowrap shrink-0"
          aria-label="WeCare Hospitals home"
        >
          <BrandLogo />
        </button>

        {/* Zone 2: Primary Navigation Links */}
        <nav aria-label="Main navigation" className="hidden lg:flex items-center gap-7">
          {NAV_LINKS.map((link) => {
            const active = currentPage === link.id;
            return (
              <button
                key={link.id}
                type="button"
                onClick={() => handleLinkClick(link.id)}
                className={`relative cursor-pointer py-1.5 text-[14px] font-medium transition-colors whitespace-nowrap shrink-0 ${
                  active ? 'text-[#0B5FA5]' : 'text-slate-600 hover:text-[#0B3A66]'
                }`}
              >
                {link.label}
                <span
                  aria-hidden="true"
                  className={`absolute inset-x-0 -bottom-0.5 h-[2px] rounded-full bg-[#0D9488] transition-opacity duration-200 ${
                    active ? 'opacity-100' : 'opacity-0'
                  }`}
                />
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Account + Primary Action + Mobile Menu Trigger */}
        <div className="flex items-center gap-3 shrink-0">
          {user ? (
            <div ref={menuRef} className="relative hidden sm:block">
              <button
                type="button"
                onClick={() => setAccountMenuOpen((prev) => !prev)}
                className="inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-lg px-2.5 text-[14px] font-medium text-slate-700 transition-colors hover:bg-slate-50 hover:text-[#0B3A66] whitespace-nowrap shrink-0"
                aria-expanded={accountMenuOpen}
                aria-haspopup="menu"
              >
                <User className="h-4 w-4 text-[#0D9488]" aria-hidden="true" />
                <span className="max-w-[110px] truncate">{displayName}</span>
                <ChevronDown className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
              </button>

              {accountMenuOpen && (
                <div
                  role="menu"
                  className="absolute right-0 top-12 z-50 w-56 rounded-xl border border-slate-200 bg-white p-1.5 shadow-lg"
                >
                  <div className="border-b border-slate-100 px-3 py-2">
                    <p className="truncate text-xs font-semibold text-[#0B3A66]">
                      {profile?.fullName || user.displayName || 'Patient Account'}
                    </p>
                    <p className="truncate text-xs text-slate-500">{user.email}</p>
                  </div>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setAccountMenuOpen(false);
                      onOpenMyBookings();
                    }}
                    className="mt-1 flex w-full cursor-pointer items-center gap-2 rounded-lg px-3 py-2 text-left text-sm text-slate-700 hover:bg-sky-50 hover:text-[#0B3A66]"
                  >
                    <Calendar className="h-4 w-4 text-[#0B5FA5]" aria-hidden="true" />
                    My Bookings
                  </button>
                  {isAdmin && (
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => handleLinkClick('admin')}
                      className="flex w-full cursor-pointer items-center gap-2 rounded-lg px-3 py-2 text-left text-sm font-medium text-[#0F766E] hover:bg-teal-50"
                    >
                      <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                      Admin Portal
                    </button>
                  )}
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setAccountMenuOpen(false);
                      void signOutUser();
                    }}
                    className="flex w-full cursor-pointer items-center gap-2 rounded-lg px-3 py-2 text-left text-sm text-rose-700 hover:bg-rose-50"
                  >
                    <LogOut className="h-4 w-4" aria-hidden="true" />
                    Sign Out
                  </button>
                </div>
              )}
            </div>
          ) : (
            <button
              type="button"
              onClick={() => onOpenAuth('signin')}
              className="hidden sm:inline-flex cursor-pointer items-center px-2 py-2 text-[14px] font-medium text-slate-600 transition-colors hover:text-[#0B3A66] whitespace-nowrap shrink-0"
            >
              Sign In
            </button>
          )}

          <button
            type="button"
            onClick={() => handleLinkClick('book')}
            className="hidden sm:inline-flex cursor-pointer items-center justify-center rounded-lg bg-[#0B5FA5] px-4.5 py-2.5 text-[14px] font-semibold text-white transition-all duration-150 hover:bg-[#0B3A66] active:scale-[0.98] whitespace-nowrap shrink-0"
          >
            Book Appointment
          </button>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-lg border border-slate-200 text-slate-700 transition-colors hover:bg-slate-50 lg:hidden"
            aria-label={mobileMenuOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={mobileMenuOpen}
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <nav
          aria-label="Mobile navigation"
          className="border-t border-slate-100 bg-white px-4 pb-5 pt-3 shadow-lg lg:hidden animate-fade-up"
        >
          <div className="flex flex-col space-y-1">
            {NAV_LINKS.map((link) => {
              const active = currentPage === link.id;
              return (
                <button
                  key={link.id}
                  type="button"
                  onClick={() => handleLinkClick(link.id)}
                  className={`flex h-11 w-full cursor-pointer items-center rounded-lg px-3 text-left text-[15px] font-medium transition-colors ${
                    active ? 'bg-sky-50 text-[#0B5FA5]' : 'text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  {link.label}
                </button>
              );
            })}

            <div className="my-2 border-t border-slate-100 pt-2">
              {user ? (
                <>
                  <p className="px-3 pb-1 text-xs text-slate-500">
                    Signed in as {user.email}
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      onOpenMyBookings();
                    }}
                    className="flex h-11 w-full cursor-pointer items-center gap-2 rounded-lg px-3 text-left text-[15px] font-medium text-slate-700 hover:bg-slate-50"
                  >
                    <Calendar className="h-4 w-4 text-[#0B5FA5]" aria-hidden="true" />
                    My Bookings
                  </button>
                  {isAdmin && (
                    <button
                      type="button"
                      onClick={() => handleLinkClick('admin')}
                      className="flex h-11 w-full cursor-pointer items-center gap-2 rounded-lg px-3 text-left text-[15px] font-medium text-[#0F766E] hover:bg-teal-50"
                    >
                      <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                      Admin Portal
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      void signOutUser();
                    }}
                    className="flex h-11 w-full cursor-pointer items-center gap-2 rounded-lg px-3 text-left text-[15px] font-medium text-rose-700 hover:bg-rose-50"
                  >
                    <LogOut className="h-4 w-4" aria-hidden="true" />
                    Sign Out
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    onOpenAuth('signin');
                  }}
                  className="flex h-11 w-full cursor-pointer items-center rounded-lg border border-slate-200 px-3 justify-center text-[15px] font-semibold text-[#0B3A66] hover:bg-slate-50"
                >
                  Sign In / Create Account
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={() => handleLinkClick('book')}
              className="mt-1 flex h-11 w-full cursor-pointer items-center justify-center rounded-lg bg-[#0B5FA5] text-[15px] font-semibold text-white transition-colors hover:bg-[#0B3A66]"
            >
              Book Appointment
            </button>
          </div>
        </nav>
      )}
    </header>
  );
}
