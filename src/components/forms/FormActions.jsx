import React from "react";
import { Loader2 } from "lucide-react";

export function FormActions({
  submitLabel = "Save changes",
  cancelLabel = "Cancel",
  onCancel,
  isSubmitting = false,
  disabled = false,
  align = "right",
  className = "",
  extraLeft = null,
}) {
  const alignClass = align === "between" ? "justify-between" : align === "left" ? "justify-start" : "justify-end";
  return (
    <div className={`flex flex-wrap items-center gap-2 pt-3 ${alignClass} ${className}`}>
      {extraLeft}
      <div className="flex items-center gap-2">
        {onCancel && (
          <button type="button" onClick={onCancel} className="btn-secondary" disabled={isSubmitting}>
            {cancelLabel}
          </button>
        )}
        <button type="submit" className="btn-primary" disabled={disabled || isSubmitting}>
          {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
          {submitLabel}
        </button>
      </div>
    </div>
  );
}

export default FormActions;
