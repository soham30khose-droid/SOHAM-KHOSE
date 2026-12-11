import { useState } from 'react';
import { sanitizeExternalUrl } from '../utils/clinicHelpers';

interface MediaSlotProps {
  src: string;
  alt: string;
  aspectClass: string;
  width?: number;
  height?: number;
  captionTitle: string;
  captionSubtitle: string;
  priority?: boolean;
}

export function MediaSlot({
  src,
  alt,
  aspectClass,
  width,
  height,
  captionTitle,
  captionSubtitle,
  priority = false,
}: MediaSlotProps) {
  const [hasError, setHasError] = useState(false);
  const safeSrc = sanitizeExternalUrl(src, true);
  const showImage = Boolean(safeSrc) && !hasError;

  if (showImage) {
    return (
      <div
        className={`w-full overflow-hidden rounded-[4px] border border-[#E6E6E2] bg-[#F8F8F6] ${aspectClass}`}
      >
        <img
          src={safeSrc}
          alt={alt}
          width={width}
          height={height}
          referrerPolicy="no-referrer"
          loading={priority ? 'eager' : 'lazy'}
          decoding={priority ? 'sync' : 'async'}
          fetchPriority={priority ? 'high' : 'auto'}
          onError={() => setHasError(true)}
          className="h-full w-full object-cover object-center"
        />
      </div>
    );
  }

  return (
    <div
      className={`flex w-full flex-col justify-end overflow-hidden rounded-[4px] border border-[#E6E6E2] bg-[#F8F8F6] p-7 sm:p-9 ${aspectClass}`}
      role="img"
      aria-label={alt}
    >
      <div className="border-t border-[#E6E6E2] pt-5">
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
