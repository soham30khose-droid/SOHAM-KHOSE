/**
 * Pure formatting, validation, URL sanitization, and privacy helper utilities.
 */

export interface AppointmentPayload {
  patient_name: string;
  phone: string;
  treatment: string;
  preferred_date: string;
  preferred_slot: string;
  notes: string;
}

/**
 * Validates URLs to prevent unsafe schemes (e.g., javascript:, data:).
 * Allows only https:, http:, or root-relative paths when explicitly permitted.
 */
export function sanitizeExternalUrl(url: string, allowRelative = false): string {
  const trimmed = url.trim();
  if (!trimmed) return '';

  if (allowRelative && trimmed.startsWith('/') && !trimmed.startsWith('//')) {
    return trimmed;
  }

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return '';
  } catch {
    return '';
  }
}

export function getWhatsAppUrl(number: string, message: string): string {
  const digitsOnly = number.replace(/\D/g, '');
  if (!digitsOnly) return '#book-appointment';
  return `https://wa.me/${digitsOnly}?text=${encodeURIComponent(message)}`;
}

export function getTelUrl(phoneDisplay: string, fallbackNumber: string): string {
  const cleaned = phoneDisplay.replace(/[^\d+]/g, '');
  if (cleaned.replace(/\D/g, '').length >= 10) {
    return `tel:${cleaned}`;
  }
  const fallbackDigits = fallbackNumber.replace(/\D/g, '');
  return fallbackDigits ? `tel:+${fallbackDigits}` : '#location';
}

/**
 * Removes control characters, collapses repeated whitespace, trims, enforces max length,
 * and neutralizes leading spreadsheet formula prefixes (=, +, -, @) on text fields.
 */
export function sanitizeTextInput(
  value: string,
  maxLength: number,
  neutralizeFormulaPrefix = true,
): string {
  const withoutControl = value.replace(/[\u0000-\u001F\u007F]/g, ' ');
  let normalized = withoutControl.replace(/\s+/g, ' ').trim();
  if (neutralizeFormulaPrefix) {
    normalized = normalized.replace(/^[=+\-@]+/, '').trim();
  }
  return normalized.slice(0, maxLength);
}

/**
 * Sanitizes phone characters while preserving digits, spaces, hyphens, parentheses,
 * and an optional leading plus sign for international codes.
 */
export function sanitizePhoneInput(value: string): string {
  const trimmed = value.replace(/[\u0000-\u001F\u007F]/g, '').trim();
  const hasLeadingPlus = trimmed.startsWith('+');
  const cleanBody = trimmed.replace(/[^\d\s\-()]/g, '').replace(/\s+/g, ' ').trim();
  return (hasLeadingPlus ? `+${cleanBody}` : cleanBody).slice(0, 20);
}

/**
 * Validates Indian mobile numbers (10 digits starting with 6-9, with optional +91 / 91 / 0)
 * and, when enabled, valid international E.164 numbers (+country code, 8-15 total digits).
 */
export function validatePhoneNumber(
  rawPhone: string,
  allowInternational: boolean,
): { valid: boolean; error?: string } {
  const trimmed = rawPhone.trim();
  if (!trimmed) {
    return { valid: false, error: 'Please enter your phone or WhatsApp number.' };
  }

  // Reject unexpected characters beyond digits, spaces, dashes, parentheses, leading +
  if (!/^\+?[\d\s\-()]+$/.test(trimmed)) {
    return {
      valid: false,
      error: 'Please use digits only (spaces, hyphens, or a leading + are allowed).',
    };
  }

  const compact = trimmed.replace(/[\s\-()]/g, '');

  // Indian mobile formats: 9876543210, 09876543210, 919876543210, +919876543210
  const indianMobileRegex = /^(?:\+?91|0)?[6-9]\d{9}$/;
  if (indianMobileRegex.test(compact)) {
    return { valid: true };
  }

  // Optional international E.164 format (+ followed by 8 to 15 digits, not +91 invalid mobile)
  if (allowInternational && /^\+[1-9]\d{7,14}$/.test(compact) && !compact.startsWith('+91')) {
    return { valid: true };
  }

  return {
    valid: false,
    error: allowInternational
      ? 'Enter a valid 10-digit Indian mobile number (e.g., 98765 43210) or international number with + country code.'
      : 'Enter a valid 10-digit Indian mobile number (e.g., 98765 43210).',
  };
}

export function validatePatientName(rawName: string): { valid: boolean; error?: string } {
  const cleaned = sanitizeTextInput(rawName, 80, false);
  if (!cleaned) {
    return { valid: false, error: 'Please enter the patient’s full name.' };
  }
  if (cleaned.length < 2) {
    return { valid: false, error: 'Please enter at least 2 characters for the name.' };
  }
  if (!/^[\p{L}\p{M}][\p{L}\p{M}\s.'-]{1,79}$/u.test(cleaned)) {
    return {
      valid: false,
      error: 'Please enter a valid name using letters, spaces, periods, or hyphens.',
    };
  }
  return { valid: true };
}

export function getTodayLocalIsoDate(now: Date = new Date()): string {
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function isPastIsoDate(isoDate: string, now: Date = new Date()): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) return true;
  return isoDate < getTodayLocalIsoDate(now);
}

