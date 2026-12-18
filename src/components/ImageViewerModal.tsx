import React, { useRef } from 'react';
import { X } from 'lucide-react';
import { ModalPortal, useModalBehavior } from './Modal';

interface ImageViewerModalProps {
  isOpen: boolean;
  imageUrl: string | null;
  title: string;
  subtitle?: string;
  onClose: () => void;
}

export const ImageViewerModal: React.FC<ImageViewerModalProps> = ({
  isOpen,
  imageUrl,
  title,
  subtitle,
  onClose,
}) => {
  const active = Boolean(isOpen && imageUrl);
  const mouseDownOnBackdrop = useRef(false);
  useModalBehavior(active, onClose);

  if (!active || !imageUrl) return null;

  return (
    <ModalPortal>
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="fixed inset-0 flex items-center justify-center p-4 bg-black/90 backdrop-blur-md animate-fade-in"
        style={{ zIndex: 999999 }}
        onMouseDown={(e) => {
          mouseDownOnBackdrop.current = e.target === e.currentTarget;
        }}
        onClick={(e) => {
          if (mouseDownOnBackdrop.current && e.target === e.currentTarget) {
            onClose();
          }
          mouseDownOnBackdrop.current = false;
        }}
      >
        <div
          className="relative max-w-4xl w-full bg-neutral-900 border border-neutral-700/80 rounded-2xl overflow-hidden shadow-2xl flex flex-col max-h-[92vh]"
          style={{ zIndex: 1000000 }}
          onMouseDown={(e) => e.stopPropagation()}
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header bar */}
          <div className="flex items-center justify-between px-6 py-4 border-b border-neutral-800 bg-neutral-950/70 shrink-0">
            <div className="min-w-0 pr-3">
              <h3 className="font-bold text-base text-neutral-100 font-display truncate">
                {title}
              </h3>
              {subtitle && (
                <p className="text-xs text-emerald-400 mt-0.5 truncate">{subtitle}</p>
              )}
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Penjire ýapmak"
              className="p-2 text-neutral-400 hover:text-white hover:bg-neutral-800 rounded-lg transition-colors cursor-pointer shrink-0"
              title="Ýapmak (ESC)"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Image Display */}
          <div className="relative flex items-center justify-center p-4 sm:p-8 bg-neutral-950/40 min-h-[300px] flex-1 overflow-hidden">
            <img
              src={imageUrl}
              alt={title}
              className="max-h-[68vh] w-auto max-w-full object-contain rounded-xl shadow-lg border border-neutral-800"
              referrerPolicy="no-referrer"
            />
          </div>

          {/* Footer info */}
          <div className="flex items-center justify-between px-6 py-3 border-t border-neutral-800 bg-neutral-950/70 text-xs text-neutral-400 shrink-0">
            <span>«Göreldeli» ulgamy — Şahsyýet şahadatnamasy we suraty</span>
            <button
              type="button"
              onClick={onClose}
              className="px-3 py-1 bg-neutral-800 hover:bg-neutral-700 text-neutral-200 rounded-md transition-colors cursor-pointer"
            >
              Ýapmak (ESC)
            </button>
          </div>
        </div>
      </div>
    </ModalPortal>
  );
};
