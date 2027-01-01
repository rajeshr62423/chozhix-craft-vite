import React, { useEffect, useMemo, useRef, useState } from "react";
import { useFormik } from "formik";
import { useDispatch, useSelector } from "react-redux";
import { useReactToPrint } from "react-to-print";
import { Plus, Trash2, Copy, Download, Printer, Mail, Loader2 } from "lucide-react";
import {
  createCoverLetter,
  deleteCoverLetter,
  duplicateCoverLetter,
  setActiveCoverLetter,
  updateCoverLetter,
} from "../features/coverLetter/coverLetterSlice";
import { COVER_LETTER_TEMPLATES } from "../constants";
import { coverLetterSchema } from "../validations/resumeSchemas";
import { formatFullDate, formatRelativeTime } from "../utils/dateUtils";
import { Input } from "../components/forms/Input";
import { Textarea } from "../components/forms/Textarea";
import { Select } from "../components/forms/Select";
import { FormActions } from "../components/forms/FormActions";
import { EmptyState, TooltipButton } from "../components/common/UIPrimitives";
import { ConfirmDialog } from "../components/dialogs/Modal";
import { useToast } from "../components/common/ToastProvider";

function CoverLetterPreview({ letter }) {
  if (!letter) return null;
  const paragraphs = (letter.body || "")
    .split(/\r?\n\r?\n/)
    .map((p) => p.trim())
    .filter(Boolean);
  const accent = letter.accentColor || "#1d4ed8";

  return (
    <article
      className="resume-sheet shadow-sheet mx-auto"
      style={{
        width: "794px",
        minHeight: "1123px",
        padding: "56px",
        fontFamily: letter.templateId === "classic" ? "'Source Serif 4', Georgia, serif" : "'Quicksand', sans-serif",
        fontSize: "13.5px",
        lineHeight: 1.65,
        color: "#0f172a",
      }}
    >
      {/* Header variants */}
      {letter.templateId === "modern" && (
        <div style={{ borderLeft: `4px solid ${accent}`, paddingLeft: 16, marginBottom: 28 }}>
          <h1 style={{ fontSize: 28, fontWeight: 700, letterSpacing: "-0.02em", lineHeight: 1.15 }}>
            {letter.senderName || "Your Name"}
          </h1>
          {letter.senderTitle && <div style={{ color: accent, fontWeight: 500, marginTop: 2 }}>{letter.senderTitle}</div>}
          <div style={{ marginTop: 8, fontSize: 12, color: "#475569", display: "flex", flexWrap: "wrap", gap: "2px 14px" }}>
            {letter.senderEmail && <span>{letter.senderEmail}</span>}
            {letter.senderPhone && <span>{letter.senderPhone}</span>}
            {letter.senderLocation && <span>{letter.senderLocation}</span>}
          </div>
        </div>
      )}

      {letter.templateId === "classic" && (
        <div style={{ textAlign: "center", borderBottom: "1.5px solid #0f172a", paddingBottom: 14, marginBottom: 28 }}>
          <h1 style={{ fontSize: 26, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.06em" }}>
            {letter.senderName || "Your Name"}
          </h1>
          <div style={{ marginTop: 4, fontSize: 12, color: "#475569" }}>
            {[letter.senderLocation, letter.senderPhone, letter.senderEmail].filter(Boolean).join("  |  ")}
          </div>
        </div>
      )}

      {letter.templateId === "minimal" && (
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", borderBottom: "1px solid #e2e8f0", paddingBottom: 14, marginBottom: 32 }}>
          <div>
            <h1 style={{ fontSize: 24, fontWeight: 600, letterSpacing: "-0.02em" }}>{letter.senderName || "Your Name"}</h1>
            {letter.senderTitle && <div style={{ color: "#64748b", fontSize: 13 }}>{letter.senderTitle}</div>}
          </div>
          <div style={{ textAlign: "right", fontSize: 12, color: "#64748b", lineHeight: 1.5 }}>
            {letter.senderEmail && <div>{letter.senderEmail}</div>}
            {letter.senderPhone && <div>{letter.senderPhone}</div>}
            {letter.senderLocation && <div>{letter.senderLocation}</div>}
          </div>
        </div>
      )}

      <div style={{ marginBottom: 22, color: "#475569", fontSize: 13 }}>{formatFullDate(letter.date)}</div>

      <div style={{ marginBottom: 24, lineHeight: 1.5 }}>
        {letter.recipientName && <div style={{ fontWeight: 600 }}>{letter.recipientName}</div>}
        {letter.recipientTitle && <div>{letter.recipientTitle}</div>}
        {letter.companyName && <div style={{ fontWeight: 600 }}>{letter.companyName}</div>}
        {letter.companyAddress && <div style={{ color: "#475569" }}>{letter.companyAddress}</div>}
      </div>

      {letter.jobTitle && (
        <div style={{ marginBottom: 20, fontWeight: 600, color: letter.templateId === "modern" ? accent : "#0f172a" }}>
          Re: Application for {letter.jobTitle}
        </div>
      )}

      <p style={{ marginBottom: 16 }}>{letter.salutation || "Dear Hiring Manager,"}</p>

      <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
        {paragraphs.map((p, idx) => (
          <p key={idx} style={{ whiteSpace: "pre-line" }}>
            {p}
          </p>
        ))}
      </div>

      <div style={{ marginTop: 32 }}>
        <p>{letter.closing || "Sincerely,"}</p>
        <p style={{ marginTop: 28, fontWeight: 600 }}>{letter.senderName || "Your Name"}</p>
      </div>
    </article>
  );
}

export function CoverLetterPage() {
  const dispatch = useDispatch();
  const { showToast } = useToast();
  const { items, activeId } = useSelector((state) => state.coverLetter);
  const resumes = useSelector((state) => state.resume.resumes);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [isExporting, setIsExporting] = useState(false);
  const [previewWidth, setPreviewWidth] = useState(440);
  const previewContainerRef = useRef(null);
  const printRef = useRef(null);

  useEffect(() => {
    const el = previewContainerRef.current;
    if (!el) return;
    const updateSize = () => {
      const available = Math.max(240, el.clientWidth - 32);
      setPreviewWidth(Math.min(540, available));
    };
    updateSize();
    const ro = new ResizeObserver(updateSize);
    ro.observe(el);
    return () => ro.disconnect();
  }, [activeId, items.length]);

  const previewScale = previewWidth / 794;
  const previewHeight = Math.round(1123 * previewScale);

  const activeLetter = useMemo(() => items.find((i) => i.id === activeId) || items[0] || null, [items, activeId]);

  const form = useFormik({
    enableReinitialize: true,
    initialValues: {
      title: activeLetter?.title || "",
      templateId: activeLetter?.templateId || "modern",
      accentColor: activeLetter?.accentColor || "#1d4ed8",
      senderName: activeLetter?.senderName || "",
      senderTitle: activeLetter?.senderTitle || "",
      senderEmail: activeLetter?.senderEmail || "",
      senderPhone: activeLetter?.senderPhone || "",
      senderLocation: activeLetter?.senderLocation || "",
      date: activeLetter?.date || new Date().toISOString().slice(0, 10),
      recipientName: activeLetter?.recipientName || "",
      recipientTitle: activeLetter?.recipientTitle || "",
      companyName: activeLetter?.companyName || "",
      companyAddress: activeLetter?.companyAddress || "",
      jobTitle: activeLetter?.jobTitle || "",
      salutation: activeLetter?.salutation || "",
      body: activeLetter?.body || "",
      closing: activeLetter?.closing || "Sincerely,",
    },
    validationSchema: coverLetterSchema,
    onSubmit: (values) => {
      if (!activeLetter) return;
      dispatch(updateCoverLetter({ id: activeLetter.id, changes: values }));
      showToast({ message: "Cover letter saved", type: "success" });
    },
  });

  const handlePrint = useReactToPrint({
    contentRef: printRef,
    documentTitle: activeLetter?.title || "Cover Letter",
    pageStyle: `@page { size: A4 portrait; margin: 0; }`,
    onBeforePrint: () => {
      setIsExporting(true);
      return Promise.resolve();
    },
    onAfterPrint: () => setIsExporting(false),
    onPrintError: () => {
      setIsExporting(false);
      showToast({ message: "PDF export failed.", type: "error" });
    },
  });

  const handleImportFromResume = (resumeId) => {
    const r = resumes.find((res) => res.id === resumeId);
    if (!r) return;
    form.setFieldValue("senderName", r.personal?.fullName || "");
    form.setFieldValue("senderTitle", r.personal?.title || "");
    form.setFieldValue("senderEmail", r.personal?.email || "");
    form.setFieldValue("senderPhone", r.personal?.phone || "");
    form.setFieldValue("senderLocation", r.personal?.location || "");
    showToast({ message: `Imported contact info from "${r.title}"`, type: "success" });
  };

  const previewData = activeLetter ? { ...activeLetter, ...form.values } : null;

  return (
    <div className="mx-auto max-w-[1400px] space-y-5">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[#090909]">Cover Letter Builder</h1>
          <p className="text-sm text-[#888888]">Draft tailored cover letters with live formatting and PDF export.</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              dispatch(createCoverLetter({ title: `Cover Letter ${items.length + 1}`, sourceResume: resumes[0] }));
              showToast({ message: "New cover letter created", type: "success" });
            }}
            className="btn-primary"
          >
            <Plus className="h-4 w-4" />
            New Cover Letter
          </button>
          {activeLetter && (
            <button type="button" onClick={handlePrint} disabled={isExporting} className="btn-secondary">
              {isExporting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
              Export PDF
            </button>
          )}
        </div>
      </div>

      {items.length === 0 ? (
        <EmptyState
          icon={Mail}
          title="No cover letters yet"
          description="Create a cover letter linked to your resume contact details."
          action={
            <button
              type="button"
              className="btn-primary"
              onClick={() => dispatch(createCoverLetter({ title: "New Cover Letter", sourceResume: resumes[0] }))}
            >
              <Plus className="h-4 w-4" />
              Create Cover Letter
            </button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
          {/* Drafts list */}
          <div className="space-y-2 xl:col-span-2">
            <h2 className="text-xs font-semibold uppercase tracking-wide text-[#888888]">Drafts ({items.length})</h2>
            <div className="space-y-1.5">
              {items.map((item) => {
                const selected = item.id === activeLetter?.id;
                return (
                  <div
                    key={item.id}
                    className={`rounded-[8px] border p-2.5 transition-colors ${
                      selected ? "border-[#090909] bg-[#090909] text-white" : "border-[#E5E5E5] bg-white hover:bg-[#F5F6F8]"
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => dispatch(setActiveCoverLetter(item.id))}
                      className="w-full text-left"
                    >
                      <p className="truncate text-xs font-semibold">{item.title}</p>
                      <p className={`mt-0.5 truncate text-[11px] ${selected ? "text-[#C5C5C5]" : "text-[#888888]"}`}>
                        {item.companyName || "No company"} · {formatRelativeTime(item.updatedAt)}
                      </p>
                    </button>
                    <div className="mt-2 flex items-center justify-end gap-1">
                      <TooltipButton
                        label="Duplicate"
                        className={`rounded p-1 ${selected ? "text-[#C5C5C5] hover:bg-[#1f1f1f] hover:text-white" : "text-[#BCBCBC] hover:bg-[#F0F0F2] hover:text-[#090909]"}`}
                        onClick={() => dispatch(duplicateCoverLetter(item.id))}
                      >
                        <Copy className="h-3 w-3" />
                      </TooltipButton>
                      <TooltipButton
                        label="Delete"
                        className={`rounded p-1 ${selected ? "text-[#C5C5C5] hover:bg-red-900/50 hover:text-red-300" : "text-[#BCBCBC] hover:bg-[#fef2f2] hover:text-[#991b1b]"}`}
                        onClick={() => setDeleteTarget(item)}
                      >
                        <Trash2 className="h-3 w-3" />
                      </TooltipButton>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Form editor */}
          <form onSubmit={form.handleSubmit} className="panel space-y-4 p-4 xl:col-span-5" noValidate>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Input label="Draft Title" name="title" value={form.values.title} onChange={form.handleChange} onBlur={form.handleBlur} error={form.touched.title && form.errors.title} required />
              <Select
                label="Template"
                name="templateId"
                value={form.values.templateId}
                onChange={form.handleChange}
                options={COVER_LETTER_TEMPLATES.map((t) => ({ value: t.id, label: t.name }))}
              />
            </div>

            {resumes.length > 0 && (
              <div className="flex items-center justify-between gap-2 rounded-[8px] border border-[#E5E5E5] bg-[#F5F6F8] px-3 py-2 text-xs">
                <span className="text-[#888888]">Autofill contact info from resume:</span>
                <select
                  defaultValue=""
                  onChange={(e) => {
                    if (e.target.value) handleImportFromResume(e.target.value);
                  }}
                  className="rounded border border-[#C5C5C5] bg-white px-2 py-1 text-xs"
                >
                  <option value="">Choose resume...</option>
                  {resumes.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.title}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="border-t border-[#E5E5E5] pt-3">
              <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-[#888888]">Sender Details</p>
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                <Input label="Full Name" name="senderName" value={form.values.senderName} onChange={form.handleChange} onBlur={form.handleBlur} error={form.touched.senderName && form.errors.senderName} required />
                <Input label="Title" name="senderTitle" value={form.values.senderTitle} onChange={form.handleChange} />
                <Input label="Email" name="senderEmail" value={form.values.senderEmail} onChange={form.handleChange} onBlur={form.handleBlur} error={form.touched.senderEmail && form.errors.senderEmail} required />
                <Input label="Phone" name="senderPhone" value={form.values.senderPhone} onChange={form.handleChange} />
                <Input label="Location" name="senderLocation" value={form.values.senderLocation} onChange={form.handleChange} />
                <Input label="Date" name="date" type="date" value={form.values.date} onChange={form.handleChange} error={form.touched.date && form.errors.date} required />
              </div>
            </div>

            <div className="border-t border-[#E5E5E5] pt-3">
              <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-[#888888]">Recipient & Role</p>
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                <Input label="Company Name" name="companyName" value={form.values.companyName} onChange={form.handleChange} onBlur={form.handleBlur} error={form.touched.companyName && form.errors.companyName} required />
                <Input label="Job Title" name="jobTitle" value={form.values.jobTitle} onChange={form.handleChange} onBlur={form.handleBlur} error={form.touched.jobTitle && form.errors.jobTitle} required />
                <Input label="Recipient Name" name="recipientName" value={form.values.recipientName} onChange={form.handleChange} />
                <Input label="Recipient Title" name="recipientTitle" value={form.values.recipientTitle} onChange={form.handleChange} />
                <Input label="Company Address" name="companyAddress" value={form.values.companyAddress} onChange={form.handleChange} className="sm:col-span-2" />
              </div>
            </div>

            <div className="border-t border-[#E5E5E5] pt-3 space-y-2.5">
              <Input label="Salutation" name="salutation" value={form.values.salutation} onChange={form.handleChange} placeholder="Dear Hiring Manager," />
              <Textarea
                label="Letter Body"
                name="body"
                rows={9}
                value={form.values.body}
                onChange={form.handleChange}
                onBlur={form.handleBlur}
                error={form.touched.body && form.errors.body}
                helperText="Separate paragraphs with a blank line."
                showCount
                required
              />
              <div className="grid grid-cols-2 gap-2.5">
                <Input label="Closing" name="closing" value={form.values.closing} onChange={form.handleChange} />
                <div>
                  <label className="label-base" htmlFor="cl-accent">Accent Color</label>
                  <input
                    id="cl-accent"
                    type="color"
                    name="accentColor"
                    value={form.values.accentColor}
                    onChange={form.handleChange}
                    className="h-9 w-full cursor-pointer rounded-[8px] border border-[#C5C5C5] bg-white p-1"
                  />
                </div>
              </div>
            </div>

            <FormActions
              submitLabel="Save Draft"
              extraLeft={
                <button type="button" onClick={handlePrint} className="btn-secondary text-xs">
                  <Printer className="h-3.5 w-3.5" />
                  Print
                </button>
              }
            />
          </form>

          {/* Live scaled preview */}
          <div className="xl:col-span-5">
            <div className="panel overflow-hidden">
              <div className="flex items-center justify-between border-b border-[#E5E5E5] bg-white px-4 py-2 text-xs text-[#888888]">
                <span className="font-medium text-[#090909]">Live A4 Preview</span>
                <span>{COVER_LETTER_TEMPLATES.find((t) => t.id === form.values.templateId)?.name}</span>
              </div>
              <div ref={previewContainerRef} className="overflow-auto bg-[#F4F4F7] p-4 thin-scroll">
                <div style={{ width: `${previewWidth}px`, height: `${previewHeight}px`, margin: "0 auto" }}>
                  <div style={{ transform: `scale(${previewScale})`, transformOrigin: "top left", width: "794px" }}>
                    <CoverLetterPreview letter={previewData} />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Hidden real-size print ref */}
      {previewData && (
        <div className="fixed -left-[12000px] top-0" aria-hidden="true">
          <div ref={printRef}>
            <CoverLetterPreview letter={previewData} />
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title="Delete cover letter?"
        message={`Permanently delete "${deleteTarget?.title}"?`}
        confirmLabel="Delete"
        onConfirm={() => {
          dispatch(deleteCoverLetter(deleteTarget.id));
          showToast({ message: "Cover letter deleted", type: "info" });
        }}
      />
    </div>
  );
}

export default CoverLetterPage;
