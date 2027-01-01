import React, { useRef, useState } from "react";
import { useFormik } from "formik";
import { useDispatch, useSelector } from "react-redux";
import {
  ClipboardCheck,
  Upload,
  FileText,
  Type,
  Loader2,
  Trash2,
  History,
  ShieldCheck,
  Eye,
  X,
  CheckCircle2,
} from "lucide-react";
import { Select } from "../components/forms/Select";
import { Input } from "../components/forms/Input";
import { Textarea } from "../components/forms/Textarea";
import { ConfirmDialog } from "../components/dialogs/Modal";
import { Badge, EmptyState } from "../components/common/UIPrimitives";
import { EvaluationReport } from "../components/ats/EvaluationReport";
import { useToast } from "../components/common/ToastProvider";
import { atsEvaluationSchema } from "../validations/resumeSchemas";
import { extractTextFromFile, extractTextFromSavedResume } from "../utils/resumeExtractor";
import { atsEvaluatorService } from "../services/atsEvaluatorService";
import { firestoreService } from "../services/firestoreService";
import { isBackendConfigured } from "../services/axiosInstance";
import {
  addEvaluation,
  deleteEvaluation,
  setActiveEvaluation,
  clearEvaluations,
} from "../features/ats/atsSlice";

const EXPERIENCE_LEVELS = [
  { value: "", label: "Auto-detect from timeline" },
  { value: "Fresher / Entry-Level (0–2 yrs)", label: "Fresher / Entry-Level (0–2 yrs)" },
  { value: "Mid-Level (2–5 yrs)", label: "Mid-Level (2–5 yrs)" },
  { value: "Senior (5–10 yrs)", label: "Senior (5–10 yrs)" },
  { value: "Lead / Director / Executive (10+ yrs)", label: "Lead / Director / Executive (10+ yrs)" },
];

