import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
  type RefObject,
} from 'react';
import type { ClinicConfig } from '../config/clinicConfig';
import {
  buildSafeBookingWhatsAppUrl,
  extractFirstName,
  formatDisplayDate,
  generateSessionSlots,
  getTodayLocalIsoDate,
  getWhatsAppUrl,
  isPastIsoDate,
  isSlotPastForDate,
  maskPhoneNumber,
  normalizeSlotKey,
  sanitizeExternalUrl,
  sanitizePhoneInput,
  sanitizeTextInput,
  validatePatientName,
  validatePhoneNumber,
  type AppointmentPayload,
} from '../utils/clinicHelpers';

interface AppointmentSectionProps {
  config: ClinicConfig;
  sectionRef: RefObject<HTMLElement | null>;
  onConfirmationChange: (confirmed: boolean) => void;
  onOpenPrivacyPolicy: () => void;
}

interface FormErrors {
  patient_name?: string;
  phone?: string;
  treatment?: string;
  preferred_date?: string;
  preferred_slot?: string;
  notes?: string;
}

interface ConfirmationSummary {
  firstName: string;
  maskedPhone: string;
  treatment: string;
  preferredDate: string;
  preferredSlot: string;
}

interface AvailabilityResponse {
  status?: string;
  bookedSlots?: unknown;
  message?: string;
}

interface SubmissionResponse {
  status?: string;
  message?: string;
}

const PLACEHOLDER_SHEET_URL = 'PASTE_GOOGLE_APPS_SCRIPT_URL_HERE';
const SUBMISSION_COOLDOWN_MS = 15_000;
const MAX_NOTES_LENGTH = 240;

