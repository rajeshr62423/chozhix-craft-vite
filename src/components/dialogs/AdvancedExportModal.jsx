import React, { useMemo, useRef, useState, useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useReactToPrint } from "react-to-print";
import { v4 as uuidv4 } from "uuid";
import {
  X,
  Download,
  FileText,
  FileType2,
  AlertCircle,
  AlertTriangle,
  Loader2,
  ZoomIn,
  ZoomOut,
  RotateCcw,
} from "lucide-react";
import { FONT_FAMILIES, PAGE_SIZES } from "../../constants";
import { PaginatedResume } from "../resume/PaginatedResume";
import {
  MARGIN_PRESETS,
  buildExportFilename,
  generateDocxBlob,
  triggerBlobDownload,
  validateResumeForExport,
} from "../../services/exportService";
import { addExportRecord } from "../../features/versions/versionsSlice";
import { recordExportActivity } from "../../features/resume/resumeSlice";
import { firestoreService } from "../../services/firestoreService";
import { useToast } from "../common/ToastProvider";

export function AdvancedExportModal({ open, onClose, resume, versionId = "" }) {
  const dispatch = useDispatch();
  const { showToast } = useToast();
  const authUser = useSelector((state) => state.auth.user);
  const printRef = useRef(null);

  const [format, setFormat] = useState("PDF");
  const [pageSize, setPageSize] = useState("A4");
  const [orientation, setOrientation] = useState("portrait");
  const [marginPreset, setMarginPreset] = useState("normal");
  const [customMarginPx, setCustomMarginPx] = useState(42);
  const [fontFamily, setFontFamily] = useState("Arial");
  const [fontSize, setFontSize] = useState(10);
  const [headingSize, setHeadingSize] = useState(12);
  const [lineHeight, setLineHeight] = useState(1.4);
  const [showPhoto, setShowPhoto] = useState(true);
  const [showPageNumbers, setShowPageNumbers] = useState(false);
  const [showHeaderFooter, setShowHeaderFooter] = useState(false);
  const [headerText, setHeaderText] = useState("");
  const [footerText, setFooterText] = useState("");
  const [pageBackground, setPageBackground] = useState("#ffffff");
  const [accentColor, setAccentColor] = useState("#090909");
  const [customFilename, setCustomFilename] = useState("");
  const [zoom, setZoom] = useState(0.62);
  const [exporting, setExporting] = useState(false);
  const [pageInfo, setPageInfo] = useState({ pageCount: 1, fitsOnePage: true });
  const [exportError, setExportError] = useState("");

  // Initialize sensible defaults from selected resume & template whenever modal opens
  useEffect(() => {
    if (!open || !resume) return;
    const c = resume.customization || {};
    setPageSize(c.pageSize || "A4");
    setOrientation("portrait");
    const mPx = Number(c.pageMargin || 42);
    setCustomMarginPx(mPx);
    setMarginPreset(mPx <= 32 ? "narrow" : mPx >= 58 ? "wide" : "normal");
    setFontFamily(c.fontFamily || "Arial");
    setFontSize(Number(c.fontSize || 10));
    setHeadingSize(Number(c.headingSize || 12));
    setLineHeight(Number(c.lineHeight || 1.4));
    setPageBackground(c.pageBackground || "#ffffff");
    setAccentColor(c.accentColor || "#090909");
    setHeaderText(resume.targetRole || resume.title || "");
    setFooterText(resume.personal?.email || "");
    setCustomFilename("");
    setExportError("");
  }, [open, resume]);

  const activeMarginPx = marginPreset === "custom" ? customMarginPx : MARGIN_PRESETS[marginPreset].px;
  const activeMarginInches = marginPreset === "custom" ? activeMarginPx / 76 : MARGIN_PRESETS[marginPreset].inches;

  // Derived preview resume (never mutates stored Redux resume!)
  const previewResume = useMemo(() => {
    if (!resume) return null;
    return {
      ...resume,
      customization: {
        ...(resume.customization || {}),
        pageSize,
        pageMargin: activeMarginPx,
        fontFamily,
        fontSize,
        headingSize,
        lineHeight,
        pageBackground,
        accentColor,
      },
    };
  }, [resume, pageSize, activeMarginPx, fontFamily, fontSize, headingSize, lineHeight, pageBackground, accentColor]);

  const exportOptions = useMemo(
    () => ({
      format,
      orientation,
      pageMarginPx: activeMarginPx,
      showPhoto,
      showPageNumbers,
      showHeaderFooter,
      headerText,
      footerText,
    }),
    [format, orientation, activeMarginPx, showPhoto, showPageNumbers, showHeaderFooter, headerText, footerText]
  );

  const validation = useMemo(
    () => validateResumeForExport(previewResume, exportOptions),
    [previewResume, exportOptions]
  );

  const resolvedFilename = buildExportFilename(resume, format, customFilename);
  const pageSizeCss =
    pageSize === "LEGAL" ? "legal" : pageSize === "LETTER" ? "letter" : "A4";

  const recordExport = (usedFormat, usedFilename) => {
    const rec = {
      id: uuidv4(),
      resumeId: resume.id,
      versionId: versionId || "",
      resumeTitle: resume.title,
      format: usedFormat,
      filename: usedFilename,
      pageSize,
      orientation,
      exportedAt: new Date().toISOString(),
    };
    dispatch(addExportRecord(rec));
    dispatch(recordExportActivity({ id: resume.id, title: resume.title, format: usedFormat }));
    if (authUser?.uid && firestoreService.isConfigured()) {
      firestoreService.saveExportRecord(authUser.uid, rec).catch(() => {});
    }
  };

  const handlePrintPdf = useReactToPrint({
    contentRef: printRef,
    documentTitle: resolvedFilename.replace(/\.pdf$/i, ""),
    pageStyle: `@page { size: ${pageSizeCss} ${orientation}; margin: 0; }`,
    onAfterPrint: () => {
      setExporting(false);
      recordExport("PDF", resolvedFilename);
      showToast({ message: `Prepared PDF export: ${resolvedFilename}`, type: "success" });
    },
    onPrintError: () => {
      setExporting(false);
      setExportError("Browser print-to-PDF failed. Please try again or switch to DOCX export.");
      showToast({ message: "Unable to export PDF", type: "error" });
    },
  });

  const handleExport = async () => {
    if (!validation.canExport || !previewResume) return;
    setExportError("");
    setExporting(true);

    if (format === "PDF") {
      setTimeout(() => {
        if (printRef.current) {
          handlePrintPdf();
        } else {
          setExporting(false);
          setExportError("Preview surface not ready yet. Please wait a second and try again.");
        }
      }, 150);
      return;
    }

    try {
      const blob = await generateDocxBlob(previewResume, {
        pageSize,
        orientation,
        marginInches: activeMarginInches,
        fontFamily,
        fontSizePt: fontSize,
        headingSizePt: headingSize,
        lineHeight,
        accentColor,
        headingColor: previewResume.customization?.headingColor || accentColor,
        primaryTextColor: previewResume.customization?.primaryTextColor || "#0f172a",
        secondaryTextColor: previewResume.customization?.secondaryTextColor || "#475569",
        dividerColor: previewResume.customization?.dividerColor || "#cbd5e1",
        showPageNumbers,
        showHeaderFooter,
        headerText,
        footerText,
      });
      triggerBlobDownload(blob, resolvedFilename);
      recordExport("DOCX", resolvedFilename);
      showToast({ message: `Downloaded ${resolvedFilename}`, type: "success" });
    } catch (err) {
      setExportError(err?.message || "Failed to generate DOCX file.");
      showToast({ message: "DOCX export failed", type: "error" });
    } finally {
      setExporting(false);
    }
  };

  if (!open || !resume) return null;

  return (
    <div className="no-print fixed inset-0 z-[80] flex items-center justify-center bg-[#090909]/45 p-3 sm:p-5">
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Advanced Resume Export"
        className="flex h-[92dvh] w-full max-w-7xl flex-col overflow-hidden rounded-[14px] border border-[#E5E5E5] bg-[#FFFFFF] shadow-xl"
      >
        {/* Header */}
        <div className="flex shrink-0 items-center justify-between border-b border-[#E5E5E5] px-5 py-3.5">
          <div>
            <h2 className="text-[16px] font-bold text-[#090909]">Advanced Export &amp; Live Preview</h2>
            <p className="text-[12px] text-[#888888]">
              {resume.title} · {pageInfo.pageCount} page(s) · {PAGE_SIZES[pageSize]?.label || pageSize} ({orientation})
            </p>
          </div>
          <button type="button" onClick={onClose} className="btn-icon" aria-label="Close export modal">
            <X className="h-4 w-4" strokeWidth={1.75} />
          </button>
        </div>

        {/* Body */}
        <div className="flex min-h-0 flex-1 flex-col overflow-hidden lg:flex-row">
          {/* Left Settings Panel */}
          <div className="thin-scroll w-full shrink-0 space-y-5 overflow-y-auto border-b border-[#E5E5E5] bg-[#FBFBFB] p-4 lg:w-[360px] lg:border-b-0 lg:border-r">
            {/* Format */}
            <div>
              <p className="label-base">Export Format</p>
              <div className="grid grid-cols-2 gap-2">
                {[
                  { id: "PDF", label: "PDF Document", icon: FileText },
                  { id: "DOCX", label: "Word (DOCX)", icon: FileType2 },
                ].map((opt) => {
                  const Icon = opt.icon;
                  const active = format === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setFormat(opt.id)}
                      className={`flex items-center justify-center gap-1.5 rounded-[8px] border px-3 py-2 text-[12px] font-semibold transition-colors ${
                        active
                          ? "border-[#090909] bg-[#090909] text-[#FFFFFF]"
                          : "border-[#E5E5E5] bg-[#FFFFFF] text-[#888888] hover:text-[#090909]"
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5" strokeWidth={1.75} />
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Filename */}
            <div>
              <label htmlFor="export-filename" className="label-base">Filename</label>
              <input
                id="export-filename"
                type="text"
                value={customFilename}
                onChange={(e) => setCustomFilename(e.target.value)}
                placeholder={resolvedFilename.replace(/\.(pdf|docx)$/i, "")}
                className="input-base text-[12px]"
              />
              <p className="mt-1 truncate text-[11px] text-[#888888]">
                Saves as: <strong className="font-semibold text-[#090909]">{resolvedFilename}</strong>
              </p>
            </div>

            {/* Page & Orientation */}
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label htmlFor="export-pagesize" className="label-base">Page Size</label>
                <select
                  id="export-pagesize"
                  value={pageSize}
                  onChange={(e) => setPageSize(e.target.value)}
                  className="input-base text-[12px]"
                >
                  <option value="A4">A4 (210×297 mm)</option>
                  <option value="LETTER">US Letter (8.5×11 in)</option>
                  <option value="LEGAL">US Legal (8.5×14 in)</option>
                </select>
              </div>
              <div>
                <label htmlFor="export-orientation" className="label-base">Orientation</label>
                <select
                  id="export-orientation"
                  value={orientation}
                  onChange={(e) => setOrientation(e.target.value)}
                  className="input-base text-[12px]"
                >
                  <option value="portrait">Portrait</option>
                  <option value="landscape">Landscape</option>
                </select>
              </div>
            </div>

            {/* Margins */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label htmlFor="export-margin" className="label-base mb-0">Margins</label>
                <span className="text-[11px] text-[#888888]">{activeMarginPx}px</span>
              </div>
              <select
                id="export-margin"
                value={marginPreset}
                onChange={(e) => {
                  const val = e.target.value;
                  setMarginPreset(val);
                  if (val !== "custom") setCustomMarginPx(MARGIN_PRESETS[val].px);
                }}
                className="input-base text-[12px]"
              >
                <option value="narrow">Narrow (28px / 0.4 in)</option>
                <option value="normal">Normal (42px / 0.55 in)</option>
                <option value="wide">Wide (64px / 0.85 in)</option>
                <option value="custom">Custom</option>
              </select>
              {marginPreset === "custom" && (
                <input
                  type="range"
                  min={16}
                  max={88}
                  value={customMarginPx}
                  onChange={(e) => setCustomMarginPx(Number(e.target.value))}
                  className="w-full accent-[#090909]"
                />
              )}
            </div>

            {/* Typography */}
            <div className="space-y-2.5">
              <p className="label-base mb-0">Typography</p>
              <select
                value={fontFamily}
                onChange={(e) => setFontFamily(e.target.value)}
                aria-label="Font family"
                className="input-base text-[12px]"
              >
                {FONT_FAMILIES.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.label}
                  </option>
                ))}
              </select>
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <span className="block text-[10px] font-semibold text-[#888888]">Body (pt)</span>
                  <input
                    type="number"
                    min={8}
                    max={14}
                    step={0.5}
                    value={fontSize}
                    onChange={(e) => setFontSize(Number(e.target.value))}
                    className="input-base mt-0.5 py-1.5 text-[12px]"
                  />
                </div>
                <div>
                  <span className="block text-[10px] font-semibold text-[#888888]">Head (pt)</span>
                  <input
                    type="number"
                    min={10}
                    max={18}
                    step={0.5}
                    value={headingSize}
                    onChange={(e) => setHeadingSize(Number(e.target.value))}
                    className="input-base mt-0.5 py-1.5 text-[12px]"
                  />
                </div>
                <div>
                  <span className="block text-[10px] font-semibold text-[#888888]">Line H.</span>
                  <input
                    type="number"
                    min={1.15}
                    max={1.9}
                    step={0.05}
                    value={lineHeight}
                    onChange={(e) => setLineHeight(Number(e.target.value))}
                    className="input-base mt-0.5 py-1.5 text-[12px]"
                  />
                </div>
              </div>
            </div>

            {/* Colors */}
            <div className="grid grid-cols-2 gap-2.5">
              <label className="flex items-center justify-between rounded-[8px] border border-[#E5E5E5] bg-[#FFFFFF] px-2.5 py-1.5 text-[12px] font-medium text-[#090909]">
                <span>Background</span>
                <input
                  type="color"
                  value={pageBackground}
                  onChange={(e) => setPageBackground(e.target.value)}
                  className="h-5 w-6 cursor-pointer rounded border-0 bg-transparent p-0"
                />
              </label>
              <label className="flex items-center justify-between rounded-[8px] border border-[#E5E5E5] bg-[#FFFFFF] px-2.5 py-1.5 text-[12px] font-medium text-[#090909]">
                <span>Accent</span>
                <input
                  type="color"
                  value={accentColor}
                  onChange={(e) => setAccentColor(e.target.value)}
                  className="h-5 w-6 cursor-pointer rounded border-0 bg-transparent p-0"
                />
              </label>
            </div>

            {/* Additional Options */}
            <div className="space-y-2 border-t border-[#E5E5E5] pt-3 text-[12px]">
              <label className="flex cursor-pointer items-center gap-2 font-medium text-[#090909]">
                <input
                  type="checkbox"
                  checked={showPhoto}
                  onChange={(e) => setShowPhoto(e.target.checked)}
                  className="rounded border-[#C5C5C5] accent-[#090909]"
                />
                Include profile photo (when supported)
              </label>
              <label className="flex cursor-pointer items-center gap-2 font-medium text-[#090909]">
                <input
                  type="checkbox"
                  checked={showPageNumbers}
                  onChange={(e) => setShowPageNumbers(e.target.checked)}
                  className="rounded border-[#C5C5C5] accent-[#090909]"
                />
                Include page numbers
              </label>
              <label className="flex cursor-pointer items-center gap-2 font-medium text-[#090909]">
                <input
                  type="checkbox"
                  checked={showHeaderFooter}
                  onChange={(e) => setShowHeaderFooter(e.target.checked)}
                  className="rounded border-[#C5C5C5] accent-[#090909]"
                />
                Include header &amp; footer
              </label>
              {showHeaderFooter && (
                <div className="grid grid-cols-1 gap-2 pl-5 pt-1">
                  <input
                    type="text"
                    value={headerText}
                    onChange={(e) => setHeaderText(e.target.value)}
                    placeholder="Header text (e.g. Role / Title)"
                    className="input-base py-1.5 text-[11px]"
                  />
                  <input
                    type="text"
                    value={footerText}
                    onChange={(e) => setFooterText(e.target.value)}
                    placeholder="Footer text (e.g. Email / Portfolio)"
                    className="input-base py-1.5 text-[11px]"
                  />
                </div>
              )}
            </div>

            {/* Validation Messages */}
            {validation.errors.length > 0 && (
              <div className="space-y-1 rounded-[8px] border border-[#fecaca] bg-[#fef2f2] p-3 text-[11px] text-[#991b1b]">
                <div className="flex items-center gap-1.5 font-bold">
                  <AlertCircle className="h-3.5 w-3.5" />
                  Fix before exporting:
                </div>
                <ul className="list-disc space-y-0.5 pl-4">
                  {validation.errors.map((e, i) => <li key={i}>{e}</li>)}
                </ul>
              </div>
            )}
            {validation.warnings.length > 0 && (
              <div className="space-y-1 rounded-[8px] border border-[#fef08a] bg-[#fefce8] p-3 text-[11px] text-[#854d0e]">
                <div className="flex items-center gap-1.5 font-bold">
                  <AlertTriangle className="h-3.5 w-3.5" />
                  Export notes:
                </div>
                <ul className="list-disc space-y-0.5 pl-4">
                  {validation.warnings.map((w, i) => <li key={i}>{w}</li>)}
                </ul>
              </div>
            )}
            {exportError && (
              <div role="alert" className="rounded-[8px] border border-[#fecaca] bg-[#fef2f2] p-2.5 text-[11px] font-medium text-[#991b1b]">
                {exportError}
              </div>
            )}
          </div>

          {/* Right Live Export Preview */}
          <div className="flex min-w-0 flex-1 flex-col overflow-hidden bg-[#F0F0F2]">
            <div className="flex shrink-0 items-center justify-between border-b border-[#E5E5E5] bg-[#FFFFFF] px-4 py-2 text-[12px]">
              <span className="font-semibold text-[#090909]">
                Live Document Preview ({pageInfo.pageCount} page{pageInfo.pageCount === 1 ? "" : "s"})
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setZoom((z) => Math.max(0.35, Number((z - 0.08).toFixed(2))))}
                  className="btn-icon h-7 w-7"
                  aria-label="Zoom out"
                >
                  <ZoomOut className="h-3.5 w-3.5" />
                </button>
                <span className="w-10 text-center text-[11px] font-semibold text-[#888888]">
                  {Math.round(zoom * 100)}%
                </span>
                <button
                  type="button"
                  onClick={() => setZoom((z) => Math.min(1.1, Number((z + 0.08).toFixed(2))))}
                  className="btn-icon h-7 w-7"
                  aria-label="Zoom in"
                >
                  <ZoomIn className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setZoom(0.62)}
                  className="btn-icon h-7 w-7"
                  aria-label="Reset zoom"
                  title="Reset zoom"
                >
                  <RotateCcw className="h-3 w-3" />
                </button>
              </div>
            </div>

            <div className="thin-scroll flex-1 overflow-auto p-6">
              <div className="flex justify-center">
                <PaginatedResume
                  resume={previewResume}
                  zoom={zoom}
                  printRef={printRef}
                  exportOptions={exportOptions}
                  onPaginationChange={setPageInfo}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-t border-[#E5E5E5] bg-[#FFFFFF] px-5 py-3">
          <p className="text-[11px] text-[#888888]">
            {format === "PDF"
              ? "Selectable vector text PDF · select 'Save as PDF' in your print dialog."
              : "Editable Microsoft Word (.docx) generated locally in your browser."}
          </p>
          <div className="flex items-center gap-2">
            <button type="button" onClick={onClose} className="btn-secondary text-xs">
              Cancel
            </button>
            <button
              type="button"
              disabled={!validation.canExport || exporting}
              onClick={handleExport}
              className="btn-primary text-xs"
            >
              {exporting ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Download className="h-3.5 w-3.5" />}
              {exporting ? "Generating..." : `Download ${format}`}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default AdvancedExportModal;
