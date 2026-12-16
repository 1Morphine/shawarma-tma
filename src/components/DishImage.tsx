import { useState } from 'react';

interface DishImageProps {
  src: string | null;
  alt: string;
  className?: string;
}

function isValidHttpsUrl(value: string | null): value is string {
  if (!value) return false;
  try {
    return new URL(value).protocol === 'https:';
  } catch {
    return false;
  }
}

export default function DishImage({ src, alt, className = '' }: DishImageProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const safeSrc = isValidHttpsUrl(src) ? src : null;

  if (!safeSrc || failedSrc === safeSrc) {
    return (
      <div className={`dish-img-placeholder ${className}`.trim()} aria-label={alt}>
        <span aria-hidden="true">🥙</span>
      </div>
    );
  }

  return (
    <img
      src={safeSrc}
      alt={alt}
      loading="lazy"
      decoding="async"
      className={`dish-img ${className}`.trim()}
      onError={() => setFailedSrc(safeSrc)}
    />
  );
}