export function ATSEvaluatorPage() {
  const dispatch = useDispatch();
  const { showToast } = useToast();
  const resumes = useSelector((state) => state.resume.resumes);
  const settings = useSelector((state) => state.settings);
  const authUser = useSelector((state) => state.auth.user);
  const { evaluations, activeEvaluationId } = useSelector((state) => state.ats);

  const [view, setView] = useState(evaluations.length ? "evaluate" : "evaluate");
  const [extracting, setExtracting] = useState(false);
  const [evaluating, setEvaluating] = useState(false);
  const [uploadError, setUploadError] = useState("");
  const [extractedFile, setExtractedFile] = useState(null);
  const [showPreviewText, setShowPreviewText] = useState(false);
  const [clearDialogOpen, setClearDialogOpen] = useState(false);
  const [deleteTargetId, setDeleteTargetId] = useState(null);
  const [dragActive, setDragActive] = useState(false);

  const fileInputRef = useRef(null);
  const jdRef = useRef(null);
  const backendActive = isBackendConfigured();

  const activeReport =
    evaluations.find((e) => e.id === activeEvaluationId) || evaluations[0] || null;

  const form = useFormik({
    initialValues: {
      sourceMode: resumes.length > 0 ? "saved" : "file",
      selectedResumeId: resumes[0]?.id || "",
      pastedText: "",
      targetRole: resumes[0]?.targetRole || "",
      experienceLevel: "",
      jobDescription: "",
    },
    validationSchema: atsEvaluationSchema,
    onSubmit: async (values) => {
      setUploadError("");
      let rawText = "";
      let structuredResume = null;
      let meta = {};

      if (values.sourceMode === "saved") {
        const resume = resumes.find((r) => r.id === values.selectedResumeId);
        if (!resume) {
          setUploadError("Please select a valid saved resume.");
          return;
        }
        rawText = extractTextFromSavedResume(resume);
        structuredResume = resume;
        meta = { fileName: resume.title, fileType: "saved" };
      } else if (values.sourceMode === "file") {
        if (!extractedFile?.text) {
          setUploadError("Please upload a PDF, DOCX, TXT, MD, or JSON resume file first.");
          return;
        }
        rawText = extractedFile.text;
        structuredResume = extractedFile.structuredResume || null;
        meta = {
          fileName: extractedFile.fileName,
          fileType: extractedFile.fileType,
          pageCount: extractedFile.pageCount,
        };
      } else {
        rawText = values.pastedText.trim();
        meta = { fileName: values.targetRole ? `${values.targetRole} Resume` : "Pasted Resume", fileType: "paste" };
      }

      setEvaluating(true);
      try {
        const report = await atsEvaluatorService.evaluateResume({
          rawText,
          structuredResume,
          meta,
          targetRole: values.targetRole,
          experienceLevel: values.experienceLevel,
          jobDescription: values.jobDescription,
          endpoint: settings.aiEndpoint,
        });
        dispatch(addEvaluation(report));
        if (authUser?.uid && firestoreService.isConfigured()) {
          firestoreService.saveAtsEvaluation(authUser.uid, report).catch(() => {
            // Keep persisted locally even if cloud write fails transiently
          });
        }
        showToast({ message: `Evaluation complete: ${report.overallScore}/100 ATS score`, type: "success" });
        setView("report");
      } catch (err) {
        setUploadError(err?.message || "Evaluation failed. Please verify the resume content and try again.");
      } finally {
        setEvaluating(false);
      }
    },
  });

  const handleFilePicked = async (file) => {
    if (!file) return;
    setUploadError("");
    setExtracting(true);
    try {
      const result = await extractTextFromFile(file);
      setExtractedFile(result);
      form.setFieldValue("sourceMode", "file");
      showToast({
        message: `Extracted ${result.text.split(/\s+/).length} words from "${result.fileName}"`,
        type: "success",
      });
    } catch (err) {
      setExtractedFile(null);
      setUploadError(err?.message || "Could not extract text from the uploaded file.");
    } finally {
      setExtracting(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragActive(false);
    const file = e.dataTransfer.files?.[0];
    if (file) handleFilePicked(file);
  };

  const handleDeleteEvaluation = async (id) => {
    dispatch(deleteEvaluation(id));
    if (authUser?.uid && firestoreService.isConfigured()) {
      firestoreService.deleteAtsEvaluation(authUser.uid, id).catch(() => {});
    }
    showToast({ message: "Removed evaluation from history", type: "info" });
  };

  const handleFocusJobDescription = () => {
    setView("evaluate");
    setTimeout(() => jdRef.current?.focus(), 120);
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#888888]">
            Chozhix-Craft · Senior HR Director Assessment
          </p>
          <h1 className="heading-page mt-1">Elite ATS Resume Evaluator</h1>
          <p className="mt-1 max-w-2xl text-[14px] text-[#888888]">
            Evidence-based 100-point ATS scoring, critical recruiter review, verification flags, and job-specific matching — zero inflated scores or fabricated qualifications.
          </p>
        </div>
        <Badge variant={backendActive ? "green" : "neutral"}>
          <ShieldCheck className="h-3.5 w-3.5" strokeWidth={1.75} />
          {backendActive ? "AI Backend + Evidence Rubric" : "Deterministic Expert Engine"}
        </Badge>
      </div>

      {/* Top Mode Switch */}
      <div className="flex flex-wrap items-center gap-2 border-b border-[#E5E5E5] pb-3">
        {[
          { id: "evaluate", label: "New Evaluation", icon: ClipboardCheck },
          { id: "report", label: "Active Report", icon: FileText, disabled: !activeReport },
          { id: "history", label: `Analysis History (${evaluations.length})`, icon: History },
        ].map((tab) => {
          const Icon = tab.icon;
          const active = view === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              disabled={tab.disabled}
              onClick={() => setView(tab.id)}
              className={`inline-flex items-center gap-1.5 rounded-[8px] px-3.5 py-2 text-[13px] font-semibold transition-colors duration-[180ms] disabled:cursor-not-allowed disabled:opacity-40 ${
                active
                  ? "bg-[#090909] text-[#FFFFFF]"
                  : "border border-[#E5E5E5] bg-[#FFFFFF] text-[#888888] hover:bg-[#F4F4F7] hover:text-[#090909]"
              }`}
            >
              <Icon className="h-4 w-4" strokeWidth={1.75} />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* VIEW: New Evaluation Form */}
      {view === "evaluate" && (
        <form onSubmit={form.handleSubmit} className="grid grid-cols-1 gap-6 lg:grid-cols-12" noValidate>
          <div className="space-y-5 lg:col-span-7">
            <div className="panel space-y-4 p-5">
              <h2 className="text-[15px] font-bold text-[#090909]">1. Resume Source</h2>

              {/* Source selector */}
              <div className="grid grid-cols-3 gap-2">
                {[
                  { id: "saved", label: "Saved Resume", icon: FileText },
                  { id: "file", label: "Upload File", icon: Upload },
                  { id: "paste", label: "Paste Text", icon: Type },
                ].map((opt) => {
                  const Icon = opt.icon;
                  const active = form.values.sourceMode === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => {
                        form.setFieldValue("sourceMode", opt.id);
                        setUploadError("");
                      }}
                      className={`flex items-center justify-center gap-1.5 rounded-[8px] border px-2 py-2.5 text-[12px] font-semibold transition-colors duration-[180ms] ${
                        active
                          ? "border-[#090909] bg-[#090909] text-[#FFFFFF]"
                          : "border-[#E5E5E5] bg-[#FDFDFD] text-[#888888] hover:border-[#C5C5C5] hover:text-[#090909]"
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} />
                      <span className="truncate">{opt.label}</span>
                    </button>
                  );
                })}
              </div>

              {form.values.sourceMode === "saved" && (
                resumes.length > 0 ? (
                  <Select
                    label="Choose Resume from Workspace"
                    name="selectedResumeId"
                    value={form.values.selectedResumeId}
                    onChange={(e) => {
                      const id = e.target.value;
                      form.setFieldValue("selectedResumeId", id);
                      const chosen = resumes.find((r) => r.id === id);
                      if (chosen?.targetRole && !form.values.targetRole) {
                        form.setFieldValue("targetRole", chosen.targetRole);
                      }
                    }}
                    options={resumes.map((r) => ({ value: r.id, label: r.title }))}
                    error={form.touched.selectedResumeId && form.errors.selectedResumeId}
                    required
                  />
                ) : (
                  <div className="rounded-[8px] border border-dashed border-[#C5C5C5] bg-[#FBFBFB] p-4 text-[12px] text-[#888888]">
                    No saved resumes in your workspace yet. Switch to <strong className="text-[#090909]">Upload File</strong> or <strong className="text-[#090909]">Paste Text</strong>.
                  </div>
                )
              )}

              {form.values.sourceMode === "file" && (
                <div className="space-y-3">
                  <div
                    onDragOver={(e) => {
                      e.preventDefault();
                      setDragActive(true);
                    }}
                    onDragLeave={() => setDragActive(false)}
                    onDrop={handleDrop}
                    className={`relative flex flex-col items-center justify-center overflow-hidden rounded-[10px] border border-dashed px-6 py-8 text-center transition-colors duration-[180ms] ${
                      dragActive
                        ? "border-[#090909] bg-[#F4F4F7]"
                        : "border-[#C5C5C5] bg-[#FDFDFD] hover:border-[#888888]"
                    }`}
                  >
                    {extracting ? (
                      <Loader2 className="mb-2.5 h-7 w-7 animate-spin text-[#090909]" strokeWidth={1.75} />
                    ) : (
                      <Upload className="mb-2.5 h-7 w-7 text-[#888888]" strokeWidth={1.75} />
                    )}
                    <p className="text-[13px] font-semibold text-[#090909]">
                      {extracting ? "Extracting selectable text..." : "Drop your resume file here"}
                    </p>
                    <p className="mt-1 text-[11px] text-[#888888]">
                      Supports PDF, DOCX, TXT, MD, or Chozhix-Craft JSON (max 10 MB)
                    </p>
                    <button
                      type="button"
                      disabled={extracting}
                      onClick={() => fileInputRef.current?.click()}
                      className="btn-secondary mt-3.5 text-xs"
                    >
                      Browse File
                    </button>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept=".pdf,.docx,.txt,.md,.json,application/pdf,application/json,text/plain"
                      className="sr-only"
                      onChange={(e) => handleFilePicked(e.target.files?.[0])}
                    />
                  </div>

                  {extractedFile && (
                    <div className="flex flex-wrap items-center justify-between gap-2 rounded-[8px] border border-[#bbf7d0] bg-[#f0fdf4] px-3 py-2.5 text-[12px] text-[#166534]">
                      <div className="flex min-w-0 items-center gap-2">
                        <CheckCircle2 className="h-4 w-4 shrink-0" strokeWidth={1.75} />
                        <span className="truncate font-semibold">{extractedFile.fileName}</span>
                        <span className="text-[11px] opacity-80">
                          ({extractedFile.text.split(/\s+/).length} words · {extractedFile.pageCount} pg)
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setShowPreviewText((v) => !v)}
                          className="inline-flex items-center gap-1 rounded border border-[#bbf7d0] bg-white px-2 py-0.5 text-[11px] font-semibold text-[#166534]"
                        >
                          <Eye className="h-3 w-3" />
                          {showPreviewText ? "Hide Text" : "Inspect Extracted"}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setExtractedFile(null);
                            setShowPreviewText(false);
                          }}
                          className="rounded p-0.5 hover:bg-white/60"
                          aria-label="Remove uploaded file"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  )}

                  {showPreviewText && extractedFile && (
                    <pre className="max-h-48 overflow-y-auto whitespace-pre-wrap rounded-[8px] border border-[#E5E5E5] bg-[#F5F6F8] p-3 font-mono text-[11px] leading-relaxed text-[#090909]">
                      {extractedFile.text}
                    </pre>
                  )}
                </div>
              )}

              {form.values.sourceMode === "paste" && (
                <Textarea
                  label="Paste Resume Text"
                  name="pastedText"
                  rows={9}
                  value={form.values.pastedText}
                  onChange={form.handleChange}
                  onBlur={form.handleBlur}
                  error={form.touched.pastedText && form.errors.pastedText}
                  placeholder="Paste the complete plain text of the resume (header, summary, experience, skills, education, projects)..."
                  showCount
                  required
                />
              )}
            </div>

            <div className="panel space-y-4 p-5">
              <h2 className="text-[15px] font-bold text-[#090909]">2. Role Context &amp; Job Description (Recommended)</h2>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <Input
                  label="Target Role (optional)"
                  name="targetRole"
                  value={form.values.targetRole}
                  onChange={form.handleChange}
                  placeholder="e.g. Senior Backend Engineer"
                />
                <Select
                  label="Experience Level"
                  name="experienceLevel"
                  value={form.values.experienceLevel}
                  onChange={form.handleChange}
                  options={EXPERIENCE_LEVELS}
                />
              </div>
              <Textarea
                ref={jdRef}
                label="Job Description (for job-specific requirement matching)"
                name="jobDescription"
                rows={6}
                value={form.values.jobDescription}
                onChange={form.handleChange}
                onBlur={form.handleBlur}
                error={form.touched.jobDescription && form.errors.jobDescription}
                placeholder="Paste the full job posting (mandatory & preferred requirements, skills, years of experience) to evaluate exact role fit..."
                showCount
              />
            </div>

            {uploadError && (
              <div role="alert" className="rounded-[8px] border border-[#fecaca] bg-[#fef2f2] px-3.5 py-2.5 text-[12px] font-medium text-[#991b1b]">
                {uploadError}
              </div>
            )}

            <button
              type="submit"
              disabled={evaluating || extracting}
              className="btn-primary w-full py-2.5 text-[13px]"
            >
              {evaluating ? <Loader2 className="h-4 w-4 animate-spin" /> : <ClipboardCheck className="h-4 w-4" />}
              <span>{evaluating ? "Conducting Senior Recruiter Assessment..." : "Run Elite ATS & Recruiter Evaluation"}</span>
            </button>
          </div>

          {/* Right Rubric Summary Sidebar */}
          <div className="space-y-4 lg:col-span-5">
            <div className="panel p-5">
              <h3 className="text-[14px] font-bold text-[#090909]">100-Point Evaluation Rubric</h3>
              <p className="mt-1 text-[12px] text-[#888888]">
                Every category is scored strictly from extracted verbatim evidence — never inflated or estimated without backing.
              </p>
              <ul className="mt-4 divide-y divide-[#F0F0F2] text-[13px]">
                {[
                  ["Keyword optimization", "20 pts"],
                  ["Skills & competency relevance", "20 pts"],
                  ["Work experience relevance", "20 pts"],
                  ["Professional achievements", "15 pts"],
                  ["Resume structure & formatting", "10 pts"],
                  ["Education & certifications", "10 pts"],
                  ["Grammar & readability", "5 pts"],
                ].map(([label, pts]) => (
                  <li key={label} className="flex items-center justify-between py-2">
                    <span className="font-medium text-[#090909]">{label}</span>
                    <span className="font-bold text-[#888888]">{pts}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="panel space-y-2.5 p-5 text-[12px] leading-relaxed text-[#888888]">
              <h3 className="text-[13px] font-bold text-[#090909]">Evaluation Standards</h3>
              <p>• Separates ATS compatibility from candidate presentation quality.</p>
              <p>• Evaluates employment gaps and career changes neutrally in context.</p>
              <p>• Flags unverified claims strictly as neutral verification points.</p>
              <p>• Never evaluates age, gender, ethnicity, religion, or disability.</p>
              <p>• Preserves factual history — never suggests inventing skills or metrics.</p>
            </div>
          </div>
        </form>
      )}

      {/* VIEW: Active Report */}
      {view === "report" && (
        activeReport ? (
          <EvaluationReport report={activeReport} onAddJobDescription={handleFocusJobDescription} />
        ) : (
          <EmptyState
            icon={ClipboardCheck}
            title="No evaluation report selected"
            description="Run a new ATS evaluation or open a previous report from Analysis History."
            action={
              <button type="button" onClick={() => setView("evaluate")} className="btn-primary text-xs">
                Start Evaluation
              </button>
            }
          />
        )
      )}

      {/* VIEW: Analysis History */}
      {view === "history" && (
        <div className="space-y-4">
          {evaluations.length > 0 && (
            <div className="flex items-center justify-between">
              <p className="text-[12px] text-[#888888]">
                Saved locally in your browser{authUser ? " and synced to your Chozhix-Craft cloud account" : ""}.
              </p>
              <button
                type="button"
                onClick={() => setClearDialogOpen(true)}
                className="btn-secondary text-xs text-[#991b1b] hover:bg-[#fef2f2]"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Clear History
              </button>
            </div>
          )}

          {evaluations.length === 0 ? (
            <EmptyState
              icon={History}
              title="No past evaluations yet"
              description="Completed resume assessments are saved automatically so you can track improvements over time."
              action={
                <button type="button" onClick={() => setView("evaluate")} className="btn-primary text-xs">
                  Evaluate Your First Resume
                </button>
              }
            />
          ) : (
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              {evaluations.map((ev) => (
                <div
                  key={ev.id}
                  className="panel flex flex-col justify-between gap-3 p-4 transition-colors duration-[180ms] hover:border-[#C5C5C5]"
                >
                  <div className="space-y-1.5">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="truncate text-[14px] font-bold text-[#090909]">{ev.resumeTitle}</h3>
                      <span className="shrink-0 rounded-[6px] bg-[#090909] px-2 py-0.5 text-[12px] font-bold text-[#FFFFFF]">
                        {ev.overallScore}/100
                      </span>
                    </div>
                    <p className="text-[11px] text-[#888888]">
                      {new Date(ev.evaluatedAt).toLocaleString()}
                      {ev.targetRole ? ` · ${ev.targetRole}` : ""}
                    </p>
                    <div className="flex flex-wrap gap-1.5 pt-0.5">
                      <Badge variant="neutral">{ev.shortlistStatus}</Badge>
                      {ev.jobMatchScore !== null && ev.jobMatchScore !== undefined && (
                        <Badge variant="neutral">JD Match {ev.jobMatchScore}%</Badge>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 border-t border-[#F0F0F2] pt-2.5">
                    <button
                      type="button"
                      onClick={() => {
                        dispatch(setActiveEvaluation(ev.id));
                        setView("report");
                      }}
                      className="btn-primary flex-1 text-xs"
                    >
                      Open Report
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTargetId(ev.id)}
                      className="btn-icon text-[#991b1b] hover:bg-[#fef2f2]"
                      aria-label="Delete evaluation"
                      title="Delete evaluation"
                    >
                      <Trash2 className="h-4 w-4" strokeWidth={1.75} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTargetId)}
        onClose={() => setDeleteTargetId(null)}
        title="Delete evaluation report?"
        message="This removes the selected report from your analysis history."
        confirmLabel="Delete"
        onConfirm={() => {
          if (deleteTargetId) handleDeleteEvaluation(deleteTargetId);
          setDeleteTargetId(null);
        }}
      />

      <ConfirmDialog
        open={clearDialogOpen}
        onClose={() => setClearDialogOpen(false)}
        title="Clear all evaluation history?"
        message="All locally stored ATS evaluation reports will be removed. Your resumes will not be affected."
        confirmLabel="Clear All"
        onConfirm={() => {
          dispatch(clearEvaluations());
          showToast({ message: "Cleared local evaluation history", type: "info" });
        }}
      />
    </div>
  );
}

export default ATSEvaluatorPage;
