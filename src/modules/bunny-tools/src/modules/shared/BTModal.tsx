"use client";

import { useEffect, type ReactNode } from "react";
import { X } from "lucide-react";

export interface BTModalProps {
  open: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
  footer?: ReactNode;
  className?: string;
}

export function BTModal({
  open,
  title,
  onClose,
  children,
  footer,
  className = "max-w-lg",
}: BTModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      onClick={onClose}
    >
      <div
        className={`flex max-h-[90vh] w-full flex-col overflow-hidden rounded-2xl border border-[#ece2d0] bg-white shadow-xl ${className}`}
        onClick={(event) => event.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label={title}
      >
        <div className="flex items-center justify-between border-b border-[#ece2d0] px-4 py-3">
          <h3 className="text-sm font-semibold text-[#2a2118]">{title}</h3>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-[#7a6547] hover:bg-[#f1e8d8]"
            aria-label="Close"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="bt-scroll flex-1 overflow-auto px-4 py-4">{children}</div>
        {footer && (
          <div className="flex justify-end gap-2 border-t border-[#ece2d0] px-4 py-3">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}

export default BTModal;
