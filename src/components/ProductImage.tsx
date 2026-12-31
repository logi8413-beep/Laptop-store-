import { useState } from 'react';
import { Laptop } from 'lucide-react';

interface ProductImageProps {
  src: string;
  alt: string;
  className?: string;
}

export function ProductImage({ src, alt, className = '' }: ProductImageProps) {
  const [failed, setFailed] = useState(false);

  if (failed || !src) {
    return (
      <div
        className={`flex h-full w-full flex-col items-center justify-center bg-[#F1F5F9] text-slate-400 ${className}`}
        role="img"
        aria-label={alt}
      >
        <Laptop className="h-10 w-10 stroke-[1.5]" />
        <span className="mt-2 max-w-[85%] truncate text-xs font-medium text-slate-500">
          {alt}
        </span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={`h-full w-full object-cover ${className}`}
    />
  );
}
