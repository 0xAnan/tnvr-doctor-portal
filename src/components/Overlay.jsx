import React, { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { ArrowRight, X } from 'lucide-react';
import { openOverlay } from '../overlayStack';

const LAYERS = { page: 'z-40', sheet: 'z-50', viewer: 'z-50' };

/** variant: "page" fills the phone, "sheet" rises from the bottom, "viewer" is for photos. */
export default function Overlay({ variant = 'page', label, onClose, children }) {
  const panelRef = useRef(null);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;

  useEffect(() => {
    const opener = document.activeElement;
    const release = openOverlay({
      close: () => closeRef.current(),
      element: () => panelRef.current
    });
    panelRef.current?.focus({ preventScroll: true });
    return () => {
      release();
      if (opener?.isConnected) opener.focus({ preventScroll: true });
    };
  }, []);

  return createPortal(
    <div
      className={`overlay overlay-${variant} no-print ${LAYERS[variant]}`}
      onMouseDown={event => { if (event.target === event.currentTarget) onClose(); }}
    >
      <div ref={panelRef} role="dialog" aria-modal="true" aria-label={label} tabIndex={-1}>
        {children}
      </div>
    </div>,
    document.body
  );
}

export function PageHeader({ title, onBack, children }) {
  return (
    <header className="safe-top shrink-0 border-b border-line bg-surface">
      <div className="flex min-h-16 items-center gap-1 px-2">
        <button type="button" onClick={onBack} aria-label="رجوع" className="icon-btn">
          <ArrowRight className="h-6 w-6" />
        </button>
        <h2 className="min-w-0 flex-1 truncate text-lg font-bold">{title}</h2>
        {children}
      </div>
    </header>
  );
}

export function SheetHeader({ title, onClose, disabled }) {
  return (
    <div className="flex items-center justify-between gap-2 pe-2 ps-5 pt-3">
      <h2 className="text-lg font-bold">{title}</h2>
      <button type="button" onClick={onClose} disabled={disabled} aria-label="إغلاق" className="icon-btn text-muted">
        <X className="h-6 w-6" />
      </button>
    </div>
  );
}
