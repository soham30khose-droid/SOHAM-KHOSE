import { useEffect, useRef } from 'react';
import type { ClinicConfig } from '../config/clinicConfig';
import { getTelUrl, sanitizeExternalUrl } from '../utils/clinicHelpers';

interface HeaderProps {
  config: ClinicConfig;
  mobileMenuOpen: boolean;
  onMobileMenuOpenChange: (open: boolean) => void;
}

const NAV_LINKS = [
  { label: 'Treatments', href: '#treatments' },
  { label: 'Practice', href: '#practice' },
  { label: 'Location', href: '#location' },
] as const;

export function Header({
  config,
  mobileMenuOpen,
  onMobileMenuOpenChange,
}: HeaderProps) {
  const toggleButtonRef = useRef<HTMLButtonElement>(null);
  const drawerRef = useRef<HTMLDivElement>(null);
  const firstMenuLinkRef = useRef<HTMLAnchorElement>(null);
  const wasOpenRef = useRef(false);

  const safeLogoUrl = sanitizeExternalUrl(config.logoUrl, true);
  const telUrl = getTelUrl(config.phoneDisplay, config.whatsappNumber);

  // Lock background scrolling when mobile menu is open, restore cleanly on close/unmount.
  useEffect(() => {
    if (!mobileMenuOpen) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [mobileMenuOpen]);

  // Manage Escape key close, Tab focus trapping inside the mobile drawer, and desktop resize cleanup.
  useEffect(() => {
    if (mobileMenuOpen) {
      wasOpenRef.current = true;
      const timer = window.setTimeout(() => {
        firstMenuLinkRef.current?.focus();
      }, 60);

      const handleKeyDown = (event: KeyboardEvent) => {
        if (event.key === 'Escape') {
          event.preventDefault();
          onMobileMenuOpenChange(false);
          return;
        }

        if (event.key === 'Tab' && drawerRef.current) {
          const focusables = drawerRef.current.querySelectorAll<HTMLElement>(
            'a[href], button:not([disabled])',
          );
          if (focusables.length === 0) return;

          const first = focusables[0];
          const last = focusables[focusables.length - 1];

          if (event.shiftKey && document.activeElement === first) {
            event.preventDefault();
            last.focus();
          } else if (!event.shiftKey && document.activeElement === last) {
            event.preventDefault();
            first.focus();
          }
        }
      };

      const handleResize = () => {
        if (window.innerWidth >= 768) {
          onMobileMenuOpenChange(false);
        }
      };

      document.addEventListener('keydown', handleKeyDown);
      window.addEventListener('resize', handleResize);

      return () => {
        window.clearTimeout(timer);
        document.removeEventListener('keydown', handleKeyDown);
        window.removeEventListener('resize', handleResize);
      };
    }

    if (wasOpenRef.current) {
      wasOpenRef.current = false;
      toggleButtonRef.current?.focus();
    }
  }, [mobileMenuOpen, onMobileMenuOpenChange]);

  const handleLinkClick = () => {
    onMobileMenuOpenChange(false);
  };

  return (
    <header className="sticky top-0 z-40 border-b border-[#E6E6E2] bg-[#FFFFFF]/95 backdrop-blur-xs">
      <div className="mx-auto flex max-w-[1120px] items-center justify-between gap-4 px-5 py-3.5 sm:px-8 md:gap-8 md:py-4.5">
        {/* Zone 1: Clinic wordmark or optional configured logo */}
        <a
          href="#top"
          onClick={handleLinkClick}
          className="inline-flex min-h-[40px] items-center font-serif text-[19px] font-medium tracking-[-0.01em] text-[#1E2124] whitespace-nowrap shrink-0"
        >
          {safeLogoUrl ? (
            <img
              src={safeLogoUrl}
              alt={config.logoAlt || config.clinicName}
              referrerPolicy="no-referrer"
              className="h-7 w-auto object-contain"
            />
          ) : (
            config.clinicName
          )}
        </a>

        {/* Zone 2: Desktop single-line text navigation */}
        <nav
          aria-label="Primary"
          className="hidden items-center gap-8 text-[14px] text-[#646A70] md:flex"
        >
          {NAV_LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="whitespace-nowrap shrink-0 transition-colors duration-150 hover:text-[#1E2124]"
            >
              {link.label}
            </a>
          ))}
        </nav>

        {/* Zone 3: Book Visit action + subtle mobile menu trigger */}
        <div className="flex items-center gap-2.5 shrink-0">
          <a
            href="#book-appointment"
            onClick={handleLinkClick}
            className="inline-flex min-h-[40px] items-center justify-center rounded-[4px] border border-[#D4D4CE] bg-[#FFFFFF] px-3.5 py-2 text-[13px] font-medium text-[#1E2124] whitespace-nowrap shrink-0 transition-colors duration-150 hover:border-[#3E4E46] hover:text-[#3E4E46] sm:px-4"
          >
            Book Visit
          </a>

          <button
            ref={toggleButtonRef}
            type="button"
            onClick={() => onMobileMenuOpenChange(!mobileMenuOpen)}
            aria-expanded={mobileMenuOpen}
            aria-controls="mobile-navigation-drawer"
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="inline-flex h-[40px] w-[40px] cursor-pointer items-center justify-center rounded-[4px] border border-[#E6E6E2] text-[#1E2124] transition-colors duration-150 hover:border-[#3E4E46] hover:text-[#3E4E46] md:hidden"
          >
            <span className="sr-only">
              {mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            </span>
            <span aria-hidden="true" className="relative block h-3.5 w-4">
              <span
                className={`absolute left-0 block h-[1.5px] w-4 bg-current transition-transform duration-200 ease-out ${
                  mobileMenuOpen ? 'top-[6px] rotate-45' : 'top-[2px] rotate-0'
                }`}
              />
              <span
                className={`absolute left-0 block h-[1.5px] w-4 bg-current transition-opacity duration-150 ease-out ${
                  mobileMenuOpen ? 'top-[6px] opacity-0' : 'top-[7px] opacity-100'
                }`}
              />
              <span
                className={`absolute left-0 block h-[1.5px] w-4 bg-current transition-transform duration-200 ease-out ${
                  mobileMenuOpen ? 'top-[6px] -rotate-45' : 'top-[12px] rotate-0'
                }`}
              />
            </span>
          </button>
        </div>
      </div>

      {/* Subtle backdrop scrim anchored flush below the header */}
      <div
        aria-hidden="true"
        onClick={() => onMobileMenuOpenChange(false)}
        className={`absolute inset-x-0 top-full z-30 h-[100dvh] bg-[#1E2124]/20 transition-opacity duration-200 ease-out md:hidden ${
          mobileMenuOpen ? 'opacity-100' : 'pointer-events-none opacity-0'
        }`}
      />

      {/* Minimalist animated mobile navigation panel */}
      <div
        ref={drawerRef}
        id="mobile-navigation-drawer"
        role="dialog"
        aria-modal="true"
        aria-label="Mobile navigation"
        aria-hidden={!mobileMenuOpen}
        className={`absolute inset-x-0 top-full z-40 border-b border-[#E6E6E2] bg-[#FFFFFF] shadow-[0_12px_32px_rgba(30,33,36,0.08)] transition-all duration-200 ease-out md:hidden ${
          mobileMenuOpen
            ? 'translate-y-0 opacity-100'
            : 'pointer-events-none -translate-y-2 opacity-0'
        }`}
      >
        <nav aria-label="Mobile sections" className="px-5 pt-2 pb-6 sm:px-8">
          <ul className="divide-y divide-[#E6E6E2]">
            {NAV_LINKS.map((link, index) => (
              <li key={link.href}>
                <a
                  ref={index === 0 ? firstMenuLinkRef : undefined}
                  href={link.href}
                  tabIndex={mobileMenuOpen ? 0 : -1}
                  onClick={handleLinkClick}
                  className="flex min-h-[48px] items-center justify-between text-[16px] text-[#1E2124] transition-colors duration-150 hover:text-[#3E4E46]"
                >
                  <span>{link.label}</span>
                </a>
              </li>
            ))}
            <li>
              <a
                href="#book-appointment"
                tabIndex={mobileMenuOpen ? 0 : -1}
                onClick={handleLinkClick}
                className="flex min-h-[48px] items-center justify-between text-[16px] font-medium text-[#3E4E46] transition-colors duration-150 hover:text-[#1E2124]"
              >
                <span>Request an Appointment</span>
              </a>
            </li>
          </ul>

          <div className="mt-5 flex items-center justify-between gap-4 border-t border-[#E6E6E2] pt-4 text-[13px] text-[#646A70]">
            <span>{config.specialty}</span>
            <a
              href={telUrl}
              tabIndex={mobileMenuOpen ? 0 : -1}
              onClick={handleLinkClick}
              className="font-medium text-[#1E2124] tabular-nums whitespace-nowrap shrink-0 underline decoration-[#1E2124]/25 underline-offset-4"
            >
              {config.phoneDisplay}
            </a>
          </div>
        </nav>
      </div>
    </header>
  );
}
