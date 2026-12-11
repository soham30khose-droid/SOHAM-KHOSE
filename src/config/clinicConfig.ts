/**
 * ============================================================================
 * CLINIC_CONFIG — Centralized Multi-Clinic Configuration
 *
 * Customize every business-specific detail below to deploy this site for
 * any independent dental or healthcare clinic without modifying UI components.
 *
 * IMPORTANT CONTENT & COMPLIANCE GUIDELINES:
 * - Only publish genuine, authorized patient testimonials and verified ratings.
 * - Keep treatment fees clearly marked as indicative starting estimates.
 * - Each deployed clinic must use its own isolated Google Sheet Web App URL
 *   and domain so appointment records are never shared across practices.
 * ============================================================================
 */

export interface ClinicService {
  name: string;
  description: string;
  price: string;
}

export interface ClinicReview {
  name: string;
  treatment: string;
  quote: string;
}

export interface PracticeStandard {
  title: string;
  detail: string;
}

export interface SocialLink {
  label: string;
  url: string;
}

export interface ClinicAddress {
  streetAddress: string;
  locality: string;
  region: string;
  postalCode: string;
  countryCode: string;
  display: string;
}

export interface BookingSession {
  id: string;
  label: string;
  rangeLabel: string;
  startHour: number;
  startMin: number;
  endHour: number;
  endMin: number;
}

export interface BookingScheduleConfig {
  slotDurationMinutes: number;
  sessions: BookingSession[];
}

export interface BookingConfig {
  /** Clinic-specific Google Apps Script Web App URL (kept isolated per deployment). */
  googleSheetWebAppUrl: string;
  /** Selectable consultation slots matching the clinic's operating schedule. */
  timeSlots: string[];
  /** Allow international E.164 phone numbers (+country code) alongside Indian mobile numbers. */
  allowInternationalPhones: boolean;
  /** Clear disclosure shown alongside the submit button. */
  requestDisclaimer: string;
  /** Short privacy guidance shown above submission. */
  privacyGuidance: string;
}

export interface PrivacyPolicyConfig {
  lastUpdated: string;
  summary: string;
  sections: Array<{
    heading: string;
    body: string;
  }>;
}

export interface ClinicSeoConfig {
  pageTitle: string;
  metaDescription: string;
  /** Optional explicit canonical URL; defaults to current origin + pathname when blank. */
  canonicalUrl: string;
  priceRange: string;
  /** Schema.org openingHours strings (e.g., "Mo-Sa 10:00-14:00"). */
  openingHoursSchema: string[];
}

export interface ClinicConfig {
  clinicName: string;
  /** Optional clinic logo path/URL. When blank, displays the refined serif wordmark. */
  logoUrl: string;
  logoAlt: string;

  // Dentist & practice identity (all fields editable per clinic)
  doctorName: string;
  qualifications: string;
  experience: string;
  /** Combined display line (e.g., "BDS, MDS · 12+ Years Clinical Experience"). */
  credentials: string;
  specialty: string;
  headline: string;
  subheadline: string;
  doctorBio: string[];
  practiceStandards: PracticeStandard[];

  // Contact, hours & location
  whatsappNumber: string;
  whatsappMessage: string;
  phoneDisplay: string;
  address: string;
  addressDetails: ClinicAddress;
  timings: string;
  googleMapsUrl: string;
  socialLinks: SocialLink[];

  // Reviews & aggregate rating (publish only genuine, verified clinic ratings & reviews)
  googleRating: string;
  reviews: ClinicReview[];

  // Imagery (neutral 4px framed slots; replace with local WebP/AVIF/PNG or hosted HTTPS URLs)
  heroImageUrl: string;
  heroImageAlt: string;
  clinicImageUrl: string;
  clinicImageAlt: string;

  // Treatments & indicative pricing
  pricingDisclaimer: string;
  services: ClinicService[];

  // Real-time slot schedule configuration (customizable per clinic in 30 seconds)
  bookingSchedule: BookingScheduleConfig;

  // Booking & Google Sheets integration
  booking: BookingConfig;
  /** Direct top-level alias preserved for backward compatibility. */
  googleSheetWebAppUrl: string;

  // Privacy & Local SEO
  privacyPolicy: PrivacyPolicyConfig;
  seo: ClinicSeoConfig;
}

const GOOGLE_SHEET_WEB_APP_URL =
  'https://script.google.com/macros/s/AKfycbyrJ4qyhJYj_4gSgFVus06HDgrz2JgFBZ8bK1A2QzAA3bJabeMrcaoMlpoJ4VEDmXmJcQ/exec';

