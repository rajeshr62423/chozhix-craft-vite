import React, { useEffect } from "react";
import { X, AlertTriangle } from "lucide-react";

export function Modal({ open, onClose, title, description, size = "md", children }) {
  useEffect(() => {
    if (!open) return;
    const handleKey = (e) => {
      if (e.key === "Escape") onClose?.();
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [open, onClose]);

  if (!open) return null;
  const sizes = {
    sm: "max-w-sm",
    md: "max-w-md",
    lg: "max-w-xl",
    xl: "max-w-4xl",
    "2xl": "max-w-5xl",
  };

  return (
    <div
      className="no-print fixed inset-0 z-50 flex items-center justify-center bg-[#090909]/40 p-4 transition-opacity duration-[180ms]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-title"
      onClick={onClose}
    >
      <div
        className={`flex max-h-[90vh] w-full flex-col overflow-hidden rounded-[14px] border border-[#E5E5E5] bg-[#FFFFFF] shadow-md ${sizes[size] || sizes.md}`}
        onClick={(e) => e.stopPropagation()}
      >
        {(title || description) && (
          <div className="flex items-start justify-between gap-4 border-b border-[#F0F0F2] px-6 py-4">
            <div>
              {title && (
                <h2 id="modal-title" className="text-[16px] font-bold tracking-[-0.01em] text-[#090909]">
                  {title}
                </h2>
              )}
              {description && <p className="mt-1 text-[13px] font-normal text-[#888888]">{description}</p>}
            </div>
            <button
              type="button"
              onClick={onClose}
              className="btn-icon -mr-1 -mt-1 shrink-0"
              aria-label="Close dialog"
            >
              <X className="h-4 w-4" strokeWidth={1.75} />
            </button>
          </div>
        )}
        <div className="overflow-y-auto px-6 py-5 thin-scroll">{children}</div>
      </div>
    </div>
  );
}

export function ConfirmDialog({
  open,
  onClose,
  onConfirm,
  title = "Confirm action",
  message = "Are you sure you want to continue? This action cannot be undone.",
  confirmLabel = "Delete",
  cancelLabel = "Cancel",
  variant = "danger",
}) {
  return (
    <Modal open={open} onClose={onClose} title={title} size="sm">
      <div className="flex items-start gap-3">
        {variant === "danger" && (
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[8px] border border-[#fecaca] bg-[#fef2f2] text-[#991b1b]">
            <AlertTriangle className="h-4 w-4" strokeWidth={1.75} />
          </div>
        )}
        <p className="text-[13px] font-normal leading-relaxed text-[#888888]">{message}</p>
      </div>
      <div className="mt-6 flex justify-end gap-2">
        <button type="button" onClick={onClose} className="btn-secondary">
          {cancelLabel}
        </button>
        <button
          type="button"
          onClick={() => {
            onConfirm?.();
            onClose?.();
          }}
          className={variant === "danger" ? "btn-danger" : "btn-primary"}
        >
          {confirmLabel}
        </button>
      </div>
    </Modal>
  );
}
