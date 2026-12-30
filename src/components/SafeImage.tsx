import { useState, useEffect } from 'react';
import { ImageOff } from 'lucide-react';

interface SafeImageProps {
  src: string;
  alt: string;
  className?: string;
}

function isSafeImagePath(url: string): boolean {
  if (!url) return false;
  return url.startsWith('/') || url.startsWith('https://') || url.startsWith('http://');
}

export function SafeImage({ src, alt, className = '' }: SafeImageProps) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  if (failed || !isSafeImagePath(src)) {
    return (
      <div
        className={`flex flex-col items-center justify-center gap-2 bg-plum-900/90 text-white/75 ${className}`}
        role="img"
        aria-label={alt}
      >
        <ImageOff className="h-5 w-5" aria-hidden="true" />
        <span className="text-xs font-medium">Road image unavailable</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