export function AppointmentSection({
  config,
  sectionRef,
  onConfirmationChange,
  onOpenPrivacyPolicy,
}: AppointmentSectionProps) {
  const [nowTick, setNowTick] = useState<Date>(() => new Date());
  const todayIso = getTodayLocalIsoDate(nowTick);

  const treatmentOptions = useMemo(
    () => [
      'General Consultation',
      ...config.services.map((service) => service.name),
    ],
    [config.services],
  );

  const sessions = config.bookingSchedule.sessions;
  const slotDurationMinutes = config.bookingSchedule.slotDurationMinutes;

  // Resolve configured Google Apps Script Web App URL safely.
  const safeWebAppUrl = useMemo(() => {
    const raw = (
      config.booking.googleSheetWebAppUrl || config.googleSheetWebAppUrl
    ).trim();
    if (!raw || raw === PLACEHOLDER_SHEET_URL) return '';
    return sanitizeExternalUrl(raw, false);
  }, [config.booking.googleSheetWebAppUrl, config.googleSheetWebAppUrl]);

  const createInitialFormState = useCallback(
    (dateIso?: string): AppointmentPayload => ({
      patient_name: '',
      phone: '',
      treatment: treatmentOptions[0] ?? 'General Consultation',
      preferred_date: dateIso || getTodayLocalIsoDate(),
      preferred_slot: '',
      notes: '',
    }),
    [treatmentOptions],
  );

  const [formData, setFormData] = useState<AppointmentPayload>(() =>
    createInitialFormState(),
  );
  const [activeSessionId, setActiveSessionId] = useState<string>(
    sessions[0]?.id ?? 'morning',
  );
  const [userPickedSession, setUserPickedSession] = useState(false);

  // Live availability state synced via Google Sheets Web App GET endpoint
  const [bookedSlotKeys, setBookedSlotKeys] = useState<Set<string>>(
    () => new Set(),
  );
  const [availabilityStatus, setAvailabilityStatus] = useState<
    'idle' | 'loading' | 'ready' | 'error'
  >('idle');
  const [availabilityError, setAvailabilityError] = useState('');

  const [honeypot, setHoneypot] = useState('');
  const [errors, setErrors] = useState<FormErrors>({});
  const [touched, setTouched] = useState<
    Partial<Record<keyof AppointmentPayload, boolean>>
  >({});
  const [status, setStatus] = useState<
    'idle' | 'submitting' | 'success' | 'error' | 'conflict'
  >('idle');
  const [submitNotice, setSubmitNotice] = useState('');
  const [confirmation, setConfirmation] = useState<ConfirmationSummary | null>(
    null,
  );

  const inFlightRef = useRef(false);
  const lastSubmittedAtRef = useRef<number>(0);
  const availabilityRequestIdRef = useRef(0);
  const confirmationHeadingRef = useRef<HTMLHeadingElement>(null);

  // Keep current local time fresh each minute so today's passed slots disable automatically.
  useEffect(() => {
    const timer = window.setInterval(() => {
      setNowTick(new Date());
    }, 60_000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    onConfirmationChange(status === 'success' && confirmation !== null);
  }, [status, confirmation, onConfirmationChange]);

  useEffect(() => {
    if (status === 'success' && confirmation) {
      confirmationHeadingRef.current?.focus();
    }
  }, [status, confirmation]);

  // Fetch booked slots for a given local YYYY-MM-DD date using a cache-busted CORS-free GET request.
  const fetchAvailability = useCallback(
    async (dateIso: string) => {
      if (!dateIso || !/^\d{4}-\d{2}-\d{2}$/.test(dateIso) || isPastIsoDate(dateIso)) {
        setBookedSlotKeys(new Set());
        setAvailabilityStatus('ready');
        setAvailabilityError('');
        return;
      }

      if (!safeWebAppUrl) {
        setBookedSlotKeys(new Set());
        setAvailabilityStatus('error');
        setAvailabilityError(
          'Live availability will activate once your Google Sheet Web App URL is configured.',
        );
        return;
      }

      const requestId = ++availabilityRequestIdRef.current;
      setAvailabilityStatus('loading');
      setAvailabilityError('');

      try {
        // Simple GET with NO custom headers to avoid CORS preflight OPTIONS requests,
        // plus &_t cache-buster so mobile browsers and Apps Script redirects return fresh slots.
        const separator = safeWebAppUrl.includes('?') ? '&' : '?';
        const requestUrl = `${safeWebAppUrl}${separator}date=${encodeURIComponent(dateIso)}&_t=${Date.now()}`;
        const response = await fetch(requestUrl, {
          method: 'GET',
          redirect: 'follow',
        });

        if (!response.ok) {
          throw new Error(`Availability check failed (${response.status})`);
        }

        const data = (await response.json()) as AvailabilityResponse;
        console.log('Live booked slots:', data);

        // Ignore stale responses if the user switched dates while a request was in flight.
        if (requestId !== availabilityRequestIdRef.current) return;

        if (data && data.status === 'success' && Array.isArray(data.bookedSlots)) {
          const nextBooked = new Set<string>();
          for (const rawSlot of data.bookedSlots) {
            if (typeof rawSlot === 'string' && rawSlot.trim()) {
              nextBooked.add(normalizeSlotKey(rawSlot));
            }
          }
          setBookedSlotKeys(nextBooked);
          setAvailabilityStatus('ready');
        } else {
          throw new Error(
            typeof data?.message === 'string' && data.message.trim()
              ? data.message.trim()
              : 'Unexpected availability response format',
          );
        }
      } catch {
        if (requestId !== availabilityRequestIdRef.current) return;
        setBookedSlotKeys(new Set());
        setFormData((prev) =>
          prev.preferred_slot ? { ...prev, preferred_slot: '' } : prev,
        );
        setAvailabilityStatus('error');
        setAvailabilityError(
          'Unable to load live slot availability right now. Please retry or message the clinic on WhatsApp to confirm an open time.',
        );
      }
    },
    [safeWebAppUrl],
  );

  // Trigger real-time availability check on mount (default today) and whenever preferred_date changes.
  useEffect(() => {
    void fetchAvailability(formData.preferred_date);
  }, [formData.preferred_date, fetchAvailability]);

  // Compute slots and live availability per session.
  const sessionsWithSlots = useMemo(() => {
    return sessions.map((session) => {
      const generated = generateSessionSlots(session, slotDurationMinutes);
      const slots = generated.map((slot) => {
        const isBooked = bookedSlotKeys.has(normalizeSlotKey(slot.label));
        const isPassed = isSlotPastForDate(
          formData.preferred_date,
          slot.startMinutes,
          nowTick,
        );
        return {
          ...slot,
          isBooked,
          isPassed,
          isAvailable: !isBooked && !isPassed,
        };
      });

      const availableCount = slots.filter((s) => s.isAvailable).length;

      return {
        ...session,
        slots,
        totalCount: slots.length,
        availableCount,
      };
    });
  }, [
    sessions,
    slotDurationMinutes,
    bookedSlotKeys,
    formData.preferred_date,
    nowTick,
  ]);

  // If the user hasn't manually switched sessions and the active session is full while another has openings,
  // gently focus the first open session (helpful when booking in the afternoon for the Evening session).
  useEffect(() => {
    if (userPickedSession || availabilityStatus === 'loading') return;
    const current = sessionsWithSlots.find((s) => s.id === activeSessionId);
    if (current && current.availableCount === 0) {
      const firstOpen = sessionsWithSlots.find((s) => s.availableCount > 0);
      if (firstOpen) {
        setActiveSessionId(firstOpen.id);
      }
    }
  }, [
    sessionsWithSlots,
    activeSessionId,
    userPickedSession,
    availabilityStatus,
  ]);

  // Clear selected slot automatically if it becomes booked or passes on the selected date.
  const validAvailableSlotLabels = useMemo(() => {
    const available = new Set<string>();
    for (const session of sessionsWithSlots) {
      for (const slot of session.slots) {
        if (slot.isAvailable) {
          available.add(slot.label);
        }
      }
    }
    return available;
  }, [sessionsWithSlots]);

  useEffect(() => {
    if (
      formData.preferred_slot &&
      !validAvailableSlotLabels.has(formData.preferred_slot)
    ) {
      setFormData((prev) => ({ ...prev, preferred_slot: '' }));
    }
  }, [formData.preferred_slot, validAvailableSlotLabels]);

  const activeSession =
    sessionsWithSlots.find((s) => s.id === activeSessionId) ??
    sessionsWithSlots[0];
  const alternateSession = sessionsWithSlots.find(
    (s) => s.id !== activeSession?.id,
  );

  const hasValidSelectedSlot =
    Boolean(formData.preferred_slot) &&
    validAvailableSlotLabels.has(formData.preferred_slot);

  const validateSingleField = (
    field: keyof AppointmentPayload,
    value: string,
  ): string | undefined => {
    switch (field) {
      case 'patient_name': {
        const result = validatePatientName(value);
        return result.valid ? undefined : result.error;
      }
      case 'phone': {
        const result = validatePhoneNumber(
          value,
          config.booking.allowInternationalPhones,
        );
        return result.valid ? undefined : result.error;
      }
      case 'treatment': {
        if (!treatmentOptions.includes(value)) {
          return 'Please choose a treatment from the list.';
        }
        return undefined;
      }
      case 'preferred_date': {
        if (!value.trim()) {
          return 'Please select your preferred appointment date.';
        }
        if (isPastIsoDate(value)) {
          return 'Please choose today or an upcoming date.';
        }
        return undefined;
      }
      case 'preferred_slot': {
        if (!value.trim()) {
          return 'Please select an available 20-minute time slot.';
        }
        if (!validAvailableSlotLabels.has(value)) {
          return 'This time slot is no longer available. Please pick another slot.';
        }
        return undefined;
      }
      case 'notes': {
        if (value.trim().length > MAX_NOTES_LENGTH) {
          return `Please keep your note under ${MAX_NOTES_LENGTH} characters.`;
        }
        return undefined;
      }
      default:
        return undefined;
    }
  };

  const validateAllFields = (data: AppointmentPayload): FormErrors => {
    const nextErrors: FormErrors = {};
    (Object.keys(data) as Array<keyof AppointmentPayload>).forEach((field) => {
      const fieldError = validateSingleField(field, data[field]);
      if (fieldError) {
        nextErrors[field] = fieldError;
      }
    });
    return nextErrors;
  };

  const handleFieldChange = (field: keyof AppointmentPayload, value: string) => {
    const nextValue = field === 'notes' ? value.slice(0, MAX_NOTES_LENGTH) : value;

    setFormData((prev) => {
      const updated = { ...prev, [field]: nextValue };
      // Changing the date clears the previously chosen slot so the user confirms an open slot for the new day.
      if (field === 'preferred_date' && value !== prev.preferred_date) {
        updated.preferred_slot = '';
      }
      return updated;
    });

    if (field === 'preferred_date') {
      setUserPickedSession(false);
    }

    if (touched[field] || errors[field]) {
      const nextFieldError = validateSingleField(field, nextValue);
      setErrors((prev) => ({ ...prev, [field]: nextFieldError }));
    }

    if (status === 'error' || status === 'conflict' || submitNotice) {
      setStatus('idle');
      setSubmitNotice('');
    }
  };

  const handleSlotSelect = (slotLabel: string) => {
    setFormData((prev) => ({ ...prev, preferred_slot: slotLabel }));
    setTouched((prev) => ({ ...prev, preferred_slot: true }));
    setErrors((prev) => ({ ...prev, preferred_slot: undefined }));
    if (status === 'error' || status === 'conflict' || submitNotice) {
      setStatus('idle');
      setSubmitNotice('');
    }
  };

  const handleFieldBlur = (field: keyof AppointmentPayload) => {
    setTouched((prev) => ({ ...prev, [field]: true }));
    const fieldError = validateSingleField(field, formData[field]);
    setErrors((prev) => ({ ...prev, [field]: fieldError }));
  };

  const handleReset = () => {
    const keptDate = formData.preferred_date || getTodayLocalIsoDate();
    const fresh = createInitialFormState(keptDate);
    setFormData(fresh);
    setUserPickedSession(false);
    setHoneypot('');
    setErrors({});
    setTouched({});
    setConfirmation(null);
    setStatus('idle');
    setSubmitNotice('');
    void fetchAvailability(fresh.preferred_date);
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (inFlightRef.current || status === 'submitting') {
      return;
    }

    if (honeypot.trim().length > 0) {
      return;
    }

    const elapsedSinceLastSuccess = Date.now() - lastSubmittedAtRef.current;
    if (
      lastSubmittedAtRef.current > 0 &&
      elapsedSinceLastSuccess < SUBMISSION_COOLDOWN_MS
    ) {
      setStatus('error');
      setSubmitNotice(
        'A request was just sent from this browser. Please wait a moment before sending another request, or message the clinic directly on WhatsApp.',
      );
      return;
    }

    const validationErrors = validateAllFields(formData);
    setTouched({
      patient_name: true,
      phone: true,
      treatment: true,
      preferred_date: true,
      preferred_slot: true,
      notes: true,
    });
    setErrors(validationErrors);

    const firstErrorField = (
      Object.keys(validationErrors) as Array<keyof FormErrors>
    ).find((key) => Boolean(validationErrors[key]));

    if (firstErrorField) {
      const el = document.getElementById(firstErrorField);
      el?.focus();
      return;
    }

    if (!safeWebAppUrl) {
      setStatus('error');
      setSubmitNotice(
        'Online booking is not configured yet. Please paste a valid HTTPS Google Sheet Web App URL into CLINIC_CONFIG, or book directly via WhatsApp below.',
      );
      return;
    }

    const canonicalSlot = normalizeSlotKey(formData.preferred_slot);
    const payload: AppointmentPayload = {
      patient_name: sanitizeTextInput(formData.patient_name, 80, true),
      phone: sanitizePhoneInput(formData.phone),
      treatment: formData.treatment,
      preferred_date: formData.preferred_date,
      preferred_slot: canonicalSlot,
      notes: sanitizeTextInput(formData.notes, MAX_NOTES_LENGTH, true),
    };

    inFlightRef.current = true;
    setStatus('submitting');
    setSubmitNotice('');

    try {
      // Preserve existing CORS-safe Google Apps Script POST contract unchanged.
      const response = await fetch(safeWebAppUrl, {
        method: 'POST',
        redirect: 'follow',
        headers: {
          'Content-Type': 'text/plain;charset=utf-8',
        },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        throw new Error(`Submission failed with status ${response.status}`);
      }

      let result: SubmissionResponse | null = null;
      try {
        result = (await response.json()) as SubmissionResponse;
      } catch {
        result = null;
      }

      if (result && result.status === 'conflict') {
        const conflictMsg =
          typeof result.message === 'string' && result.message.trim()
            ? result.message.trim()
            : 'This time slot was just booked by another patient. Please select another available slot.';

        setStatus('conflict');
        setSubmitNotice(conflictMsg);
        setFormData((prev) => ({ ...prev, preferred_slot: '' }));
        // Immediately lock conflicted slot locally and refresh live availability from Sheets.
        setBookedSlotKeys((prev) => {
          const next = new Set(prev);
          next.add(canonicalSlot);
          return next;
        });
        void fetchAvailability(payload.preferred_date);
        return;
      }

      if (!result || result.status !== 'success') {
        const errorMsg =
          typeof result?.message === 'string' && result.message.trim()
            ? result.message.trim()
            : 'We could not save your appointment request right now. Please try again or enquire via WhatsApp.';
        setStatus('error');
        setSubmitNotice(errorMsg);
        return;
      }

      lastSubmittedAtRef.current = Date.now();
      // Immediately lock the booked slot in local state, preserve preferred_date so
      // the live GET re-fetch targets the exact booked date without racing.
      setBookedSlotKeys((prev) => {
        const next = new Set(prev);
        next.add(canonicalSlot);
        return next;
      });
      setConfirmation({
        firstName: extractFirstName(payload.patient_name),
        maskedPhone: maskPhoneNumber(payload.phone),
        treatment: payload.treatment,
        preferredDate: payload.preferred_date,
        preferredSlot: canonicalSlot,
      });
      setFormData(createInitialFormState(payload.preferred_date));
      setErrors({});
      setTouched({});
      setStatus('success');
      void fetchAvailability(payload.preferred_date);
    } catch {
      setStatus('error');
      setSubmitNotice(
        'We could not submit your appointment request right now. Your details have been kept below—please try again or enquire via WhatsApp.',
      );
    } finally {
      inFlightRef.current = false;
    }
  };

  // Fallback WhatsApp link never includes optional health-related notes.
  const fallbackWhatsAppUrl = formData.patient_name.trim()
    ? buildSafeBookingWhatsAppUrl(config.clinicName, config.whatsappNumber, {
        firstName: extractFirstName(formData.patient_name),
        treatment: formData.treatment,
        preferredDate: formData.preferred_date || undefined,
        preferredSlot: formData.preferred_slot || undefined,
      })
    : getWhatsAppUrl(config.whatsappNumber, config.whatsappMessage);

  const urgentWhatsAppUrl = getWhatsAppUrl(
    config.whatsappNumber,
    `Hello ${config.clinicName}, the slots for ${formatDisplayDate(formData.preferred_date)} appear full. I would like to enquire about an urgent appointment.`,
  );

  const getInputClasses = (hasError?: boolean) =>
    `mt-2 block w-full min-h-[46px] rounded-[4px] border bg-[#FFFFFF] px-3.5 py-2.5 text-[15px] text-[#1E2124] placeholder:text-[#646A70]/65 transition-colors duration-150 focus:outline-none disabled:bg-[#F8F8F6] disabled:text-[#646A70] ${
      hasError
        ? 'border-[#8C433B] focus:border-[#8C433B]'
        : 'border-[#DCDCD6] focus:border-[#3E4E46]'
    }`;

  const isSubmitDisabled =
    status === 'submitting' ||
    availabilityStatus === 'loading' ||
    availabilityStatus === 'error' ||
    !hasValidSelectedSlot;

  return (
    <section
      ref={sectionRef}
      id="book-appointment"
      className="scroll-mt-20 border-t border-[#E6E6E2] bg-[#FFFFFF]"
    >
      <div className="mx-auto max-w-[1120px] px-5 py-16 sm:px-8 md:py-24">
        <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="text-[13px] text-[#646A70]">Appointments</p>
            <h2 className="mt-2 font-serif text-[28px] leading-[1.2] font-normal tracking-[-0.01em] text-[#1E2124] [text-wrap:balance] sm:text-[34px]">
              Request an Appointment
            </h2>
          </div>
          <p className="max-w-[46ch] text-[14px] leading-[1.65] text-[#646A70]">
            {config.booking.requestDisclaimer}
          </p>
        </div>

        {status === 'success' && confirmation ? (
          <div
            role="status"
            aria-live="polite"
            className="mt-10 rounded-[4px] border border-[#E6E6E2] bg-[#F8F8F6] p-6 sm:p-9 md:mt-12"
          >
            <p className="text-[13px] text-[#646A70]">Request Received</p>
            <h3
              ref={confirmationHeadingRef}
              tabIndex={-1}
              className="mt-2 font-serif text-[24px] leading-[1.25] font-normal text-[#1E2124] focus:outline-none sm:text-[26px]"
            >
              Thank you, {confirmation.firstName}. Your request has been
              received.
            </h3>
            <p className="mt-2.5 max-w-[58ch] text-[14px] leading-[1.68] text-[#646A70]">
              This is an appointment request, not an automatic confirmation. Our
              clinic desk will review availability and contact you on{' '}
              <span className="font-medium text-[#1E2124] tabular-nums">
                {confirmation.maskedPhone}
              </span>{' '}
              to confirm your visit.
            </p>

            <dl className="mt-8 grid grid-cols-1 gap-x-10 border-t border-[#E6E6E2] sm:grid-cols-2">
              <div className="border-b border-[#E6E6E2] py-4">
                <dt className="text-[12px] text-[#646A70]">
                  Patient First Name
                </dt>
                <dd className="mt-1 text-[15px] text-[#1E2124]">
                  {confirmation.firstName}
                </dd>
              </div>
              <div className="border-b border-[#E6E6E2] py-4">
                <dt className="text-[12px] text-[#646A70]">Contact Number</dt>
                <dd className="mt-1 text-[15px] text-[#1E2124] tabular-nums">
                  {confirmation.maskedPhone}
                </dd>
              </div>
              <div className="border-b border-[#E6E6E2] py-4">
                <dt className="text-[12px] text-[#646A70]">
                  Requested Treatment
                </dt>
                <dd className="mt-1 text-[15px] text-[#1E2124]">
                  {confirmation.treatment}
                </dd>
              </div>
              <div className="border-b border-[#E6E6E2] py-4">
                <dt className="text-[12px] text-[#646A70]">Preferred Date</dt>
                <dd className="mt-1 text-[15px] text-[#1E2124] tabular-nums">
                  {formatDisplayDate(confirmation.preferredDate)}
                </dd>
              </div>
              <div className="border-b border-[#E6E6E2] py-4 sm:col-span-2">
                <dt className="text-[12px] text-[#646A70]">
                  Selected Time Slot ({slotDurationMinutes} min)
                </dt>
                <dd className="mt-1 text-[15px] font-medium text-[#1E2124] tabular-nums">
                  {confirmation.preferredSlot}
                </dd>
              </div>
            </dl>

            <div className="mt-8 flex flex-wrap items-center gap-x-7 gap-y-4">
              <a
                href={buildSafeBookingWhatsAppUrl(
                  config.clinicName,
                  config.whatsappNumber,
                  {
                    firstName: confirmation.firstName,
                    treatment: confirmation.treatment,
                    preferredDate: confirmation.preferredDate,
                    preferredSlot: confirmation.preferredSlot,
                  },
                )}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[46px] items-center justify-center rounded-[4px] border border-[#3E4E46] px-5 py-2.5 text-[14px] font-medium text-[#3E4E46] whitespace-nowrap shrink-0 transition-colors duration-150 hover:bg-[#3E4E46] hover:text-[#FFFFFF]"
              >
                Message Clinic on WhatsApp
              </a>

              <button
                type="button"
                onClick={handleReset}
                className="inline-flex min-h-[44px] cursor-pointer items-center text-[14px] font-medium text-[#1E2124] whitespace-nowrap shrink-0 underline decoration-[#1E2124]/30 underline-offset-4 transition-colors duration-150 hover:text-[#3E4E46] hover:decoration-[#3E4E46]"
              >
                Book Another Visit
              </button>
            </div>
          </div>
        ) : (
          <form
            onSubmit={handleSubmit}
            noValidate
            className="mt-10 border-t border-[#E6E6E2] pt-8 md:mt-12 md:pt-10"
          >
            <p className="mb-6 text-[13px] text-[#646A70]">
              Fields marked with{' '}
              <span aria-hidden="true" className="text-[#1E2124]">
                *
              </span>{' '}
              are required.
            </p>

            {/* Off-screen honeypot field for automated spam reduction */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -left-[9999px] h-0 w-0 overflow-hidden"
            >
              <label htmlFor="clinic_website_check">
                Leave this field empty
              </label>
              <input
                id="clinic_website_check"
                name="website"
                type="text"
                tabIndex={-1}
                autoComplete="off"
                value={honeypot}
                onChange={(e) => setHoneypot(e.target.value)}
              />
            </div>

            <div className="grid grid-cols-1 gap-x-8 gap-y-6 md:grid-cols-2">
              <div>
                <label
                  htmlFor="patient_name"
                  className="block text-[13px] font-medium text-[#1E2124]"
                >
                  Patient Name{' '}
                  <span aria-hidden="true" className="text-[#646A70]">
                    *
                  </span>
                </label>
                <input
                  id="patient_name"
                  name="patient_name"
                  type="text"
                  required
                  aria-required="true"
                  aria-invalid={Boolean(errors.patient_name)}
                  aria-describedby={
                    errors.patient_name ? 'patient_name_error' : undefined
                  }
                  autoComplete="name"
                  maxLength={80}
                  disabled={status === 'submitting'}
                  value={formData.patient_name}
                  onChange={(e) =>
                    handleFieldChange('patient_name', e.target.value)
                  }
                  onBlur={() => handleFieldBlur('patient_name')}
                  placeholder="Full name"
                  className={getInputClasses(Boolean(errors.patient_name))}
                />
                {errors.patient_name ? (
                  <p
                    id="patient_name_error"
                    role="alert"
                    className="mt-1.5 text-[13px] leading-[1.45] text-[#7A352E]"
                  >
                    {errors.patient_name}
                  </p>
                ) : null}
              </div>

              <div>
                <label
                  htmlFor="phone"
                  className="block text-[13px] font-medium text-[#1E2124]"
                >
                  Phone / WhatsApp Number{' '}
                  <span aria-hidden="true" className="text-[#646A70]">
                    *
                  </span>
                </label>
                <input
                  id="phone"
                  name="phone"
                  type="tel"
                  inputMode="tel"
                  required
                  aria-required="true"
                  aria-invalid={Boolean(errors.phone)}
                  aria-describedby={errors.phone ? 'phone_error' : 'phone_hint'}
                  autoComplete="tel"
                  maxLength={20}
                  disabled={status === 'submitting'}
                  value={formData.phone}
                  onChange={(e) => handleFieldChange('phone', e.target.value)}
                  onBlur={() => handleFieldBlur('phone')}
                  placeholder="98765 43210"
                  className={`${getInputClasses(Boolean(errors.phone))} tabular-nums`}
                />
                {errors.phone ? (
                  <p
                    id="phone_error"
                    role="alert"
                    className="mt-1.5 text-[13px] leading-[1.45] text-[#7A352E]"
                  >
                    {errors.phone}
                  </p>
                ) : (
                  <p
                    id="phone_hint"
                    className="mt-1.5 text-[12px] text-[#646A70]"
                  >
                    {config.booking.allowInternationalPhones
                      ? '10-digit Indian mobile number, or include + country code.'
                      : '10-digit Indian mobile number.'}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="treatment"
                  className="block text-[13px] font-medium text-[#1E2124]"
                >
                  Treatment{' '}
                  <span aria-hidden="true" className="text-[#646A70]">
                    *
                  </span>
                </label>
                <select
                  id="treatment"
                  name="treatment"
                  required
                  aria-required="true"
                  aria-invalid={Boolean(errors.treatment)}
                  aria-describedby={
                    errors.treatment ? 'treatment_error' : undefined
                  }
                  disabled={status === 'submitting'}
                  value={formData.treatment}
                  onChange={(e) =>
                    handleFieldChange('treatment', e.target.value)
                  }
                  onBlur={() => handleFieldBlur('treatment')}
                  className={getInputClasses(Boolean(errors.treatment))}
                >
                  {treatmentOptions.map((option) => (
                    <option key={option} value={option}>
                      {option}
                    </option>
                  ))}
                </select>
                {errors.treatment ? (
                  <p
                    id="treatment_error"
                    role="alert"
                    className="mt-1.5 text-[13px] leading-[1.45] text-[#7A352E]"
                  >
                    {errors.treatment}
                  </p>
                ) : null}
              </div>

              <div>
                <label
                  htmlFor="preferred_date"
                  className="block text-[13px] font-medium text-[#1E2124]"
                >
                  Preferred Date{' '}
                  <span aria-hidden="true" className="text-[#646A70]">
                    *
                  </span>
                </label>
                <input
                  id="preferred_date"
                  name="preferred_date"
                  type="date"
                  required
                  aria-required="true"
                  aria-invalid={Boolean(errors.preferred_date)}
                  aria-describedby={
                    errors.preferred_date ? 'preferred_date_error' : undefined
                  }
                  min={todayIso}
                  disabled={status === 'submitting'}
                  value={formData.preferred_date}
                  onChange={(e) =>
                    handleFieldChange('preferred_date', e.target.value)
                  }
                  onBlur={() => handleFieldBlur('preferred_date')}
                  className={`${getInputClasses(Boolean(errors.preferred_date))} tabular-nums`}
                />
                {errors.preferred_date ? (
                  <p
                    id="preferred_date_error"
                    role="alert"
                    className="mt-1.5 text-[13px] leading-[1.45] text-[#7A352E]"
                  >
                    {errors.preferred_date}
                  </p>
                ) : null}
              </div>

              {/* 2-Step Interactive 20-Minute Time Slot Picker */}
              <div
                id="preferred_slot"
                tabIndex={-1}
                className="border-t border-[#E6E6E2] pt-6 md:col-span-2"
              >
                <div className="flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between">
                  <p className="text-[13px] font-medium text-[#1E2124]">
                    Preferred Time Slot ({slotDurationMinutes}-minute
                    appointments){' '}
                    <span aria-hidden="true" className="text-[#646A70]">
                      *
                    </span>
                  </p>
                  <p
                    aria-live="polite"
                    className="text-[12px] text-[#646A70] tabular-nums"
                  >
                    {availabilityStatus === 'loading'
                      ? 'Checking live availability...'
                      : formData.preferred_slot
                        ? `Selected: ${formData.preferred_slot} · ${formatDisplayDate(formData.preferred_date)}`
                        : `Showing slots for ${formatDisplayDate(formData.preferred_date)}`}
                  </p>
                </div>

                {/* Step A: Session Toggle */}
                <div
                  role="tablist"
                  aria-label="Clinic sessions"
                  className="mt-3.5 grid grid-cols-1 gap-3 sm:grid-cols-2"
                >
                  {sessionsWithSlots.map((session) => {
                    const isSelected = activeSession?.id === session.id;
                    const availabilityText =
                      availabilityStatus === 'loading'
                        ? 'Checking...'
                        : availabilityStatus === 'error'
                          ? 'Unavailable'
                          : session.availableCount === 0
                            ? 'Full'
                            : `${session.availableCount} of ${session.totalCount} slots left`;

                    return (
                      <button
                        key={session.id}
                        type="button"
                        role="tab"
                        aria-selected={isSelected}
                        disabled={status === 'submitting'}
                        onClick={() => {
                          setActiveSessionId(session.id);
                          setUserPickedSession(true);
                        }}
                        className={`flex min-h-[54px] w-full cursor-pointer items-center justify-between gap-3 rounded-[4px] border px-4 py-3 text-left transition-colors duration-150 disabled:cursor-not-allowed disabled:opacity-65 ${
                          isSelected
                            ? 'border-[#3E4E46] bg-[#F8F8F6] text-[#1E2124]'
                            : 'border-[#E6E6E2] bg-[#FFFFFF] text-[#646A70] hover:border-[#C8C8C0] hover:text-[#1E2124]'
                        }`}
                      >
                        <span className="min-w-0">
                          <span className="block text-[14px] font-medium text-[#1E2124]">
                            {session.label}{' '}
                            <span className="font-normal text-[#646A70] tabular-nums">
                              ({session.rangeLabel})
                            </span>
                          </span>
                        </span>
                        <span
                          className={`text-[12px] tabular-nums whitespace-nowrap shrink-0 ${
                            (session.availableCount === 0 ||
                              availabilityStatus === 'error') &&
                            availabilityStatus !== 'loading'
                              ? 'text-[#646A70]/75'
                              : isSelected
                                ? 'font-medium text-[#3E4E46]'
                                : 'text-[#646A70]'
                          }`}
                        >
                          {availabilityText}
                        </span>
                      </button>
                    );
                  })}
                </div>

                {/* Step B: 20-Minute Slot Grid, Error Warning, or Full-Session Notice */}
                <div className="mt-4">
                  {availabilityStatus === 'loading' ? (
                    <div
                      aria-busy="true"
                      className="rounded-[4px] border border-[#E6E6E2] bg-[#F8F8F6] px-4 py-6 text-center text-[14px] text-[#646A70]"
                    >
                      Checking live availability...
                    </div>
                  ) : availabilityStatus === 'error' ? (
                    <div
                      role="alert"
                      className="rounded-[4px] border border-[#DCDCD6] bg-[#F8F8F6] px-4 py-5 text-[14px] leading-[1.65] text-[#1E2124]"
                    >
                      <p>
                        {availabilityError ||
                          'Unable to load live slot availability right now. Please retry or message the clinic on WhatsApp.'}
                      </p>
                      <div className="mt-3.5 flex flex-wrap items-center gap-x-6 gap-y-2">
                        <button
                          type="button"
                          onClick={() => void fetchAvailability(formData.preferred_date)}
                          className="inline-flex min-h-[40px] cursor-pointer items-center text-[13px] font-medium text-[#3E4E46] underline decoration-[#3E4E46]/40 underline-offset-4 transition-colors duration-150 hover:decoration-[#3E4E46]"
                        >
                          Retry live availability
                        </button>
                        <a
                          href={fallbackWhatsAppUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex min-h-[40px] items-center text-[13px] font-medium text-[#1E2124] underline decoration-[#1E2124]/30 underline-offset-4 transition-colors duration-150 hover:text-[#3E4E46]"
                        >
                          Book directly on WhatsApp
                        </a>
                      </div>
                    </div>
                  ) : activeSession && activeSession.availableCount === 0 ? (
                    <div className="rounded-[4px] border border-[#E6E6E2] bg-[#F8F8F6] px-4 py-5 text-[14px] leading-[1.65] text-[#1E2124]">
                      <p>
                        All slots for this session are currently full. Please
                        switch to the{' '}
                        {alternateSession ? alternateSession.label : 'other'}{' '}
                        session, choose another date, or message us on WhatsApp
                        for urgent care.
                      </p>
                      <div className="mt-3.5 flex flex-wrap items-center gap-x-6 gap-y-2">
                        {alternateSession &&
                        alternateSession.availableCount > 0 ? (
                          <button
                            type="button"
                            onClick={() => {
                              setActiveSessionId(alternateSession.id);
                              setUserPickedSession(true);
                            }}
                            className="inline-flex min-h-[40px] cursor-pointer items-center text-[13px] font-medium text-[#3E4E46] underline decoration-[#3E4E46]/40 underline-offset-4 transition-colors duration-150 hover:decoration-[#3E4E46]"
                          >
                            Switch to {alternateSession.label} (
                            {alternateSession.availableCount} left)
                          </button>
                        ) : null}
                        <a
                          href={urgentWhatsAppUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex min-h-[40px] items-center text-[13px] font-medium text-[#1E2124] underline decoration-[#1E2124]/30 underline-offset-4 transition-colors duration-150 hover:text-[#3E4E46]"
                        >
                          Message on WhatsApp for urgent care
                        </a>
                      </div>
                    </div>
                  ) : activeSession ? (
                    <div
                      role="radiogroup"
                      aria-label={`${activeSession.label} 20-minute time slots`}
                      className="grid grid-cols-3 gap-2.5 sm:grid-cols-4"
                    >
                      {activeSession.slots.map((slot) => {
                        const isChosen = formData.preferred_slot === slot.label;
                        const isUnavailable = !slot.isAvailable;

                        return (
                          <button
                            key={slot.label}
                            type="button"
                            role="radio"
                            aria-checked={isChosen}
                            disabled={isUnavailable || status === 'submitting'}
                            onClick={() => handleSlotSelect(slot.label)}
                            className={`flex min-h-[46px] flex-col items-center justify-center rounded-[4px] border px-2 py-2 text-center transition-colors duration-150 ${
                              isUnavailable
                                ? 'cursor-not-allowed border-[#EAEAE5] bg-[#F8F8F6] text-[#646A70]/60'
                                : isChosen
                                  ? 'cursor-pointer border-[#3E4E46] bg-[#3E4E46] text-[#FFFFFF]'
                                  : 'cursor-pointer border-[#DCDCD6] bg-[#FFFFFF] text-[#1E2124] hover:border-[#3E4E46] hover:bg-[#F8F8F6]'
                            }`}
                          >
                            <span
                              className={`text-[13px] leading-[1.2] tabular-nums whitespace-nowrap sm:text-[14px] ${
                                isUnavailable
                                  ? 'line-through'
                                  : isChosen
                                    ? 'font-medium'
                                    : 'font-normal'
                              }`}
                            >
                              {slot.label}
                            </span>
                            {slot.isBooked ? (
                              <span className="mt-0.5 text-[11px] leading-none text-[#646A70]/80">
                                Booked
                              </span>
                            ) : slot.isPassed ? (
                              <span className="mt-0.5 text-[11px] leading-none text-[#646A70]/70">
                                Passed
                              </span>
                            ) : null}
                          </button>
                        );
                      })}
                    </div>
                  ) : null}
                </div>

                {errors.preferred_slot ? (
                  <p
                    id="preferred_slot_error"
                    role="alert"
                    className="mt-2 text-[13px] leading-[1.45] text-[#7A352E]"
                  >
                    {errors.preferred_slot}
                  </p>
                ) : null}
              </div>

              <div className="md:col-span-2">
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
                  maxLength={MAX_NOTES_LENGTH}
                  aria-invalid={Boolean(errors.notes)}
                  aria-describedby={errors.notes ? 'notes_error' : 'notes_hint'}
                  disabled={status === 'submitting'}
                  value={formData.notes}
                  onChange={(e) => handleFieldChange('notes', e.target.value)}
                  onBlur={() => handleFieldBlur('notes')}
                  placeholder="Scheduling preference or brief enquiry"
                  className={getInputClasses(Boolean(errors.notes))}
                />
                {errors.notes ? (
                  <p
                    id="notes_error"
                    role="alert"
                    className="mt-1.5 text-[13px] leading-[1.45] text-[#7A352E]"
                  >
                    {errors.notes}
                  </p>
                ) : (
                  <p
                    id="notes_hint"
                    className="mt-1.5 text-[12px] text-[#646A70]"
                  >
                    Please avoid entering detailed medical records here.
                  </p>
                )}
              </div>
            </div>

            {submitNotice ? (
              <div
                role="alert"
                className="mt-6 rounded-[4px] border border-[#DCDCD6] bg-[#F8F8F6] px-4 py-3.5 text-[14px] leading-[1.6] text-[#1E2124]"
              >
                <p>{submitNotice}</p>
                {status === 'error' ? (
                  <a
                    href={fallbackWhatsAppUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-2 inline-flex min-h-[40px] items-center font-medium text-[#3E4E46] underline decoration-[#3E4E46]/40 underline-offset-4 transition-colors duration-150 hover:decoration-[#3E4E46]"
                  >
                    Enquire directly on WhatsApp
                  </a>
                ) : null}
              </div>
            ) : null}

            <div className="mt-8 flex flex-col gap-4 border-t border-[#E6E6E2] pt-6 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-4">
                <button
                  type="submit"
                  disabled={isSubmitDisabled}
                  className="inline-flex min-h-[46px] w-full cursor-pointer items-center justify-center rounded-[4px] bg-[#3E4E46] px-6 py-3 text-[14px] font-medium text-[#FFFFFF] whitespace-nowrap shrink-0 transition-colors duration-150 hover:bg-[#324039] disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
                >
                  {status === 'submitting'
                    ? 'Submitting request...'
                    : 'Submit Appointment Request'}
                </button>
                {!hasValidSelectedSlot && status !== 'submitting' ? (
                  <span className="text-[12px] text-[#646A70]">
                    Choose an available time slot to continue.
                  </span>
                ) : null}
              </div>

              <p className="max-w-[46ch] text-[12px] leading-[1.6] text-[#646A70]">
                {config.booking.privacyGuidance}{' '}
                <a
                  href="#privacy-policy"
                  onClick={onOpenPrivacyPolicy}
                  className="font-medium text-[#1E2124] underline decoration-[#1E2124]/30 underline-offset-3 transition-colors duration-150 hover:text-[#3E4E46]"
                >
                  Read Privacy Policy
                </a>
                .
              </p>
            </div>
          </form>
        )}
      </div>
    </section>
  );
}
