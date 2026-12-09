import { useState, type FormEvent } from 'react';

/**
 * ============================================================================
 * CLINIC_CONFIG — Single Source of Truth for Easy Re-Branding
 * Update the values below to re-brand this entire website for any practice.
 * ============================================================================
 */
const CLINIC_CONFIG = {
  clinicName: 'Dental Solutions',
  doctorName: 'Dr. Komal Padman',
  credentials: 'BDS, MDS · 12+ Years Clinical Experience',
  specialty: 'Dental & Cosmetic Care · Baner, Pune',
  headline: 'Calm, conservative dentistry focused on long-term care.',
  subheadline:
    'Modern diagnostics, transparent treatment plans, and unhurried appointments in Baner.',
  whatsappNumber: '919800000000',
  whatsappMessage: 'Hello, I would like to book a consultation.',
  phoneDisplay: '+91 98000 00000',
  googleRating: '4.9 / 5 from 590+ patient reviews',
  address: 'Shop 1, Varadshree Society, Baner-Pashan Link Rd, Pune',
  timings: 'Mon – Sat: 10:00 AM – 2:00 PM, 5:00 PM – 8:30 PM | Sun: Closed',
  googleMapsUrl: 'https://maps.google.com/?q=Dental+Solutions+Baner+Pune',
  googleSheetWebAppUrl: 'https://script.google.com/macros/s/AKfycbyrJ4qyhJYj_4gSgFVus06HDgrz2JgFBZ8bK1A2QzAA3bJabeMrcaoMlpoJ4VEDmXmJcQ/exec',

  // Clean neutral image slots (4px border radius, zero overlays).
  // Replace with any local path or hosted image URL to update clinic photography.
  heroImageUrl: '/assets/aistudio/Sunlit_Modern_Dental_Clinic_ae8dfbfa.png',
  clinicImageUrl: '',

  doctorBio: [
    'Founded with a preference for quiet, methodical care, the practice prioritises preserving natural tooth structure over unnecessary intervention. Every visit begins with a thorough clinical review and plain-English explanation of your options.',
    'Whether you are visiting for routine preventive care, endodontic therapy, or subtle cosmetic restoration, treatment is paced comfortably and scheduled so you never feel rushed.',
  ],

  practiceStandards: [
    {
      title: 'Single-patient sterilization protocol',
      detail:
        'Class-B autoclave sterilization with sealed, individually pouched instruments prepared before every appointment.',
    },
    {
      title: 'Written cost estimates before treatment',
      detail:
        'Clear clinical options, visit timelines, and itemized fees shared upfront with no surprise additions.',
    },
    {
      title: 'By-appointment minimal wait times',
      detail:
        'Dedicated individual consultation slots so appointments begin on schedule in a calm setting.',
    },
  ],

  services: [
    {
      name: 'Comprehensive Consultation & Digital X-Ray',
      description:
        'Full oral examination, digital imaging, and a clear written treatment plan.',
      price: '₹500',
    },
    {
      name: 'Ultrasonic Scaling & Polishing',
      description:
        'Gentle plaque removal and stain polishing for preventive gum health.',
      price: '₹1,500',
    },
    {
      name: 'Tooth-Coloured Composite Fillings',
      description:
        'Conservative, metal-free restorations matched closely to natural enamel.',
      price: '₹1,800 onwards',
    },
    {
      name: 'Microscopic Root Canal Therapy',
      description:
        'Precision endodontic care designed to relieve discomfort and save natural teeth.',
      price: '₹4,500 onwards',
    },
    {
      name: 'Ceramic Crowns & Smile Veneers',
      description:
        'Custom-milled zirconia and porcelain restorations with natural translucency.',
      price: '₹7,500 onwards',
    },
    {
      name: 'Dental Implants & Restorative Care',
      description:
        'Biocompatible titanium implants planned using digital diagnostics.',
      price: '₹28,000 onwards',
    },
  ],

  reviews: [
    {
      name: 'Aniruddha Deshmukh',
      treatment: 'Root Canal & Ceramic Crown',
      quote:
        'Dr. Padman walked me through the X-ray and shared a written estimate before starting. The procedure was completely painless and unhurried.',
    },
    {
      name: 'Meera Kulkarni',
      treatment: 'Preventive Care & Scaling',
      quote:
        'The clinic is spotless, quiet, and appointments actually start on time. No unnecessary procedures were suggested—only what was genuinely needed.',
    },
    {
      name: 'Rohan Joshi',
      treatment: 'Cosmetic Restoration',
      quote:
        'I had delayed dental work for years out of anxiety. Everything here felt calm, measured, and clearly explained at every single step.',
    },
  ],
};

