'use client';
/* eslint-disable @next/next/no-img-element */
import { useState } from 'react';

export function Gallery({ images, alt }: { images: string[]; alt: string }) {
  const [i, setI] = useState(0);
  if (!images.length) return <div className="grid h-64 place-items-center rounded-xl bg-slate-100 text-sm text-slate-400">No photos yet</div>;
  return (
    <div>
      <img src={images[i] || images[0]} alt={`${alt}, photo ${i + 1}`} className="h-72 w-full rounded-xl bg-slate-100 object-cover sm:h-[28rem]" />
      {images.length > 1 && (
        <div className="mt-2 flex gap-2 overflow-x-auto">
          {images.map((src, n) => (
            <button key={src} type="button" onClick={() => setI(n)} aria-label={`Show photo ${n + 1}`} className={`shrink-0 overflow-hidden rounded-lg border-2 ${n === i ? 'border-[#007cf0]' : 'border-transparent'}`}>
              <img src={src} alt="" loading="lazy" className="h-16 w-24 object-cover" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
