import React, { useEffect, useId, useRef } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';

// Module-level coordination so stacked modals lock scroll cleanly and ESC closes only the topmost modal.
let openScrollLockCount = 0;
let previousBodyOverflow = '';
const escapeStack: Array<{ id: string; onClose: () => void }> = [];
let keyListenerAttached = false;

function handleGlobalKeyDown(e: KeyboardEvent) {
  if (e.key !== 'Escape' || escapeStack.length === 0) return;
  const top = escapeStack[escapeStack.length - 1];
  if (top) {
    e.preventDefault();
    e.stopPropagation();
    top.onClose();
  }
}

function registerEscapeHandler(id: string, onClose: () => void) {
  const existingIdx = escapeStack.findIndex((item) => item.id === id);
  if (existingIdx !== -1) {
    escapeStack.splice(existingIdx, 1);
  }
  escapeStack.push({ id, onClose });

  if (!keyListenerAttached && typeof window !== 'undefined') {
    window.addEventListener('keydown', handleGlobalKeyDown);
    keyListenerAttached = true;
  }
}

function unregisterEscapeHandler(id: string) {
  const idx = escapeStack.findIndex((item) => item.id === id);
  if (idx !== -1) {
    escapeStack.splice(idx, 1);
  }
  if (escapeStack.length === 0 && keyListenerAttached && typeof window !== 'undefined') {
    window.removeEventListener('keydown', handleGlobalKeyDown);
    keyListenerAttached = false;
  }
}

export function useBodyScrollLock(isLocked: boolean): void {
  useEffect(() => {
    if (!isLocked || typeof document === 'undefined') return;
    if (openScrollLockCount === 0) {
      previousBodyOverflow = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
    }
    openScrollLockCount += 1;

    return () => {
      openScrollLockCount = Math.max(0, openScrollLockCount - 1);
      if (openScrollLockCount === 0) {
        document.body.style.overflow = previousBodyOverflow;
      }
    };
  }, [isLocked]);
}

export function useModalBehavior(isOpen: boolean, onClose: () => void): void {
  const id = useId();
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useBodyScrollLock(isOpen);

  useEffect(() => {
    if (!isOpen) return;
    registerEscapeHandler(id, () => onCloseRef.current());
    return () => unregisterEscapeHandler(id);
  }, [isOpen, id]);
}

export const ModalPortal: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  if (typeof document === 'undefined') return null;
  return createPortal(children, document.body);
};

export type ModalSize = 'sm' | 'md' | 'lg' | 'xl' | '2xl' | '3xl' | '4xl';

const SIZE_CLASSES: Record<ModalSize, string> = {
  sm: 'max-w-sm',
  md: 'max-w-md',
  lg: 'max-w-lg',
  xl: 'max-w-xl',
  '2xl': 'max-w-2xl',
  '3xl': 'max-w-3xl',
  '4xl': 'max-w-4xl',
};

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  size?: ModalSize;
  zIndexClass?: string;
  backdropClassName?: string;
  panelClassName?: string;
  closeOnBackdrop?: boolean;
  ariaLabel?: string;
  children: React.ReactNode;
}

export const Modal: React.FC<ModalProps> = ({
  isOpen,
  onClose,
  size = '2xl',
  zIndexClass = 'z-50',
  backdropClassName = 'bg-black/65 backdrop-blur-xs',
  panelClassName = '',
  closeOnBackdrop = true,
  ariaLabel,
  children,
}) => {
  const mouseDownOnBackdrop = useRef(false);
  useModalBehavior(isOpen, onClose);

  if (!isOpen) return null;

  return (
    <ModalPortal>
      <div
        role="dialog"
        aria-modal="true"
        aria-label={ariaLabel}
        onMouseDown={(e) => {
          mouseDownOnBackdrop.current = e.target === e.currentTarget;
        }}
        onClick={(e) => {
          if (closeOnBackdrop && mouseDownOnBackdrop.current && e.target === e.currentTarget) {
            onClose();
          }
          mouseDownOnBackdrop.current = false;
        }}
        className={`fixed inset-0 ${zIndexClass} flex items-center justify-center p-3 sm:p-5 ${backdropClassName} animate-fade-in`}
      >
        <div
          onMouseDown={(e) => e.stopPropagation()}
          onClick={(e) => e.stopPropagation()}
          className={`bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-2xl ${SIZE_CLASSES[size]} w-full shadow-2xl relative flex flex-col max-h-[90vh] overflow-hidden ${panelClassName}`}
        >
          {children}
        </div>
      </div>
    </ModalPortal>
  );
};

interface ModalCloseButtonProps {
  onClose: () => void;
  className?: string;
}

export const ModalCloseButton: React.FC<ModalCloseButtonProps> = ({ onClose, className = '' }) => (
  <button
    type="button"
    onClick={onClose}
    aria-label="Penjire ýapmak"
    title="Ýapmak (ESC)"
    className={`p-1.5 text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-800 rounded-lg transition-colors cursor-pointer shrink-0 ${className}`}
  >
    <X className="w-5 h-5" />
  </button>
);