export function formatDisplayDate(isoDate: string): string {
  if (!isoDate) return '';
  const parts = isoDate.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return isoDate;
  const date = new Date(parts[0], parts[1] - 1, parts[2]);
  if (Number.isNaN(date.getTime())) return isoDate;
  return new Intl.DateTimeFormat('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(date);
}

/**
 * Privacy helper: masks all digits except the last 4 for confirmation display.
 */
export function maskPhoneNumber(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  if (digits.length <= 4) {
    return '••••';
  }
  const lastFour = digits.slice(-4);
  return `•••••• ${lastFour}`;
}

/**
 * Extracts only the first name for calm, privacy-conscious confirmation copy.
 */
export function extractFirstName(fullName: string): string {
  const trimmed = fullName.trim();
  if (!trimmed) return 'there';
  return trimmed.split(/\s+/)[0];
}

/**
 * Builds an enquiry WhatsApp link containing ONLY scheduling details (never health notes).
 */
export function buildSafeBookingWhatsAppUrl(
  clinicName: string,
  whatsappNumber: string,
  details: {
    firstName?: string;
    treatment?: string;
    preferredDate?: string;
    preferredSlot?: string;
  },
): string {
  const lines = [`Hello ${clinicName}, I have submitted an appointment request:`];

  if (details.firstName) {
    lines.push(`Name: ${details.firstName}`);
  }
  if (details.treatment) {
    lines.push(`Treatment: ${details.treatment}`);
  }
  if (details.preferredDate) {
    lines.push(`Preferred Date: ${formatDisplayDate(details.preferredDate)}`);
  }
  if (details.preferredSlot) {
    lines.push(`Preferred Time Slot: ${details.preferredSlot}`);
  }

  return getWhatsAppUrl(whatsappNumber, lines.join('\n'));
}

export interface GeneratedTimeSlot {
  label: string;
  startMinutes: number;
}

/**
 * Formats minutes since midnight (e.g. 620) into canonical 12-hour format ("10:20 AM").
 */
export function formatMinutesTo12Hour(totalMinutes: number): string {
  const hours24 = Math.floor(totalMinutes / 60) % 24;
  const minutes = totalMinutes % 60;
  const period = hours24 >= 12 ? 'PM' : 'AM';
  const hours12 = hours24 % 12 === 0 ? 12 : hours24 % 12;
  return `${hours12}:${String(minutes).padStart(2, '0')} ${period}`;
}

/**
 * Generates exact time slots of `slotDurationMinutes` from startHour:startMin
 * up to endHour:endMin (ensuring each slot fits completely before session end).
 */
export function generateSessionSlots(
  session: {
    startHour: number;
    startMin: number;
    endHour: number;
    endMin: number;
  },
  slotDurationMinutes: number,
): GeneratedTimeSlot[] {
  const safeDuration = Math.max(5, Math.floor(slotDurationMinutes || 20));
  const startTotal = session.startHour * 60 + session.startMin;
  const endTotal = session.endHour * 60 + session.endMin;

  if (endTotal <= startTotal) return [];

  const slots: GeneratedTimeSlot[] = [];
  for (
    let cursor = startTotal;
    cursor + safeDuration <= endTotal;
    cursor += safeDuration
  ) {
    slots.push({
      label: formatMinutesTo12Hour(cursor),
      startMinutes: cursor,
    });
  }
  return slots;
}

/**
 * Normalizes a slot label with .trim().toUpperCase() into canonical format (e.g. "10:20 AM"),
 * also handling Google Sheets time-cell quirks like "10:20:00 AM", "01:40 PM", or "10:20AM".
 */
export function normalizeSlotKey(slot: string): string {
  return slot
    .replace(/\s+/g, ' ')
    .trim()
    .toUpperCase()
    .replace(/^0(\d:)/, '$1')
    .replace(/^(\d{1,2}:\d{2}):\d{2}(\s*[AP]M)$/, '$1$2')
    .replace(/(\d)(AM|PM)$/, '$1 $2');
}

/**
 * Returns true if the given slot start time has already passed on today's local date.
 */
export function isSlotPastForDate(
  selectedDateIso: string,
  slotStartMinutes: number,
  now: Date = new Date(),
): boolean {
  if (selectedDateIso !== getTodayLocalIsoDate(now)) {
    return false;
  }
  const currentMinutes = now.getHours() * 60 + now.getMinutes();
  return slotStartMinutes <= currentMinutes;
}

