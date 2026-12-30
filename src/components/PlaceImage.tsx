import { useState } from 'react';
import { MapPin } from 'lucide-react';
import { CATEGORY_META } from '../data/places';
import type { PlaceCategory } from '../types';

interface PlaceImageProps {
  src: string;
  alt: string;
  category: PlaceCategory;
  className?: string;
}

export function PlaceImage({ src, alt, category, className = '' }: PlaceImageProps) {
  const [failed, setFailed] = useState(false);

  if (failed || !src) {
    const meta = CATEGORY_META[category];
    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-[#F2F0EB] to-[#E5E3DC] text-stone-600 p-2 ${className}`}
        role="img"
        aria-label={alt}
      >
        <MapPin className="w-5 h-5 text-terracotta mb-1" />
        <span className="font-mono text-[10px] font-semibold tracking-tight text-center truncate max-w-full">
          {meta.label}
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
      className={`object-cover ${className}`}
    />
  );
}
