import React from "react";
import { AlertTriangle, Check, RotateCcw } from "lucide-react";
import { COLOR_PRESETS, DEFAULT_CUSTOMIZATION, FONT_FAMILIES, PAGE_SIZES } from "../../constants";

function RangeRow({ label, value, min, max, step = 1, unit = "", onChange }) {
  return (
    <div>
      <div className="mb-1 flex items-center justify-between text-xs">
        <span className="font-medium text-[#090909]">{label}</span>
        <span className="font-semibold text-[11px] text-[#888888]">
          {value}
          {unit}
        </span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(parseFloat(e.target.value))}
        className="h-1.5 w-full cursor-pointer appearance-none rounded bg-[#E5E5E5] accent-[#090909]"
      />
    </div>
  );
}

function ColorRow({ label, value, onChange }) {
  return (
    <label className="flex items-center justify-between rounded-[8px] border border-[#E5E5E5] bg-white px-2.5 py-1.5 text-xs">
      <span className="font-medium text-[#090909]">{label}</span>
      <span className="flex items-center gap-2">
        <span className="font-semibold text-[11px] uppercase text-[#888888]">{value}</span>
        <input
          type="color"
          value={value || "#0f172a"}
          onChange={(e) => onChange(e.target.value)}
          className="h-6 w-6 cursor-pointer rounded border border-[#E5E5E5] bg-transparent p-0"
        />
      </span>
    </label>
  );
}

