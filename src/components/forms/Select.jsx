import React, { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Check, ChevronDown, Loader2 } from "lucide-react";
import { FormField } from "./FormField";

/**
 * Chozhix-Craft Redesigned Select / Dropdown Menu
 * - Matches monochromatic design tokens, Quicksand typography, 8px/10px radii & subtle borders.
 * - Preserves 100% compatibility with Formik (`name`, `value`, `onChange`, `onBlur`, `error`).
 * - Portal-rendered to prevent clipping inside overflow-hidden cards/modals/panels.
 * - Full keyboard navigation (Arrows, Home, End, Enter, Space, Escape, Tab, typeahead).
 * - Automatic viewport collision detection (flips upward when near bottom edge).
 */
export function Select({
  label,
  name,
  value,
  onChange,
  onBlur,
  options = [],
  placeholder,
  error,
  helperText,
  required,
  disabled,
  loading,
  className = "",
  id,
  "aria-label": ariaLabel,
  ...rest
}) {
  const reactId = useId();
  const inputId = id || name || reactId;
  const listboxId = `${inputId}-listbox`;
  const isDisabled = Boolean(disabled || loading);

  const triggerRef = useRef(null);
  const menuRef = useRef(null);
  const typeaheadRef = useRef({ query: "", timer: null });

  const [open, setOpen] = useState(false);
  const [highlightedIndex, setHighlightedIndex] = useState(-1);
  const [menuStyle, setMenuStyle] = useState(null);
  const [placement, setPlacement] = useState("bottom"); // 'bottom' | 'top'

  const normalizedOptions = useMemo(() => {
    const list = options.map((opt) => {
      if (typeof opt === "object" && opt !== null) {
        return {
          value: opt.value ?? "",
          label: opt.label ?? String(opt.value ?? ""),
          disabled: Boolean(opt.disabled),
        };
      }
      return { value: opt, label: String(opt), disabled: false };
    });
    if (placeholder) {
      return [{ value: "", label: placeholder, disabled: false, isPlaceholder: true }, ...list];
    }
    return list;
  }, [options, placeholder]);

  const currentVal = value ?? "";
  const selectedIndex = useMemo(
    () => normalizedOptions.findIndex((o) => String(o.value) === String(currentVal)),
    [normalizedOptions, currentVal]
  );
  const selectedOption = selectedIndex >= 0 ? normalizedOptions[selectedIndex] : null;
  const displayLabel = selectedOption
    ? selectedOption.label
    : placeholder || "Select an option";
  const isShowingPlaceholder = !selectedOption || Boolean(selectedOption.isPlaceholder);

  const fireBlur = useCallback(() => {
    onBlur?.({ target: { name, value: currentVal } });
  }, [onBlur, name, currentVal]);

  const closeMenu = useCallback(
    (restoreFocus = false) => {
      setOpen(false);
      setHighlightedIndex(-1);
      if (restoreFocus) {
        triggerRef.current?.focus();
      }
      fireBlur();
    },
    [fireBlur]
  );

  const selectOption = useCallback(
    (opt) => {
      if (!opt || opt.disabled) return;
      onChange?.({
        target: {
          name,
          value: opt.value,
          type: "select-one",
        },
      });
      setOpen(false);
      setHighlightedIndex(-1);
      triggerRef.current?.focus();
      onBlur?.({ target: { name, value: opt.value } });
    },
    [onChange, onBlur, name]
  );

  const computePosition = useCallback(() => {
    const trigger = triggerRef.current;
    if (!trigger) return;
    const rect = trigger.getBoundingClientRect();
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const gap = 6;
    const margin = 12;

    // Close if trigger scrolled completely out of viewport
    if (rect.bottom < 0 || rect.top > vh) {
      setOpen(false);
      return;
    }

    const spaceBelow = vh - rect.bottom - margin;
    const spaceAbove = rect.top - margin;
    const desiredMax = 260;

    const flipUp = spaceBelow < 180 && spaceAbove > spaceBelow;
    const maxHeight = Math.max(120, Math.min(desiredMax, flipUp ? spaceAbove - gap : spaceBelow - gap));

    const menuWidth = Math.min(Math.max(rect.width, 180), vw - margin * 2);
    let left = rect.left;
    if (left + menuWidth > vw - margin) {
      left = Math.max(margin, vw - margin - menuWidth);
    }
    if (left < margin) left = margin;

    setPlacement(flipUp ? "top" : "bottom");
    setMenuStyle({
      position: "fixed",
      left: `${Math.round(left)}px`,
      width: `${Math.round(menuWidth)}px`,
      maxHeight: `${Math.round(maxHeight)}px`,
      zIndex: 120,
      ...(flipUp
        ? { bottom: `${Math.round(vh - rect.top + gap)}px`, top: "auto" }
        : { top: `${Math.round(rect.bottom + gap)}px`, bottom: "auto" }),
    });
  }, []);

  useLayoutEffect(() => {
    if (!open) return;
    computePosition();
    setHighlightedIndex(selectedIndex >= 0 ? selectedIndex : normalizedOptions.findIndex((o) => !o.disabled));
  }, [open, computePosition, selectedIndex, normalizedOptions]);

  // Reposition on scroll / resize & close on outside click
  useEffect(() => {
    if (!open) return;
    const handlePointerDown = (e) => {
      if (
        triggerRef.current?.contains(e.target) ||
        menuRef.current?.contains(e.target)
      ) {
        return;
      }
      closeMenu(false);
    };
    const handleReposition = () => computePosition();

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("touchstart", handlePointerDown, { passive: true });
    window.addEventListener("resize", handleReposition);
    window.addEventListener("scroll", handleReposition, true);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("touchstart", handlePointerDown);
      window.removeEventListener("resize", handleReposition);
      window.removeEventListener("scroll", handleReposition, true);
    };
  }, [open, closeMenu, computePosition]);

  // Keep highlighted option scrolled into view
  useEffect(() => {
    if (!open || highlightedIndex < 0 || !menuRef.current) return;
    const optEl = menuRef.current.querySelector(`[data-option-index="${highlightedIndex}"]`);
    optEl?.scrollIntoView?.({ block: "nearest" });
  }, [open, highlightedIndex]);

  const moveHighlight = (delta) => {
    if (!normalizedOptions.length) return;
    let next = highlightedIndex;
    for (let step = 0; step < normalizedOptions.length; step += 1) {
      next = (next + delta + normalizedOptions.length) % normalizedOptions.length;
      if (!normalizedOptions[next].disabled) {
        setHighlightedIndex(next);
        return;
      }
    }
  };

  const handleKeyDown = (e) => {
    if (isDisabled) return;

    if (!open) {
      if (e.key === "Enter" || e.key === " " || e.key === "ArrowDown" || e.key === "ArrowUp") {
        e.preventDefault();
        setOpen(true);
      }
      return;
    }

    switch (e.key) {
      case "ArrowDown":
        e.preventDefault();
        moveHighlight(1);
        break;
      case "ArrowUp":
        e.preventDefault();
        moveHighlight(-1);
        break;
      case "Home": {
        e.preventDefault();
        const first = normalizedOptions.findIndex((o) => !o.disabled);
        if (first >= 0) setHighlightedIndex(first);
        break;
      }
      case "End": {
        e.preventDefault();
        for (let i = normalizedOptions.length - 1; i >= 0; i -= 1) {
          if (!normalizedOptions[i].disabled) {
            setHighlightedIndex(i);
            break;
          }
        }
        break;
      }
      case "Enter":
      case " ":
        e.preventDefault();
        if (highlightedIndex >= 0 && normalizedOptions[highlightedIndex]) {
          selectOption(normalizedOptions[highlightedIndex]);
        }
        break;
      case "Escape":
        e.preventDefault();
        e.stopPropagation();
        closeMenu(true);
        break;
      case "Tab":
        closeMenu(false);
        break;
      default: {
        // Simple typeahead search
        if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
          clearTimeout(typeaheadRef.current.timer);
          typeaheadRef.current.query += e.key.toLowerCase();
          const q = typeaheadRef.current.query;
          const hit = normalizedOptions.findIndex(
            (o) => !o.disabled && o.label.toLowerCase().startsWith(q)
          );
          if (hit >= 0) setHighlightedIndex(hit);
          typeaheadRef.current.timer = setTimeout(() => {
            typeaheadRef.current.query = "";
          }, 500);
        }
      }
    }
  };

  return (
    <FormField
      label={label}
      htmlFor={inputId}
      required={required}
      helperText={helperText}
      error={error}
      className={className}
    >
      <div className="relative">
        <button
          ref={triggerRef}
          id={inputId}
          type="button"
          name={name}
          disabled={isDisabled}
          aria-haspopup="listbox"
          aria-expanded={open}
          aria-controls={open ? listboxId : undefined}
          aria-invalid={Boolean(error)}
          aria-label={ariaLabel}
          onClick={() => {
            if (isDisabled) return;
            if (open) closeMenu(false);
            else setOpen(true);
          }}
          onKeyDown={handleKeyDown}
          className={`flex min-h-[38px] w-full items-center justify-between gap-2 rounded-[8px] border px-3 py-2 text-left text-[13px] font-medium transition-all duration-[180ms] focus:outline-none sm:min-h-[36px] ${
            isDisabled
              ? "cursor-not-allowed border-[#E5E5E5] bg-[#F5F6F7] text-[#BCBCBC]"
              : error
                ? "border-[#991b1b] bg-[#FFFFFF] text-[#090909] focus:border-[#991b1b] focus:ring-1 focus:ring-[#991b1b]"
                : open
                  ? "border-[#090909] bg-[#FFFFFF] text-[#090909] ring-1 ring-[#090909]"
                  : "border-[#E5E5E5] bg-[#FFFFFF] text-[#090909] hover:border-[#C5C5C5] hover:bg-[#FDFDFD] focus-visible:border-[#090909] focus-visible:ring-1 focus-visible:ring-[#090909]"
          }`}
          {...rest}
        >
          <span
            className={`min-w-0 flex-1 truncate ${
              isShowingPlaceholder ? "font-normal text-[#888888]" : ""
            }`}
          >
            {displayLabel}
          </span>
          {loading ? (
            <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin text-[#888888]" strokeWidth={1.75} />
          ) : (
            <ChevronDown
              className={`h-4 w-4 shrink-0 transition-transform duration-[180ms] ${
                isDisabled ? "text-[#BCBCBC]" : "text-[#888888]"
              } ${open ? "rotate-180 text-[#090909]" : ""}`}
              strokeWidth={1.75}
              aria-hidden="true"
            />
          )}
        </button>

        {open &&
          menuStyle &&
          typeof document !== "undefined" &&
          createPortal(
            <div
              ref={menuRef}
              id={listboxId}
              role="listbox"
              aria-label={ariaLabel || label || name || "Options"}
              style={menuStyle}
              className={`thin-scroll overflow-y-auto rounded-[10px] border border-[#E5E5E5] bg-[#FFFFFF] p-1.5 shadow-[0_8px_24px_-6px_rgba(9,9,9,0.12),0_2px_6px_-2px_rgba(9,9,9,0.06)] ${
                placement === "top" ? "dropdown-enter-up" : "dropdown-enter"
              }`}
            >
              {normalizedOptions.length === 0 ? (
                <div className="px-3 py-2.5 text-center text-[12px] font-medium text-[#888888]">
                  No options available
                </div>
              ) : (
                normalizedOptions.map((opt, idx) => {
                  const isSelected = String(opt.value) === String(currentVal);
                  const isHighlighted = idx === highlightedIndex;
                  return (
                    <button
                      key={`${String(opt.value)}-${idx}`}
                      type="button"
                      role="option"
                      aria-selected={isSelected}
                      data-option-index={idx}
                      disabled={opt.disabled}
                      onMouseEnter={() => {
                        if (!opt.disabled) setHighlightedIndex(idx);
                      }}
                      onClick={() => selectOption(opt)}
                      className={`flex min-h-[36px] w-full items-center justify-between gap-2.5 rounded-[7px] px-2.5 py-1.5 text-left text-[13px] transition-colors duration-[120ms] sm:min-h-[32px] ${
                        opt.disabled
                          ? "cursor-not-allowed text-[#BCBCBC]"
                          : isSelected
                            ? "bg-[#F4F4F7] font-semibold text-[#090909]"
                            : isHighlighted
                              ? "bg-[#F5F6F8] font-medium text-[#090909]"
                              : opt.isPlaceholder
                                ? "font-normal text-[#888888]"
                                : "font-medium text-[#090909]"
                      }`}
                    >
                      <span className="min-w-0 flex-1 truncate">{opt.label}</span>
                      {isSelected && !opt.isPlaceholder && (
                        <Check className="h-3.5 w-3.5 shrink-0 text-[#090909]" strokeWidth={2.25} aria-hidden="true" />
                      )}
                    </button>
                  );
                })
              )}
            </div>,
            document.body
          )}
      </div>
    </FormField>
  );
}

export default Select;