function getWhatsAppUrl(number: string, message: string): string {
  const digitsOnly = number.replace(/\D/g, '');
  return `https://wa.me/${digitsOnly}?text=${encodeURIComponent(message)}`;
}

function getTelUrl(phoneDisplay: string, fallbackNumber: string): string {
  const digits = phoneDisplay.replace(/[^\d+]/g, '');
  if (digits.length >= 10) {
    return `tel:${digits}`;
  }
  return `tel:+${fallbackNumber.replace(/\D/g, '')}`;
}

const TIME_SLOTS = [
  'Morning (10:00 AM – 2:00 PM)',
  'Evening (5:00 PM – 8:30 PM)',
] as const;

const PLACEHOLDER_SHEET_URL = 'PASTE_GOOGLE_APPS_SCRIPT_URL_HERE';

function getTodayLocalIsoDate(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function formatDisplayDate(isoDate: string): string {
  if (!isoDate) return '';
  const parts = isoDate.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return isoDate;
  const date = new Date(parts[0], parts[1] - 1, parts[2]);
  return new Intl.DateTimeFormat('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(date);
}

interface AppointmentFormState {
  patient_name: string;
  phone: string;
  treatment: string;
  preferred_date: string;
  preferred_slot: string;
  notes: string;
}

function buildBookingWhatsAppUrl(details: AppointmentFormState): string {
  const formattedDate = formatDisplayDate(details.preferred_date);
  const messageLines = [
    `Hello ${CLINIC_CONFIG.clinicName}, I would like to confirm my appointment request:`,
    `Name: ${details.patient_name}`,
    `Treatment: ${details.treatment}`,
    `Preferred Date: ${formattedDate || details.preferred_date}`,
    `Preferred Time Slot: ${details.preferred_slot}`,
  ];
  if (details.notes.trim()) {
    messageLines.push(`Note: ${details.notes.trim()}`);
  }
  return getWhatsAppUrl(CLINIC_CONFIG.whatsappNumber, messageLines.join('\n'));
}

function AppointmentSection() {
  const todayIso = getTodayLocalIsoDate();
  const treatmentOptions = [
    'General Consultation',
    ...CLINIC_CONFIG.services.map((service) => service.name),
  ];

  const initialFormState: AppointmentFormState = {
    patient_name: '',
    phone: '',
    treatment: treatmentOptions[0],
    preferred_date: '',
    preferred_slot: TIME_SLOTS[0],
    notes: '',
  };

  const [formData, setFormData] = useState<AppointmentFormState>(initialFormState);
  const [status, setStatus] = useState<'idle' | 'submitting' | 'success' | 'error'>('idle');
  const [notice, setNotice] = useState<string>('');
  const [submittedRecord, setSubmittedRecord] = useState<AppointmentFormState | null>(null);

  const handleFieldChange = (
    field: keyof AppointmentFormState,
    value: string,
  ) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (status === 'error' || notice) {
      setStatus('idle');
      setNotice('');
    }
  };

  const handleReset = () => {
    setFormData(initialFormState);
    setSubmittedRecord(null);
    setStatus('idle');
    setNotice('');
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const trimmedName = formData.patient_name.trim();
    const trimmedPhone = formData.phone.trim();
    const trimmedNotes = formData.notes.trim();
    const phoneDigits = trimmedPhone.replace(/\D/g, '');

    if (!trimmedName || !trimmedPhone || !formData.preferred_date) {
      setNotice('Please complete your name, phone number, and preferred date.');
      return;
    }

    if (phoneDigits.length < 10) {
      setNotice('Please enter a valid 10-digit phone or WhatsApp number.');
      return;
    }

    const webAppUrl = CLINIC_CONFIG.googleSheetWebAppUrl.trim();
    if (!webAppUrl || webAppUrl === PLACEHOLDER_SHEET_URL) {
      setStatus('error');
      setNotice(
        'To activate online bookings, please paste your Google Sheet Web App URL into CLINIC_CONFIG.googleSheetWebAppUrl.',
      );
      return;
    }

    const payload: AppointmentFormState = {
      patient_name: trimmedName,
      phone: trimmedPhone,
      treatment: formData.treatment,
      preferred_date: formData.preferred_date,
      preferred_slot: formData.preferred_slot,
      notes: trimmedNotes,
    };

    setStatus('submitting');
    setNotice('');

    try {
      const response = await fetch(webAppUrl, {
        method: 'POST',
        redirect: 'follow',
        headers: {
          'Content-Type': 'text/plain;charset=utf-8',
        },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        throw new Error('Request failed');
      }

      setSubmittedRecord(payload);
      setStatus('success');
    } catch {
      setStatus('error');
      setNotice(
        'We could not save your request right now. Please try again or send your details directly on WhatsApp.',
      );
    }
  };

  const fallbackWhatsAppUrl = formData.patient_name.trim()
    ? buildBookingWhatsAppUrl(formData)
    : getWhatsAppUrl(CLINIC_CONFIG.whatsappNumber, CLINIC_CONFIG.whatsappMessage);

  const inputBaseClass =
    'mt-2 block w-full min-h-[44px] rounded-[4px] border border-[#E6E6E2] bg-[#FFFFFF] px-3.5 py-2.5 text-[15px] text-[#1E2124] placeholder:text-[#646A70]/60 transition-colors duration-150 focus:border-[#3E4E46] focus:outline-none disabled:bg-[#F8F8F6] disabled:text-[#646A70]';

  return (
    <section
      id="book-appointment"
      className="scroll-mt-16 border-t border-[#E6E6E2] bg-[#FFFFFF]"
    >
      <div className="mx-auto max-w-[1120px] px-5 py-16 sm:px-8 md:py-24">
        <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="text-[13px] text-[#646A70]">Appointments</p>
            <h2 className="mt-2 font-serif text-[28px] leading-[1.2] font-normal tracking-[-0.01em] text-[#1E2124] [text-wrap:balance] sm:text-[34px]">
              Request an Appointment
            </h2>
          </div>
          <p className="max-w-[44ch] text-[14px] leading-[1.6] text-[#646A70]">
            Share your preferred date and time slot. Our clinic desk will
            confirm availability directly with you.
          </p>
        </div>

        {status === 'success' && submittedRecord ? (
          <div className="mt-10 rounded-[4px] border border-[#E6E6E2] bg-[#F8F8F6] p-6 sm:p-9 md:mt-12">
            <p className="text-[13px] text-[#646A70]">Request Recorded</p>
            <h3 className="mt-2 font-serif text-[24px] leading-[1.25] font-normal text-[#1E2124]">
              Thank you, {submittedRecord.patient_name}.
            </h3>
            <p className="mt-2 max-w-[54ch] text-[14px] leading-[1.65] text-[#646A70]">
              Your appointment request has been received. Our clinic desk will
              reach out on {submittedRecord.phone} to confirm your slot.
            </p>

            <dl className="mt-8 grid grid-cols-1 gap-x-10 border-t border-[#E6E6E2] sm:grid-cols-2">
              <div className="border-b border-[#E6E6E2] py-4">
                <dt className="text-[12px] text-[#646A70]">Patient Name</dt>
                <dd className="mt-1 text-[15px] text-[#1E2124]">
                  {submittedRecord.patient_name}
                </dd>
              </div>
              <div className="border-b border-[#E6E6E2] py-4">
                <dt className="text-[12px] text-[#646A70]">Phone / WhatsApp</dt>
                <dd className="mt-1 text-[15px] text-[#1E2124] tabular-nums">
                  {submittedRecord.phone}
                </dd>
              </div>
              <div className="border-b border-[#E6E6E2] py-4">
                <dt className="text-[12px] text-[#646A70]">Treatment</dt>
                <dd className="mt-1 text-[15px] text-[#1E2124]">
                  {submittedRecord.treatment}
                </dd>
              </div>
              <div className="border-b border-[#E6E6E2] py-4">
                <dt className="text-[12px] text-[#646A70]">Preferred Date</dt>
                <dd className="mt-1 text-[15px] text-[#1E2124] tabular-nums">
                  {formatDisplayDate(submittedRecord.preferred_date)}
                </dd>
              </div>
              <div className="border-b border-[#E6E6E2] py-4">
                <dt className="text-[12px] text-[#646A70]">Preferred Time Slot</dt>
                <dd className="mt-1 text-[15px] text-[#1E2124] tabular-nums">
                  {submittedRecord.preferred_slot}
                </dd>
              </div>
              {submittedRecord.notes ? (
                <div className="border-b border-[#E6E6E2] py-4">
                  <dt className="text-[12px] text-[#646A70]">Brief Note</dt>
                  <dd className="mt-1 text-[15px] text-[#1E2124]">
                    {submittedRecord.notes}
                  </dd>
                </div>
              ) : null}
            </dl>

            <div className="mt-8 flex flex-wrap items-center gap-x-7 gap-y-4">
              <a
                href={buildBookingWhatsAppUrl(submittedRecord)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[44px] items-center justify-center rounded-[4px] border border-[#3E4E46] px-5 py-2.5 text-[14px] font-medium text-[#3E4E46] whitespace-nowrap shrink-0 transition-colors duration-150 hover:bg-[#3E4E46] hover:text-[#FFFFFF]"
              >
                Also confirm on WhatsApp
              </a>

              <button
                type="button"
                onClick={handleReset}
                className="inline-flex min-h-[44px] cursor-pointer items-center text-[14px] font-medium text-[#1E2124] whitespace-nowrap shrink-0 underline decoration-[#1E2124]/30 underline-offset-4 transition-colors duration-150 hover:text-[#3E4E46] hover:decoration-[#3E4E46]"
              >
                Book another visit
              </button>
            </div>
          </div>
        ) : (
          <form
            onSubmit={handleSubmit}
            noValidate
            className="mt-10 border-t border-[#E6E6E2] pt-8 md:mt-12 md:pt-10"
          >
            <div className="grid grid-cols-1 gap-x-8 gap-y-6 md:grid-cols-2">
              <div>
                <label
                  htmlFor="patient_name"
                  className="block text-[13px] font-medium text-[#1E2124]"
                >
                  Patient Name
                </label>
                <input
                  id="patient_name"
                  name="patient_name"
                  type="text"
                  required
                  autoComplete="name"
                  disabled={status === 'submitting'}
                  value={formData.patient_name}
                  onChange={(e) => handleFieldChange('patient_name', e.target.value)}
                  placeholder="Full name"
                  className={inputBaseClass}
                />
              </div>

              <div>
                <label
                  htmlFor="phone"
                  className="block text-[13px] font-medium text-[#1E2124]"
                >
                  Phone / WhatsApp Number
                </label>
                <input
                  id="phone"
                  name="phone"
                  type="tel"
                  required
                  autoComplete="tel"
                  disabled={status === 'submitting'}
                  value={formData.phone}
                  onChange={(e) => handleFieldChange('phone', e.target.value)}
                  placeholder="98765 43210"
                  className={`${inputBaseClass} tabular-nums`}
                />
              </div>

              <div>
                <label
                  htmlFor="treatment"
                  className="block text-[13px] font-medium text-[#1E2124]"
                >
                  Treatment
                </label>
                <select
                  id="treatment"
                  name="treatment"
                  disabled={status === 'submitting'}
                  value={formData.treatment}
                  onChange={(e) => handleFieldChange('treatment', e.target.value)}
                  className={inputBaseClass}
                >
                  {treatmentOptions.map((option) => (
                    <option key={option} value={option}>
                      {option}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="preferred_date"
                  className="block text-[13px] font-medium text-[#1E2124]"
                >
                  Preferred Date
                </label>
                <input
                  id="preferred_date"
                  name="preferred_date"
                  type="date"
                  required
                  min={todayIso}
                  disabled={status === 'submitting'}
                  value={formData.preferred_date}
                  onChange={(e) => handleFieldChange('preferred_date', e.target.value)}
                  className={`${inputBaseClass} tabular-nums`}
                />
              </div>

              <div>
                <label
                  htmlFor="preferred_slot"
                  className="block text-[13px] font-medium text-[#1E2124]"
                >
                  Preferred Time Slot
                </label>
                <select
                  id="preferred_slot"
                  name="preferred_slot"
                  disabled={status === 'submitting'}
                  value={formData.preferred_slot}
                  onChange={(e) => handleFieldChange('preferred_slot', e.target.value)}
                  className={`${inputBaseClass} tabular-nums`}
                >
                  {TIME_SLOTS.map((slot) => (
                    <option key={slot} value={slot}>
                      {slot}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="notes"
                  className="block text-[13px] font-medium text-[#1E2124]"
                >
                  Brief Note{' '}
                  <span className="font-normal text-[#646A70]">(optional)</span>
                </label>
                <input
                  id="notes"
                  name="notes"
                  type="text"
                  disabled={status === 'submitting'}
                  value={formData.notes}
                  onChange={(e) => handleFieldChange('notes', e.target.value)}
                  placeholder="Tooth sensitivity / follow-up"
                  className={inputBaseClass}
                />
              </div>
            </div>

            {notice ? (
              <div
                role="status"
                className="mt-6 rounded-[4px] border border-[#E6E6E2] bg-[#F8F8F6] px-4 py-3.5 text-[14px] leading-[1.6] text-[#1E2124]"
              >
                <p>{notice}</p>
                {status === 'error' ? (
                  <a
                    href={fallbackWhatsAppUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-2 inline-flex min-h-[36px] items-center font-medium text-[#3E4E46] underline decoration-[#3E4E46]/40 underline-offset-4 transition-colors duration-150 hover:decoration-[#3E4E46]"
                  >
                    Book directly on WhatsApp
                  </a>
                ) : null}
              </div>
            ) : null}

            <div className="mt-8 flex flex-wrap items-center gap-x-7 gap-y-4">
              <button
                type="submit"
                disabled={status === 'submitting'}
                className="inline-flex min-h-[46px] cursor-pointer items-center justify-center rounded-[4px] bg-[#3E4E46] px-6 py-3 text-[14px] font-medium text-[#FFFFFF] whitespace-nowrap shrink-0 transition-colors duration-150 hover:bg-[#324039] disabled:cursor-not-allowed disabled:opacity-65"
              >
                {status === 'submitting'
                  ? 'Saving request...'
                  : 'Confirm Appointment Request'}
              </button>

              <p className="text-[13px] text-[#646A70]">
                No advance payment required to request a consultation.
              </p>
            </div>
          </form>
        )}
      </div>
    </section>
  );
}

interface MediaSlotProps {
  src: string;
  alt: string;
  aspectClass: string;
  captionTitle: string;
  captionSubtitle: string;
  variant: 'hero' | 'practice';
}

function MediaSlot({
  src,
  alt,
  aspectClass,
  captionTitle,
  captionSubtitle,
  variant,
}: MediaSlotProps) {
  const [hasError, setHasError] = useState(false);
  const showImage = Boolean(src.trim()) && !hasError;

  if (showImage) {
    return (
      <div
        className={`w-full overflow-hidden rounded-[4px] border border-[#E6E6E2] bg-[#F8F8F6] ${aspectClass}`}
      >
        <img
          src={src}
          alt={alt}
          referrerPolicy="no-referrer"
          loading={variant === 'hero' ? 'eager' : 'lazy'}
          onError={() => setHasError(true)}
          className="h-full w-full object-cover object-center"
        />
      </div>
    );
  }

  return (
    <div
      className={`relative flex w-full flex-col justify-between overflow-hidden rounded-[4px] border border-[#E6E6E2] bg-[#F8F8F6] p-7 sm:p-9 ${aspectClass}`}
      role="img"
      aria-label={alt}
    >
      {/* Subtle architectural window-light linework matching clinic interior aesthetic */}
      <svg
        aria-hidden="true"
        viewBox="0 0 400 460"
        fill="none"
        className="pointer-events-none absolute inset-0 h-full w-full"
        preserveAspectRatio="xMidYMid slice"
      >
        <rect x="40" y="36" width="320" height="320" rx="160" stroke="#E4E4DE" strokeWidth="1" />
        <line x1="200" y1="36" x2="200" y2="356" stroke="#EAEAE4" strokeWidth="1" />
        <line x1="40" y1="196" x2="360" y2="196" stroke="#EAEAE4" strokeWidth="1" />
        <line x1="88" y1="396" x2="312" y2="396" stroke="#E6E6E2" strokeWidth="1" />
      </svg>

      <div className="relative flex items-center justify-between text-[12px] text-[#646A70]">
        <span>Clinical Suite</span>
        <span className="tabular-nums">Baner, Pune</span>
      </div>

      <div className="relative mt-auto border-t border-[#E6E6E2] pt-5">
        <p className="font-serif text-[20px] leading-[1.3] text-[#1E2124]">
          {captionTitle}
        </p>
        <p className="mt-1.5 text-[13px] leading-[1.5] text-[#646A70] tabular-nums">
          {captionSubtitle}
        </p>
      </div>
    </div>
  );
}

export default function App() {
  const whatsappUrl = getWhatsAppUrl(
    CLINIC_CONFIG.whatsappNumber,
    CLINIC_CONFIG.whatsappMessage,
  );
  const telUrl = getTelUrl(
    CLINIC_CONFIG.phoneDisplay,
    CLINIC_CONFIG.whatsappNumber,
  );
  const timingLines = CLINIC_CONFIG.timings
    .split('|')
    .map((segment) => segment.trim())
    .filter(Boolean);
  const currentYear = new Date().getFullYear();

  return (
    <div className="min-h-screen bg-[#FFFFFF] text-[#1E2124]">
      {/* 1. Minimal Top Bar */}
      <header className="border-b border-[#E6E6E2] bg-[#FFFFFF] md:sticky md:top-0 md:z-30 md:bg-[#FFFFFF]/95 md:backdrop-blur-xs">
        <div className="mx-auto flex max-w-[1120px] items-center justify-between gap-8 px-5 py-4 sm:px-8 md:py-5">
          <a
            href="#top"
            className="font-serif text-[19px] font-medium tracking-[-0.01em] text-[#1E2124] whitespace-nowrap shrink-0"
          >
            {CLINIC_CONFIG.clinicName}
          </a>

          <nav
            aria-label="Primary"
            className="hidden items-center gap-8 text-[14px] text-[#646A70] md:flex"
          >
            <a
              href="#treatments"
              className="whitespace-nowrap shrink-0 transition-colors duration-150 hover:text-[#1E2124]"
            >
              Treatments
            </a>
            <a
              href="#practice"
              className="whitespace-nowrap shrink-0 transition-colors duration-150 hover:text-[#1E2124]"
            >
              Practice
            </a>
            <a
              href="#location"
              className="whitespace-nowrap shrink-0 transition-colors duration-150 hover:text-[#1E2124]"
            >
              Location
            </a>
          </nav>

          <a
            href="#book-appointment"
            className="rounded-[4px] border border-[#D4D4CE] px-4 py-2 text-[13px] font-medium text-[#1E2124] whitespace-nowrap shrink-0 transition-colors duration-150 hover:border-[#3E4E46] hover:text-[#3E4E46]"
          >
            Book Visit
          </a>
        </div>
      </header>

      <main id="top">
        {/* 2. Hero Section */}
        <section className="bg-[#FFFFFF]">
          <div className="mx-auto max-w-[1120px] px-5 pt-10 pb-14 sm:px-8 md:pt-18 md:pb-22 lg:pt-22 lg:pb-26">
            <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-14">
              <div className="lg:col-span-6">
                <p className="text-[13px] tracking-[0.01em] text-[#646A70]">
                  {CLINIC_CONFIG.specialty}
                </p>

                <h1 className="mt-4 font-serif text-[34px] leading-[1.15] font-normal tracking-[-0.015em] text-[#1E2124] [text-wrap:balance] sm:text-[42px] lg:text-[46px]">
                  {CLINIC_CONFIG.headline}
                </h1>

                <p className="mt-5 max-w-[46ch] text-[16px] leading-[1.68] text-[#646A70] sm:text-[17px]">
                  {CLINIC_CONFIG.subheadline}
                </p>

                <div className="mt-8 flex flex-wrap items-center gap-x-7 gap-y-4">
                  <a
                    href={whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[46px] items-center justify-center rounded-[4px] bg-[#3E4E46] px-6 py-3 text-[14px] font-medium text-[#FFFFFF] whitespace-nowrap shrink-0 transition-colors duration-150 hover:bg-[#324039]"
                  >
                    Book via WhatsApp
                  </a>

                  <a
                    href={telUrl}
                    className="inline-flex min-h-[44px] items-center text-[14px] font-medium text-[#1E2124] whitespace-nowrap shrink-0 underline decoration-[#1E2124]/30 underline-offset-4 transition-colors duration-150 hover:text-[#3E4E46] hover:decoration-[#3E4E46]"
                  >
                    Call Clinic
                  </a>
                </div>

                <p className="mt-9 border-t border-[#E6E6E2] pt-5 text-[13px] text-[#646A70] tabular-nums">
                  {CLINIC_CONFIG.googleRating}
                </p>
              </div>

              <div className="lg:col-span-6">
                <MediaSlot
                  src={CLINIC_CONFIG.heroImageUrl}
                  alt={`${CLINIC_CONFIG.clinicName} sunlit treatment suite in Baner, Pune`}
                  aspectClass="aspect-[4/3] lg:aspect-[16/11]"
                  captionTitle={CLINIC_CONFIG.clinicName}
                  captionSubtitle={CLINIC_CONFIG.specialty}
                  variant="hero"
                />
              </div>
            </div>
          </div>
        </section>

        {/* 3. Treatments & Consultation Fees */}
        <section
          id="treatments"
          className="scroll-mt-16 border-y border-[#E6E6E2] bg-[#F8F8F6]"
        >
          <div className="mx-auto max-w-[1120px] px-5 py-16 sm:px-8 md:py-24">
            <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
              <div>
                <p className="text-[13px] text-[#646A70]">Treatments &amp; Fees</p>
                <h2 className="mt-2 font-serif text-[28px] leading-[1.2] font-normal tracking-[-0.01em] text-[#1E2124] [text-wrap:balance] sm:text-[34px]">
                  Transparent consultation &amp; care fees
                </h2>
              </div>
              <p className="max-w-[42ch] text-[14px] leading-[1.6] text-[#646A70]">
                Indicative starting fees in INR. A written clinical plan and
                estimate is always reviewed prior to treatment.
              </p>
            </div>

            <div className="mt-10 grid grid-cols-1 border-t border-[#E6E6E2] md:mt-12 md:grid-cols-2">
              {CLINIC_CONFIG.services.map((service, index) => (
                <div
                  key={service.name}
                  className={`border-b border-[#E6E6E2] py-6 sm:py-7 ${
                    index % 2 === 0
                      ? 'md:border-r md:border-[#E6E6E2] md:pr-10'
                      : 'md:pl-10'
                  }`}
                >
                  <div className="flex items-baseline justify-between gap-4">
                    <h3 className="text-[16px] leading-[1.4] font-medium text-[#1E2124]">
                      {service.name}
                    </h3>
                    <span className="text-[15px] font-medium text-[#1E2124] tabular-nums whitespace-nowrap shrink-0">
                      {service.price}
                    </span>
                  </div>
                  <p className="mt-2 text-[14px] leading-[1.6] text-[#646A70]">
                    {service.description}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* 4. About the Practice */}
        <section id="practice" className="scroll-mt-16 bg-[#FFFFFF]">
          <div className="mx-auto max-w-[1120px] px-5 py-16 sm:px-8 md:py-24">
            <div className="grid grid-cols-1 items-start gap-10 lg:grid-cols-12 lg:gap-16">
              <div className="lg:col-span-5">
                <MediaSlot
                  src={CLINIC_CONFIG.clinicImageUrl}
                  alt={`${CLINIC_CONFIG.doctorName} at ${CLINIC_CONFIG.clinicName}`}
                  aspectClass="aspect-[4/3] lg:aspect-[4/5]"
                  captionTitle={CLINIC_CONFIG.doctorName}
                  captionSubtitle={CLINIC_CONFIG.credentials}
                  variant="practice"
                />
              </div>

              <div className="lg:col-span-7">
                <p className="text-[13px] text-[#646A70]">About the Practice</p>
                <h2 className="mt-2 font-serif text-[28px] leading-[1.2] font-normal tracking-[-0.01em] text-[#1E2124] [text-wrap:balance] sm:text-[34px]">
                  {CLINIC_CONFIG.doctorName}
                </h2>
                <p className="mt-2 text-[14px] text-[#646A70] tabular-nums">
                  {CLINIC_CONFIG.credentials}
                </p>

                <div className="mt-6 max-w-[58ch] space-y-4 text-[15px] leading-[1.72] text-[#1E2124]/85 sm:text-[16px]">
                  {CLINIC_CONFIG.doctorBio.map((paragraph) => (
                    <p key={paragraph}>{paragraph}</p>
                  ))}
                </div>

                <div className="mt-10 border-t border-[#E6E6E2]">
                  {CLINIC_CONFIG.practiceStandards.map((standard, idx) => (
                    <div
                      key={standard.title}
                      className="grid grid-cols-1 gap-1.5 border-b border-[#E6E6E2] py-5 sm:grid-cols-12 sm:gap-4"
                    >
                      <span className="text-[13px] text-[#646A70] tabular-nums sm:col-span-1">
                        0{idx + 1}
                      </span>
                      <div className="sm:col-span-11">
                        <h3 className="text-[15px] font-medium text-[#1E2124]">
                          {standard.title}
                        </h3>
                        <p className="mt-1 text-[14px] leading-[1.6] text-[#646A70]">
                          {standard.detail}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 5. Patient Reviews */}
        <section className="border-t border-[#E6E6E2] bg-[#F8F8F6]">
          <div className="mx-auto max-w-[1120px] px-5 py-16 sm:px-8 md:py-24">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-baseline sm:justify-between">
              <h2 className="font-serif text-[28px] leading-[1.2] font-normal tracking-[-0.01em] text-[#1E2124] [text-wrap:balance] sm:text-[34px]">
                Patient reviews
              </h2>
              <p className="text-[13px] text-[#646A70] tabular-nums">
                {CLINIC_CONFIG.googleRating}
              </p>
            </div>

            <div className="mt-10 grid grid-cols-1 gap-10 md:mt-12 md:grid-cols-3 md:gap-9">
              {CLINIC_CONFIG.reviews.map((review) => (
                <figure
                  key={review.name}
                  className="flex flex-col justify-between border-t border-[#1E2124]/20 pt-6"
                >
                  <blockquote className="text-[15px] leading-[1.72] text-[#1E2124]">
                    {review.quote}
                  </blockquote>
                  <figcaption className="mt-6">
                    <p className="text-[14px] font-medium text-[#1E2124]">
                      {review.name}
                    </p>
                    <p className="mt-0.5 text-[13px] text-[#646A70]">
                      {review.treatment}
                    </p>
                  </figcaption>
                </figure>
              ))}
            </div>
          </div>
        </section>
        {/* 6. Request an Appointment */}
        <AppointmentSection />
      </main>

      {/* 7. Location & Timings Footer */}
      <footer
        id="location"
        className="scroll-mt-16 border-t border-[#E6E6E2] bg-[#F8F8F6]"
      >
        <div className="mx-auto max-w-[1120px] px-5 pt-16 pb-28 sm:px-8 md:py-20">
          <div className="grid grid-cols-1 gap-10 md:grid-cols-2 md:gap-16">
            <div>
              <h2 className="font-serif text-[24px] leading-[1.25] font-normal text-[#1E2124]">
                {CLINIC_CONFIG.clinicName}
              </h2>
              <p className="mt-1.5 text-[14px] text-[#646A70]">
                {CLINIC_CONFIG.specialty}
              </p>

              <div className="mt-7">
                <p className="text-[13px] text-[#646A70]">Address</p>
                <address className="mt-1.5 max-w-[40ch] text-[15px] leading-[1.65] text-[#1E2124] not-italic">
                  {CLINIC_CONFIG.address}
                </address>
                <a
                  href={CLINIC_CONFIG.googleMapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-4 inline-flex min-h-[40px] items-center text-[14px] font-medium text-[#3E4E46] underline decoration-[#3E4E46]/40 underline-offset-4 transition-colors duration-150 hover:decoration-[#3E4E46]"
                >
                  Directions on Google Maps
                </a>
              </div>
            </div>

            <div className="space-y-7">
              <div>
                <p className="text-[13px] text-[#646A70]">Clinic Timings</p>
                <div className="mt-1.5 space-y-1 text-[15px] leading-[1.65] text-[#1E2124] tabular-nums">
                  {timingLines.map((line) => (
                    <p key={line}>{line}</p>
                  ))}
                </div>
              </div>

              <div>
                <p className="text-[13px] text-[#646A70]">Appointments &amp; Enquiries</p>
                <div className="mt-1.5 flex flex-wrap items-center gap-x-6 gap-y-2">
                  <a
                    href={telUrl}
                    className="inline-flex min-h-[40px] items-center text-[15px] font-medium text-[#1E2124] tabular-nums transition-colors duration-150 hover:text-[#3E4E46]"
                  >
                    {CLINIC_CONFIG.phoneDisplay}
                  </a>
                  <a
                    href={whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[40px] items-center text-[14px] font-medium text-[#3E4E46] underline decoration-[#3E4E46]/40 underline-offset-4 transition-colors duration-150 hover:decoration-[#3E4E46]"
                  >
                    Message on WhatsApp
                  </a>
                </div>
              </div>
            </div>
          </div>

          <div className="mt-14 flex flex-col gap-2 border-t border-[#E6E6E2] pt-6 text-[12px] text-[#646A70] sm:flex-row sm:items-center sm:justify-between">
            <p className="tabular-nums">
              &copy; {currentYear} {CLINIC_CONFIG.clinicName}. All rights reserved.
            </p>
            <p>By appointment · {CLINIC_CONFIG.doctorName}</p>
          </div>
        </div>
      </footer>

      {/* 7. Mobile Sticky Bar */}
      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-[#E6E6E2] bg-[#FFFFFF] px-4 py-3 md:hidden">
        <a
          href={whatsappUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="flex min-h-[46px] w-full items-center justify-center rounded-[4px] bg-[#3E4E46] px-5 py-3 text-center text-[14px] font-medium text-[#FFFFFF] transition-colors duration-150 hover:bg-[#324039]"
        >
          Book Appointment on WhatsApp
        </a>
      </div>
    </div>
  );
}