export const CLINIC_CONFIG: ClinicConfig = {
  clinicName: 'Dental Solutions',
  logoUrl: '',
  logoAlt: 'Dental Solutions clinic logo',

  doctorName: 'Dr. Komal Padman',
  qualifications: 'BDS, MDS',
  experience: '12+ Years Clinical Experience',
  credentials: 'BDS, MDS · 12+ Years Clinical Experience',
  specialty: 'Dental & Cosmetic Care · Baner, Pune',
  headline: 'Calm, conservative dentistry focused on long-term care.',
  subheadline:
    'Modern diagnostics, transparent treatment plans, and unhurried appointments in Baner.',

  whatsappNumber: '919800000000',
  whatsappMessage: 'Hello, I would like to enquire about booking a dental consultation.',
  phoneDisplay: '+91 98000 00000',

  address: 'Shop 1, Varadshree Society, Baner-Pashan Link Rd, Pune',
  addressDetails: {
    streetAddress: 'Shop 1, Varadshree Society, Baner-Pashan Link Rd, Baner',
    locality: 'Pune',
    region: 'Maharashtra',
    postalCode: '411045',
    countryCode: 'IN',
    display: 'Shop 1, Varadshree Society, Baner-Pashan Link Rd, Pune',
  },
  timings: 'Mon – Sat: 10:00 AM – 2:00 PM, 5:00 PM – 8:30 PM | Sun: Closed',
  googleMapsUrl: 'https://maps.google.com/?q=Dental+Solutions+Baner+Pune',

  // Add clinic social profiles here (e.g., { label: 'Instagram', url: 'https://instagram.com/...' }).
  // Empty by default so no placeholder or unverified external links are shown.
  socialLinks: [],

  // Replace with verified Google Business Profile rating & authorized patient testimonials.
  googleRating: '4.9 / 5 from 590+ patient reviews',

  // Clean neutral image slots (4px border radius, zero overlays).
  // Prefer compressed WebP or AVIF assets when replacing photography.
  heroImageUrl: '/assets/aistudio/Sunlit_Modern_Dental_Clinic_ae8dfbfa.png',
  heroImageAlt: 'Sunlit dental treatment suite at Dental Solutions in Baner, Pune',
  clinicImageUrl: '',
  clinicImageAlt: 'Dr. Komal Padman at Dental Solutions, Baner, Pune',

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

  pricingDisclaimer:
    'Displayed fees are indicative starting estimates in INR. Final treatment plans and exact fees depend on clinical examination and diagnostics.',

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

  bookingSchedule: {
    slotDurationMinutes: 20,
    sessions: [
      {
        id: 'morning',
        label: 'Morning',
        rangeLabel: '10:00 AM – 2:00 PM',
        startHour: 10,
        startMin: 0,
        endHour: 14,
        endMin: 0,
      },
      {
        id: 'evening',
        label: 'Evening',
        rangeLabel: '5:00 PM – 8:30 PM',
        startHour: 17,
        startMin: 0,
        endHour: 20,
        endMin: 30,
      },
    ],
  },

  booking: {
    googleSheetWebAppUrl: GOOGLE_SHEET_WEB_APP_URL,
    timeSlots: [
      'Morning (10:00 AM – 2:00 PM)',
      'Evening (5:00 PM – 8:30 PM)',
    ],
    allowInternationalPhones: true,
    requestDisclaimer:
      'Submitting this form sends an appointment request, not an automatic confirmation. Our clinic desk will confirm slot availability separately.',
    privacyGuidance:
      'Please avoid sharing detailed medical history or reports here. Your contact details are used solely to schedule and confirm your visit.',
  },
  googleSheetWebAppUrl: GOOGLE_SHEET_WEB_APP_URL,

  privacyPolicy: {
    lastUpdated: 'December 2026',
    summary:
      'Dental Solutions collects only the minimum contact and scheduling information needed to respond to your appointment request.',
    sections: [
      {
        heading: 'Information We Collect',
        body: 'When you submit an appointment request, we collect your name, phone or WhatsApp number, preferred treatment, preferred date and time slot, and any brief scheduling note you choose to share.',
      },
      {
        heading: 'How Your Information Is Used',
        body: 'Your details are used strictly by our clinic desk to check appointment availability, confirm or reschedule your visit, and answer scheduling enquiries. We do not sell, rent, or share appointment details with advertising or analytics networks.',
      },
      {
        heading: 'Clinical Privacy & Sensitive Notes',
        body: 'This website form is for appointment scheduling only. Please share detailed medical history, prescriptions, or radiographs in person during your consultation rather than through general web forms or messaging links.',
      },
      {
        heading: 'Storage, Retention & Deletion',
        body: 'Submitted appointment requests are recorded securely for clinic scheduling and retained only as long as required for appointment coordination and applicable healthcare administration. You may contact the clinic by phone to update or request deletion of your booking enquiry.',
      },
    ],
  },

  seo: {
    pageTitle: 'Dental Solutions — Conservative Dental Care in Baner, Pune',
    metaDescription:
      'Calm, conservative dentistry in Baner, Pune with Dr. Komal Padman (BDS, MDS). Transparent fees, digital diagnostics, and unhurried appointments.',
    canonicalUrl: '',
    priceRange: '₹₹',
    openingHoursSchema: ['Mo-Sa 10:00-14:00', 'Mo-Sa 17:00-20:30'],
  },
};
