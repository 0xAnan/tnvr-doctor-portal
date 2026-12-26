import React, { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Download, X } from 'lucide-react';
import { getCommitteePhotos } from '../utils/committeeStats';
import Overlay from './Overlay';

export default function PhotoViewer({ committee, initialIndex, onClose }) {
  const { photos } = getCommitteePhotos(committee);
  const [index, setIndex] = useState(initialIndex);
  const trackRef = useRef(null);
  const current = photos[index] || photos[0];

  // Right-to-left scrolling runs from zero towards negative values.
  const goTo = (next, behavior = 'smooth') => {
    const track = trackRef.current;
    track?.scrollTo({ left: -next * track.clientWidth, behavior });
  };

  useEffect(() => { goTo(initialIndex, 'instant'); }, []);
  useEffect(() => {
    const onKey = event => {
      if (event.key === 'ArrowLeft') goTo(Math.min(index + 1, photos.length - 1));
      if (event.key === 'ArrowRight') goTo(Math.max(index - 1, 0));
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [index, photos.length]);

  if (!current) return null;

  return (
    <Overlay variant="viewer" label="صور اللجنة" onClose={onClose}>
      <div
        ref={trackRef}
        onScroll={event => {
          const { scrollLeft, clientWidth } = event.currentTarget;
          setIndex(Math.round(Math.abs(scrollLeft) / clientWidth));
        }}
        className="no-scrollbar flex h-full snap-x snap-mandatory overflow-x-auto overscroll-contain"
      >
        {photos.map((photo, position) => (
          <div key={position} className="flex h-full w-full shrink-0 snap-center snap-always items-center justify-center">
            <img src={photo.url || photo.thumbnailUrl} alt={photo.caption || `صورة ${position + 1}`} className="max-h-full max-w-full object-contain" />
          </div>
        ))}
      </div>

      <div className="safe-top absolute inset-x-0 top-0 flex items-center justify-between bg-black/60 px-2 text-white">
        <button type="button" onClick={onClose} aria-label="إغلاق الصور" className="icon-btn"><X className="h-6 w-6" /></button>
        <p className="font-medium" aria-live="polite">صورة {index + 1} من {photos.length}</p>
        <a href={current.url || current.thumbnailUrl} download={`committee-image-${index + 1}.jpg`} aria-label="تحميل الصورة" className="icon-btn"><Download className="h-6 w-6" /></a>
      </div>

      {current.caption && (
        <p dir="auto" className="safe-bottom absolute inset-x-0 bottom-0 bg-black/60 px-4 pt-3 text-center text-white">{current.caption}</p>
      )}

      {index > 0 && (
        <button type="button" onClick={() => goTo(index - 1)} aria-label="الصورة السابقة" className="icon-btn absolute right-4 top-1/2 hidden bg-black/60 text-white md:inline-flex"><ChevronRight className="h-7 w-7" /></button>
      )}
      {index < photos.length - 1 && (
        <button type="button" onClick={() => goTo(index + 1)} aria-label="الصورة التالية" className="icon-btn absolute left-4 top-1/2 hidden bg-black/60 text-white md:inline-flex"><ChevronLeft className="h-7 w-7" /></button>
      )}
    </Overlay>
  );
}
