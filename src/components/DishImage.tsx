import { useState } from 'react';

interface DishImageProps {
  src: string | null;
  alt: string;
  className?: string;
}

export default function DishImage({ src, alt, className = '' }: DishImageProps) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div className={`dish-img-placeholder ${className}`.trim()} aria-label={alt}>
        <span aria-hidden="true">🥙</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      loading="lazy"
      className={`dish-img ${className}`.trim()}
      onError={() => setFailed(true)}
    />
  );
}
