import { useEffect, useRef, useState } from 'react';
import { CLINIC_CONFIG } from './config/clinicConfig';
import { AppointmentSection } from './components/AppointmentSection';
import { Header } from './components/Header';
import { MediaSlot } from './components/MediaSlot';
import { MobileStickyCta } from './components/MobileStickyCta';
import { PrivacyPolicyDisclosure } from './components/PrivacyPolicyDisclosure';
import {
  getTelUrl,
  getWhatsAppUrl,
  sanitizeExternalUrl,
} from './utils/clinicHelpers';

export { CLINIC_CONFIG };

export default function App() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [privacyPolicyOpen, setPrivacyPolicyOpen] = useState(false);

  // Mobile sticky CTA visibility state driven by IntersectionObserver
  const [isHeroCtaVisible, setIsHeroCtaVisible] = useState(true);
  const [hasScrolledPastHero, setHasScrolledPastHero] = useState(false);
  const [isAppointmentInView, setIsAppointmentInView] = useState(false);
  const [isAppointmentConfirmed, setIsAppointmentConfirmed] = useState(false);

  const heroCtaRef = useRef<HTMLDivElement>(null);
  const appointmentSectionRef = useRef<HTMLElement>(null);

  const whatsappUrl = getWhatsAppUrl(
    CLINIC_CONFIG.whatsappNumber,
    CLINIC_CONFIG.whatsappMessage,
  );
  const telUrl = getTelUrl(
    CLINIC_CONFIG.phoneDisplay,
    CLINIC_CONFIG.whatsappNumber,
  );
  const safeGoogleMapsUrl = sanitizeExternalUrl(CLINIC_CONFIG.googleMapsUrl, false);
  const safeSocialLinks = CLINIC_CONFIG.socialLinks
    .map((item) => ({
      label: item.label,
      url: sanitizeExternalUrl(item.url, false),
    }))
    .filter((item) => Boolean(item.url));

  const timingLines = CLINIC_CONFIG.timings
    .split('|')
    .map((segment) => segment.trim())
    .filter(Boolean);
  const currentYear = new Date().getFullYear();

  const credentialsDisplay =
    CLINIC_CONFIG.credentials.trim() ||
    [CLINIC_CONFIG.qualifications, CLINIC_CONFIG.experience]
      .filter(Boolean)
      .join(' · ');

  // Observe Hero primary CTA and Appointment section to prevent any mobile CTA overlap.
  useEffect(() => {
    if (typeof window === 'undefined' || !('IntersectionObserver' in window)) {
      return;
    }

    const heroEl = heroCtaRef.current;
    const appointmentEl = appointmentSectionRef.current;

    const heroObserver = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) return;
        setIsHeroCtaVisible(entry.isIntersecting);
        // Mark hero as passed only when the hero CTA has scrolled above the viewport top.
        setHasScrolledPastHero(
          !entry.isIntersecting && entry.boundingClientRect.bottom <= 0,
        );
      },
      {
        threshold: 0,
      },
    );

    // Trigger slightly early (80px bottom margin) so the fixed CTA hides cleanly
    // before the appointment section reaches the bottom bar area.
    const appointmentObserver = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) return;
        setIsAppointmentInView(entry.isIntersecting);
      },
      {
        rootMargin: '0px 0px 80px 0px',
        threshold: 0,
      },
    );

    if (heroEl) heroObserver.observe(heroEl);
    if (appointmentEl) appointmentObserver.observe(appointmentEl);

    return () => {
      heroObserver.disconnect();
      appointmentObserver.disconnect();
    };
  }, []);

  // Synchronize Local SEO metadata, canonical link, and Schema.org Dentist JSON-LD from CLINIC_CONFIG.
  useEffect(() => {
    document.title = CLINIC_CONFIG.seo.pageTitle;

    const upsertMeta = (
      selector: string,
      attrName: 'name' | 'property',
      attrValue: string,
      content: string,
    ) => {
      let tag = document.head.querySelector<HTMLMetaElement>(selector);
      if (!tag) {
        tag = document.createElement('meta');
        tag.setAttribute(attrName, attrValue);
        document.head.appendChild(tag);
      }
      tag.setAttribute('content', content);
    };

    const resolvedCanonical =
      sanitizeExternalUrl(CLINIC_CONFIG.seo.canonicalUrl, false) ||
      `${window.location.origin}${window.location.pathname}`;

    upsertMeta(
      'meta[name="description"]',
      'name',
      'description',
      CLINIC_CONFIG.seo.metaDescription,
    );
    upsertMeta(
      'meta[property="og:title"]',
      'property',
      'og:title',
      CLINIC_CONFIG.seo.pageTitle,
    );
    upsertMeta(
      'meta[property="og:description"]',
      'property',
      'og:description',
      CLINIC_CONFIG.seo.metaDescription,
    );
    upsertMeta('meta[property="og:url"]', 'property', 'og:url', resolvedCanonical);

    let canonicalLink = document.head.querySelector<HTMLLinkElement>(
      'link[rel="canonical"]',
    );
    if (!canonicalLink) {
      canonicalLink = document.createElement('link');
      canonicalLink.setAttribute('rel', 'canonical');
      document.head.appendChild(canonicalLink);
    }
    canonicalLink.setAttribute('href', resolvedCanonical);

    const safeHeroSrc = sanitizeExternalUrl(CLINIC_CONFIG.heroImageUrl, true);
    const resolvedHeroImage = safeHeroSrc.startsWith('/')
      ? `${window.location.origin}${safeHeroSrc}`
      : safeHeroSrc;

    const structuredData: Record<string, unknown> = {
      '@context': 'https://schema.org',
      '@type': 'Dentist',
      name: CLINIC_CONFIG.clinicName,
      description: CLINIC_CONFIG.seo.metaDescription,
      url: resolvedCanonical,
      telephone: CLINIC_CONFIG.phoneDisplay,
      priceRange: CLINIC_CONFIG.seo.priceRange,
      medicalSpecialty: 'Dentistry',
      address: {
        '@type': 'PostalAddress',
        streetAddress: CLINIC_CONFIG.addressDetails.streetAddress,
        addressLocality: CLINIC_CONFIG.addressDetails.locality,
        addressRegion: CLINIC_CONFIG.addressDetails.region,
        postalCode: CLINIC_CONFIG.addressDetails.postalCode,
        addressCountry: CLINIC_CONFIG.addressDetails.countryCode,
      },
      openingHours: CLINIC_CONFIG.seo.openingHoursSchema,
    };

    if (resolvedHeroImage) {
      structuredData.image = resolvedHeroImage;
    }
    if (safeGoogleMapsUrl) {
      structuredData.hasMap = safeGoogleMapsUrl;
    }

    let scriptTag = document.getElementById(
      'clinic-jsonld',
    ) as HTMLScriptElement | null;
    if (!scriptTag) {
      scriptTag = document.createElement('script');
      scriptTag.id = 'clinic-jsonld';
      scriptTag.type = 'application/ld+json';
      document.head.appendChild(scriptTag);
    }
    // Escape '<' so JSON-LD can never break out of a script context.
    scriptTag.textContent = JSON.stringify(structuredData).replace(
      /</g,
      '\\u003c',
    );
  }, [safeGoogleMapsUrl]);

  const showMobileStickyCta =
    hasScrolledPastHero &&
    !isHeroCtaVisible &&
    !isAppointmentInView &&
    !isAppointmentConfirmed &&
    !mobileMenuOpen;

  const hasClinicImage = Boolean(
    sanitizeExternalUrl(CLINIC_CONFIG.clinicImageUrl, true),
  );

  const handleOpenPrivacyPolicy = () => {
    setPrivacyPolicyOpen(true);
  };

  return (
    <div className="min-h-screen bg-[#FFFFFF] text-[#1E2124]">
      {/* Accessible Skip Navigation Link */}
      <a
        href="#top"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-[4px] focus:bg-[#3E4E46] focus:px-4 focus:py-2.5 focus:text-[13px] focus:font-medium focus:text-[#FFFFFF]"
      >
        Skip to main content
      </a>

      {/* 1. Minimal Top Bar & Mobile Navigation */}
      <Header
        config={CLINIC_CONFIG}
        mobileMenuOpen={mobileMenuOpen}
        onMobileMenuOpenChange={setMobileMenuOpen}
      />

      <main id="top">
        {/* 2. Hero Section */}
        <section className="bg-[#FFFFFF]">
          <div className="mx-auto max-w-[1120px] px-5 pt-8 pb-14 sm:px-8 sm:pt-12 sm:pb-18 md:pt-16 md:pb-22 lg:pt-20 lg:pb-24">
            <div className="grid grid-cols-1 items-center gap-8 sm:gap-10 lg:grid-cols-12 lg:gap-14">
              <div className="lg:col-span-6">
                <p className="text-[13px] tracking-[0.01em] text-[#646A70]">
                  {CLINIC_CONFIG.specialty}
                </p>

                <h1 className="mt-3.5 font-serif text-[32px] leading-[1.16] font-normal tracking-[-0.015em] text-[#1E2124] [text-wrap:balance] sm:mt-4 sm:text-[42px] lg:text-[46px]">
                  {CLINIC_CONFIG.headline}
                </h1>

                <p className="mt-4 max-w-[46ch] text-[15px] leading-[1.68] text-[#646A70] sm:mt-5 sm:text-[17px]">
                  {CLINIC_CONFIG.subheadline}
                </p>

                <div
                  ref={heroCtaRef}
                  className="mt-7 flex flex-col gap-3 sm:mt-8 sm:flex-row sm:flex-wrap sm:items-center sm:gap-x-7 sm:gap-y-4"
                >
                  <a
                    href={whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[46px] w-full items-center justify-center rounded-[4px] bg-[#3E4E46] px-6 py-3 text-[14px] font-medium text-[#FFFFFF] whitespace-nowrap shrink-0 transition-colors duration-150 hover:bg-[#324039] sm:w-auto"
                  >
                    Book via WhatsApp
                  </a>

                  <div className="flex items-center gap-6">
                    <a
                      href="#book-appointment"
                      className="inline-flex min-h-[44px] items-center text-[14px] font-medium text-[#1E2124] whitespace-nowrap shrink-0 underline decoration-[#1E2124]/30 underline-offset-4 transition-colors duration-150 hover:text-[#3E4E46] hover:decoration-[#3E4E46]"
                    >
                      Request Online
                    </a>
                    <a
                      href={telUrl}
                      className="inline-flex min-h-[44px] items-center text-[14px] font-medium text-[#646A70] whitespace-nowrap shrink-0 transition-colors duration-150 hover:text-[#1E2124]"
                    >
                      Call Clinic
                    </a>
                  </div>
                </div>

                {CLINIC_CONFIG.googleRating.trim() ? (
                  <p className="mt-8 border-t border-[#E6E6E2] pt-5 text-[13px] text-[#646A70] tabular-nums sm:mt-9">
                    {CLINIC_CONFIG.googleRating}
                  </p>
                ) : null}
              </div>

              <div className="lg:col-span-6">
                <MediaSlot
                  src={CLINIC_CONFIG.heroImageUrl}
                  alt={
                    CLINIC_CONFIG.heroImageAlt ||
                    `${CLINIC_CONFIG.clinicName} dental treatment room`
                  }
                  aspectClass="aspect-[16/10] sm:aspect-[16/10] lg:aspect-[16/11]"
                  width={1672}
                  height={941}
                  captionTitle={CLINIC_CONFIG.clinicName}
                  captionSubtitle={CLINIC_CONFIG.specialty}
                  priority
                />
              </div>
            </div>
          </div>
        </section>

        {/* 3. Treatments & Consultation Fees */}
        <section
          id="treatments"
          className="scroll-mt-20 border-y border-[#E6E6E2] bg-[#F8F8F6]"
        >
          <div className="mx-auto max-w-[1120px] px-5 py-16 sm:px-8 md:py-24">
            <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
              <div>
                <p className="text-[13px] text-[#646A70]">Treatments &amp; Fees</p>
                <h2 className="mt-2 font-serif text-[28px] leading-[1.2] font-normal tracking-[-0.01em] text-[#1E2124] [text-wrap:balance] sm:text-[34px]">
                  Transparent consultation &amp; care fees
                </h2>
              </div>
              <p className="max-w-[46ch] text-[14px] leading-[1.65] text-[#646A70]">
                {CLINIC_CONFIG.pricingDisclaimer}
              </p>
            </div>

            <div className="mt-10 grid grid-cols-1 border-t border-[#E6E6E2] md:mt-12 md:grid-cols-2">
              {CLINIC_CONFIG.services.map((service, index) => (
                <div
                  key={service.name}
                  className={`flex flex-col justify-between border-b border-[#E6E6E2] py-6 sm:py-7 ${
                    index % 2 === 0
                      ? 'md:border-r md:border-[#E6E6E2] md:pr-10'
                      : 'md:pl-10'
                  }`}
                >
                  <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                    <h3 className="text-[16px] leading-[1.45] font-medium text-[#1E2124]">
                      {service.name}
                    </h3>
                    <span className="text-[15px] font-medium text-[#1E2124] tabular-nums whitespace-nowrap shrink-0">
                      {service.price}
                    </span>
                  </div>
                  <p className="mt-2 text-[14px] leading-[1.65] text-[#646A70]">
                    {service.description}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* 4. About the Practice */}
        <section id="practice" className="scroll-mt-20 bg-[#FFFFFF]">
          <div className="mx-auto max-w-[1120px] px-5 py-16 sm:px-8 md:py-24">
            {hasClinicImage ? (
              <div className="grid grid-cols-1 items-start gap-10 lg:grid-cols-12 lg:gap-16">
                <div className="lg:col-span-5">
                  <MediaSlot
                    src={CLINIC_CONFIG.clinicImageUrl}
                    alt={
                      CLINIC_CONFIG.clinicImageAlt ||
                      `${CLINIC_CONFIG.doctorName} at ${CLINIC_CONFIG.clinicName}`
                    }
                    aspectClass="aspect-[4/3] lg:aspect-[4/5]"
                    captionTitle={CLINIC_CONFIG.doctorName}
                    captionSubtitle={credentialsDisplay}
                  />
                </div>

                <div className="lg:col-span-7">
                  <p className="text-[13px] text-[#646A70]">About the Practice</p>
                  <h2 className="mt-2 font-serif text-[28px] leading-[1.2] font-normal tracking-[-0.01em] text-[#1E2124] [text-wrap:balance] sm:text-[34px]">
                    {CLINIC_CONFIG.doctorName}
                  </h2>
                  <p className="mt-2 text-[14px] text-[#646A70] tabular-nums">
                    {credentialsDisplay}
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
                          <p className="mt-1 text-[14px] leading-[1.65] text-[#646A70]">
                            {standard.detail}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 items-start gap-10 lg:grid-cols-12 lg:gap-16">
                <div className="lg:col-span-6">
                  <p className="text-[13px] text-[#646A70]">About the Practice</p>
                  <h2 className="mt-2 font-serif text-[28px] leading-[1.2] font-normal tracking-[-0.01em] text-[#1E2124] [text-wrap:balance] sm:text-[34px]">
                    {CLINIC_CONFIG.doctorName}
                  </h2>
                  <p className="mt-2 text-[14px] text-[#646A70] tabular-nums">
                    {credentialsDisplay}
                  </p>

                  <div className="mt-6 max-w-[56ch] space-y-4 text-[15px] leading-[1.72] text-[#1E2124]/85 sm:text-[16px]">
                    {CLINIC_CONFIG.doctorBio.map((paragraph) => (
                      <p key={paragraph}>{paragraph}</p>
                    ))}
                  </div>
                </div>

                <div className="border-t border-[#E6E6E2] lg:col-span-6 lg:mt-8">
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
                        <p className="mt-1 text-[14px] leading-[1.65] text-[#646A70]">
                          {standard.detail}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </section>

        {/* 5. Patient Reviews */}
        {CLINIC_CONFIG.reviews.length > 0 ? (
          <section className="border-t border-[#E6E6E2] bg-[#F8F8F6]">
            <div className="mx-auto max-w-[1120px] px-5 py-16 sm:px-8 md:py-24">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-baseline sm:justify-between">
                <div>
                  <p className="text-[13px] text-[#646A70]">Patient Feedback</p>
                  <h2 className="mt-2 font-serif text-[28px] leading-[1.2] font-normal tracking-[-0.01em] text-[#1E2124] [text-wrap:balance] sm:text-[34px]">
                    Patient reviews
                  </h2>
                </div>
                {CLINIC_CONFIG.googleRating.trim() ? (
                  <p className="text-[13px] text-[#646A70] tabular-nums">
                    {CLINIC_CONFIG.googleRating}
                  </p>
                ) : null}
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
        ) : null}

        {/* 6. Request an Appointment */}
        <AppointmentSection
          config={CLINIC_CONFIG}
          sectionRef={appointmentSectionRef}
          onConfirmationChange={setIsAppointmentConfirmed}
          onOpenPrivacyPolicy={handleOpenPrivacyPolicy}
        />
      </main>

      {/* 7. Location & Timings Footer */}
      <footer
        id="location"
        className="scroll-mt-20 border-t border-[#E6E6E2] bg-[#F8F8F6] pb-[calc(6.5rem+env(safe-area-inset-bottom))] md:pb-20"
      >
        <div className="mx-auto max-w-[1120px] px-5 pt-16 sm:px-8 md:pt-20">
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
                {safeGoogleMapsUrl ? (
                  <a
                    href={safeGoogleMapsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-4 inline-flex min-h-[44px] items-center text-[14px] font-medium text-[#3E4E46] underline decoration-[#3E4E46]/40 underline-offset-4 transition-colors duration-150 hover:decoration-[#3E4E46]"
                  >
                    Directions on Google Maps
                  </a>
                ) : null}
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
                <p className="text-[13px] text-[#646A70]">
                  Appointments &amp; Enquiries
                </p>
                <div className="mt-1.5 flex flex-wrap items-center gap-x-6 gap-y-2">
                  <a
                    href={telUrl}
                    className="inline-flex min-h-[44px] items-center text-[15px] font-medium text-[#1E2124] tabular-nums transition-colors duration-150 hover:text-[#3E4E46]"
                  >
                    {CLINIC_CONFIG.phoneDisplay}
                  </a>
                  <a
                    href={whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[44px] items-center text-[14px] font-medium text-[#3E4E46] underline decoration-[#3E4E46]/40 underline-offset-4 transition-colors duration-150 hover:decoration-[#3E4E46]"
                  >
                    Message on WhatsApp
                  </a>
                </div>
              </div>

              {safeSocialLinks.length > 0 ? (
                <div>
                  <p className="text-[13px] text-[#646A70]">Elsewhere</p>
                  <div className="mt-1.5 flex flex-wrap items-center gap-x-5 gap-y-2">
                    {safeSocialLinks.map((social) => (
                      <a
                        key={social.label}
                        href={social.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex min-h-[40px] items-center text-[14px] text-[#1E2124] underline decoration-[#1E2124]/25 underline-offset-4 transition-colors duration-150 hover:text-[#3E4E46]"
                      >
                        {social.label}
                      </a>
                    ))}
                  </div>
                </div>
              ) : null}
            </div>
          </div>

          <div className="mt-12 border-t border-[#E6E6E2] pt-6">
            <PrivacyPolicyDisclosure
              policy={CLINIC_CONFIG.privacyPolicy}
              isOpen={privacyPolicyOpen}
              onToggle={() => setPrivacyPolicyOpen((prev) => !prev)}
            />
          </div>

          <div className="mt-6 flex flex-col gap-2 border-t border-[#E6E6E2] pt-6 text-[12px] text-[#646A70] sm:flex-row sm:items-center sm:justify-between">
            <p className="tabular-nums">
              &copy; {currentYear} {CLINIC_CONFIG.clinicName}. All rights reserved.
            </p>
            <p>By appointment · {CLINIC_CONFIG.doctorName}</p>
          </div>
        </div>
      </footer>

      {/* 8. Context-Aware Mobile Sticky Bar */}
      <MobileStickyCta visible={showMobileStickyCta} whatsappUrl={whatsappUrl} />
    </div>
  );
}
