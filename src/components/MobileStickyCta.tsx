interface MobileStickyCtaProps {
  visible: boolean;
  whatsappUrl: string;
}

/**
 * Context-aware fixed mobile WhatsApp CTA.
 * Hidden while hero CTA is visible, when the appointment form or confirmation screen
 * is in view, or while the mobile navigation menu is open. Respects iOS safe-area insets.
 */
export function MobileStickyCta({ visible, whatsappUrl }: MobileStickyCtaProps) {
  return (
    <div
      aria-hidden={!visible}
      className={`fixed inset-x-0 bottom-0 z-30 border-t border-[#E6E6E2] bg-[#FFFFFF]/98 px-4 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] shadow-[0_-4px_16px_rgba(30,33,36,0.05)] backdrop-blur-xs transition-all duration-200 ease-out md:hidden ${
        visible
          ? 'translate-y-0 opacity-100'
          : 'pointer-events-none translate-y-full opacity-0'
      }`}
    >
      <a
        href={whatsappUrl}
        target="_blank"
        rel="noopener noreferrer"
        tabIndex={visible ? 0 : -1}
        className="flex min-h-[46px] w-full items-center justify-center rounded-[4px] bg-[#3E4E46] px-5 py-3 text-center text-[14px] font-medium text-[#FFFFFF] whitespace-nowrap transition-colors duration-150 hover:bg-[#324039]"
      >
        Book Appointment on WhatsApp
      </a>
    </div>
  );
}