export function CustomizationPanel({ customization, onChange, paginationInfo }) {
  const c = { ...DEFAULT_CUSTOMIZATION, ...(customization || {}) };
  const update = (patch) => onChange?.(patch);

  return (
    <div className="space-y-5">
      {/* Page Settings */}
      <section className="space-y-2.5">
        <h3 className="text-xs font-semibold uppercase tracking-wide text-[#888888]">Page Settings</h3>
        <div className="grid grid-cols-2 gap-2">
          {Object.values(PAGE_SIZES).map((size) => {
            const active = c.pageSize === size.id;
            return (
              <button
                key={size.id}
                type="button"
                onClick={() => update({ pageSize: size.id })}
                className={`rounded-[8px] border px-3 py-2 text-left transition-colors ${
                  active ? "border-[#090909] bg-[#090909] text-white" : "border-[#E5E5E5] bg-white text-[#090909] hover:bg-[#F5F6F8]"
                }`}
              >
                <div className="text-xs font-semibold">{size.label}</div>
                <div className={`text-[11px] ${active ? "text-[#C5C5C5]" : "text-[#888888]"}`}>{size.description}</div>
              </button>
            );
          })}
        </div>

        <label className="flex cursor-pointer items-start gap-2.5 rounded-[8px] border border-[#E5E5E5] bg-[#F5F6F8] p-2.5">
          <input
            type="checkbox"
            checked={Boolean(c.compactMode)}
            onChange={(e) => update({ compactMode: e.target.checked })}
            className="mt-0.5 h-4 w-4 rounded border-[#C5C5C5] text-[#090909] focus:ring-[#090909]"
          />
          <span className="text-xs leading-snug">
            <span className="font-semibold text-[#090909]">Compact one-page mode</span>
            <span className="mt-0.5 block text-[#888888]">
              Tightens font scale, margins, and section gaps without hiding or clipping any content.
            </span>
          </span>
        </label>

        {c.compactMode && paginationInfo && !paginationInfo.fitsOnePage && (
          <div className="flex items-start gap-2 rounded-[8px] border border-[#fef08a] bg-[#fefce8] p-2.5 text-xs text-[#854d0e]">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#854d0e]" />
            <div>
              <strong>Exceeds one page</strong> by ~{paginationInfo.overflowPx}px. All content is preserved across{" "}
              {paginationInfo.pageCount} pages. Try hiding optional sections or trimming verbose bullets.
            </div>
          </div>
        )}
      </section>

      {/* Layout */}
      <section className="space-y-3 border-t border-[#E5E5E5] pt-4">
        <h3 className="text-xs font-semibold uppercase tracking-wide text-[#888888]">Layout</h3>
        <div className="grid grid-cols-3 gap-1.5">
          {[
            { id: "auto", label: "Auto" },
            { id: "single", label: "Single" },
            { id: "two-column", label: "Two Col" },
          ].map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => update({ layoutMode: opt.id })}
              className={`rounded-[8px] border px-2 py-1.5 text-xs font-medium transition-colors ${
                c.layoutMode === opt.id
                  ? "border-[#090909] bg-[#090909] text-white"
                  : "border-[#E5E5E5] bg-white text-[#090909] hover:bg-[#F5F6F8]"
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
        <RangeRow label="Section Spacing" value={c.sectionSpacing} min={8} max={28} unit="px" onChange={(v) => update({ sectionSpacing: v })} />
        <RangeRow label="Entry Spacing" value={c.contentSpacing} min={4} max={20} unit="px" onChange={(v) => update({ contentSpacing: v })} />
        <RangeRow label="Page Margins" value={c.pageMargin} min={24} max={64} unit="px" onChange={(v) => update({ pageMargin: v })} />
        <RangeRow label="Sidebar Width" value={c.sidebarWidth} min={26} max={42} unit="%" onChange={(v) => update({ sidebarWidth: v })} />
      </section>

      {/* Typography */}
      <section className="space-y-3 border-t border-[#E5E5E5] pt-4">
        <h3 className="text-xs font-semibold uppercase tracking-wide text-[#888888]">Typography</h3>
        <div>
          <label className="label-base" htmlFor="font-family-select">
            Font Family
          </label>
          <select
            id="font-family-select"
            value={c.fontFamily}
            onChange={(e) => update({ fontFamily: e.target.value })}
            className="input-base"
          >
            {FONT_FAMILIES.map((f) => (
              <option key={f.id} value={f.id}>
                {f.label} ({f.category})
              </option>
            ))}
          </select>
        </div>
        <RangeRow label="Body Size" value={c.fontSize} min={8.5} max={12} step={0.5} unit="pt" onChange={(v) => update({ fontSize: v })} />
        <RangeRow label="Heading Size" value={c.headingSize} min={10} max={16} step={0.5} unit="pt" onChange={(v) => update({ headingSize: v })} />
        <RangeRow label="Name Size" value={c.nameSize} min={18} max={34} step={1} unit="pt" onChange={(v) => update({ nameSize: v })} />
        <RangeRow label="Line Height" value={c.lineHeight} min={1.2} max={1.8} step={0.05} onChange={(v) => update({ lineHeight: v })} />
        <div>
          <label className="label-base" htmlFor="font-weight-select">
            Body Weight
          </label>
          <select
            id="font-weight-select"
            value={c.fontWeight}
            onChange={(e) => update({ fontWeight: e.target.value })}
            className="input-base"
          >
            <option value="400">Regular (400)</option>
            <option value="500">Medium (500)</option>
          </select>
        </div>
      </section>

      {/* Colors */}
      <section className="space-y-2.5 border-t border-[#E5E5E5] pt-4">
        <h3 className="text-xs font-semibold uppercase tracking-wide text-[#888888]">Colors</h3>
        <div className="flex flex-wrap gap-1.5">
          {COLOR_PRESETS.map((preset) => {
            const active = c.accentColor?.toLowerCase() === preset.accent.toLowerCase();
            return (
              <button
                key={preset.name}
                type="button"
                title={preset.name}
                onClick={() =>
                  update({
                    accentColor: preset.accent,
                    headingColor: preset.heading,
                    dividerColor: preset.divider,
                  })
                }
                className={`flex h-7 w-7 items-center justify-center rounded-[8px] border transition-transform ${
                  active ? "border-[#090909] ring-1 ring-[#090909]" : "border-[#E5E5E5] hover:scale-105"
                }`}
                style={{ backgroundColor: preset.accent }}
                aria-label={`Apply ${preset.name} palette`}
              >
                {active && <Check className="h-3.5 w-3.5 text-white" />}
              </button>
            );
          })}
        </div>
        <div className="space-y-1.5 pt-1">
          <ColorRow label="Accent Color" value={c.accentColor} onChange={(v) => update({ accentColor: v })} />
          <ColorRow label="Heading Color" value={c.headingColor} onChange={(v) => update({ headingColor: v })} />
          <ColorRow label="Primary Text" value={c.primaryTextColor} onChange={(v) => update({ primaryTextColor: v })} />
          <ColorRow label="Secondary Text" value={c.secondaryTextColor} onChange={(v) => update({ secondaryTextColor: v })} />
          <ColorRow label="Divider Color" value={c.dividerColor} onChange={(v) => update({ dividerColor: v })} />
          <ColorRow label="Page Background" value={c.pageBackground} onChange={(v) => update({ pageBackground: v })} />
        </div>
      </section>

      <button
        type="button"
        onClick={() => update(DEFAULT_CUSTOMIZATION)}
        className="btn-secondary w-full text-xs"
      >
        <RotateCcw className="h-3.5 w-3.5" />
        Reset design defaults
      </button>
    </div>
  );
}

export default CustomizationPanel;
