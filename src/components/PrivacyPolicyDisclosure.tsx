import type { PrivacyPolicyConfig } from '../config/clinicConfig';

interface PrivacyPolicyDisclosureProps {
  policy: PrivacyPolicyConfig;
  isOpen: boolean;
  onToggle: () => void;
}

/**
 * Minimalist, editable Privacy Policy disclosure rendered quietly in the footer.
 * Avoids heavy modal popups while remaining keyboard- and screen-reader accessible.
 */
export function PrivacyPolicyDisclosure({
  policy,
  isOpen,
  onToggle,
}: PrivacyPolicyDisclosureProps) {
  return (
    <div id="privacy-policy" className="scroll-mt-24">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <button
          type="button"
          onClick={onToggle}
          aria-expanded={isOpen}
          aria-controls="privacy-policy-panel"
          className="inline-flex min-h-[40px] cursor-pointer items-center text-[13px] font-medium text-[#1E2124] underline decoration-[#1E2124]/25 underline-offset-4 transition-colors duration-150 hover:text-[#3E4E46] hover:decoration-[#3E4E46]"
        >
          {isOpen ? 'Hide Privacy Policy' : 'Privacy Policy & Data Use'}
        </button>
      </div>

      {isOpen ? (
        <div
          id="privacy-policy-panel"
          className="mt-5 rounded-[4px] border border-[#E6E6E2] bg-[#FFFFFF] p-5 sm:p-7"
        >
          <p className="max-w-[68ch] text-[14px] leading-[1.68] text-[#1E2124]">
            {policy.summary}
          </p>
          <div className="mt-6 grid grid-cols-1 gap-6 border-t border-[#E6E6E2] pt-6 md:grid-cols-2">
            {policy.sections.map((section) => (
              <div key={section.heading}>
                <h3 className="text-[14px] font-medium text-[#1E2124]">
                  {section.heading}
                </h3>
                <p className="mt-1.5 text-[13px] leading-[1.65] text-[#646A70]">
                  {section.body}
                </p>
              </div>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}
