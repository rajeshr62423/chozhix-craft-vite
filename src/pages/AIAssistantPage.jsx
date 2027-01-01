import React, { useState } from "react";
import { useFormik } from "formik";
import { useDispatch, useSelector } from "react-redux";
import { Link, useLocation } from "react-router-dom";
import { Sparkles, Copy, Check, Loader2, ArrowRight, ShieldCheck, Info, ClipboardCheck } from "lucide-react";
import { Select } from "../components/forms/Select";
import { Input } from "../components/forms/Input";
import { Textarea } from "../components/forms/Textarea";
import { aiPromptSchema } from "../validations/resumeSchemas";
import { aiService } from "../services/aiService";
import { isBackendConfigured } from "../services/axiosInstance";
import { updateSummary } from "../features/resume/resumeSlice";
import { useToast } from "../components/common/ToastProvider";

const AI_TASKS = [
  { value: "improve-summary", label: "Improve professional summary" },
  { value: "rewrite-experience", label: "Rewrite work experience bullets" },
  { value: "improve-project", label: "Improve project description" },
  { value: "action-verbs", label: "Suggest stronger action verbs" },
  { value: "grammar", label: "Improve grammar & clarity" },
  { value: "professional-tone", label: "Make phrasing more professional" },
  { value: "suggest-skills", label: "Suggest relevant skill keywords" },
  { value: "readability", label: "Analyze readability & length" },
];

export function AIAssistantPage() {
  const dispatch = useDispatch();
  const location = useLocation();
  const { showToast } = useToast();
  const resumes = useSelector((state) => state.resume.resumes);
  const settings = useSelector((state) => state.settings);

  const [selectedResumeId, setSelectedResumeId] = useState(resumes[0]?.id || "");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [result, setResult] = useState(null);
  const [editableSuggestion, setEditableSuggestion] = useState("");
  const [copied, setCopied] = useState(false);

  const backendActive = isBackendConfigured();

  const form = useFormik({
    initialValues: {
      task: location.state?.task || "improve-summary",
      content: location.state?.prefillText || resumes[0]?.summary || "",
      targetRole: resumes[0]?.targetRole || "",
      tone: "professional",
    },
    validationSchema: aiPromptSchema,
    onSubmit: async (values) => {
      setLoading(true);
      setError(null);
      try {
        const res = await aiService.generateSuggestion({
          ...values,
          endpoint: settings.aiEndpoint,
        });
        setResult(res);
        setEditableSuggestion(res.suggestedText || values.content);
      } catch (err) {
        setError(err.message || "Failed to generate suggestions.");
      } finally {
        setLoading(false);
      }
    },
  });

  const handleLoadFromResume = (source) => {
    const resume = resumes.find((r) => r.id === selectedResumeId);
    if (!resume) return;
    if (source === "summary") {
      form.setFieldValue("content", resume.summary || "");
      form.setFieldValue("task", "improve-summary");
    } else if (source === "experience" && resume.experience?.[0]) {
      form.setFieldValue("content", resume.experience[0].responsibilities || "");
      form.setFieldValue("task", "rewrite-experience");
    } else if (source === "project" && resume.projects?.[0]) {
      form.setFieldValue("content", resume.projects[0].description || "");
      form.setFieldValue("task", "improve-project");
    }
  };

  const handleApplyToSummary = () => {
    const resume = resumes.find((r) => r.id === selectedResumeId);
    if (!resume || !editableSuggestion.trim()) return;
    dispatch(updateSummary({ id: resume.id, summary: editableSuggestion.trim() }));
    showToast({ message: `Applied suggestion to "${resume.title}" summary`, type: "success" });
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(editableSuggestion);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
      showToast({ message: "Copied suggestion to clipboard", type: "success" });
    } catch {
      showToast({ message: "Could not access clipboard", type: "error" });
    }
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[#090909]">AI Writing Assistant</h1>
          <p className="mt-1 text-sm text-[#888888]">
            Refine summaries, bullets, and descriptions while keeping every fact, date, and credential strictly yours.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link to="/ats-analyzer" className="btn-secondary text-xs">
            <ClipboardCheck className="h-3.5 w-3.5" />
            Elite ATS Evaluator
          </Link>
          <span
            className={`inline-flex items-center gap-1.5 rounded-[8px] border px-2.5 py-1 text-xs font-medium ${
              backendActive
                ? "border-[#bbf7d0] bg-[#f0fdf4] text-emerald-800"
                : "border-[#E5E5E5] bg-white text-[#888888]"
            }`}
          >
            <ShieldCheck className="h-3.5 w-3.5" />
            {backendActive ? "Backend AI endpoint connected" : "Local rule-based mode (no API keys exposed)"}
          </span>
        </div>
      </div>

      {!backendActive && (
        <div className="flex items-start gap-2.5 rounded-[10px] border border-[#E5E5E5] bg-white p-3.5 text-xs text-[#888888]">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#090909]" />
          <p>
            No backend API URL is configured yet, so suggestions use built-in deterministic writing rules (passive-verb tightening, filler removal, action verbs, and readability checks). You can connect a secure backend AI proxy endpoint in{" "}
            <strong className="text-[#090909]">Settings</strong> — API keys are never stored in the browser.
          </p>
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Input panel */}
        <form onSubmit={form.handleSubmit} className="panel space-y-4 p-5" noValidate>
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#F0F0F2] pb-3">
            <h2 className="text-sm font-semibold text-[#090909]">Original Content</h2>
            {resumes.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5">
                <select
                  value={selectedResumeId}
                  onChange={(e) => setSelectedResumeId(e.target.value)}
                  className="rounded border border-[#C5C5C5] bg-white px-2 py-1 text-xs"
                  aria-label="Select resume"
                >
                  {resumes.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.title}
                    </option>
                  ))}
                </select>
                <button type="button" onClick={() => handleLoadFromResume("summary")} className="btn-secondary px-2 py-1 text-[11px]">
                  Load Summary
                </button>
                <button type="button" onClick={() => handleLoadFromResume("experience")} className="btn-secondary px-2 py-1 text-[11px]">
                  Load Experience
                </button>
                <button type="button" onClick={() => handleLoadFromResume("project")} className="btn-secondary px-2 py-1 text-[11px]">
                  Load Project
                </button>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Select label="Improvement Goal" name="task" value={form.values.task} onChange={form.handleChange} options={AI_TASKS} required />
            <Select
              label="Tone"
              name="tone"
              value={form.values.tone}
              onChange={form.handleChange}
              options={[
                { value: "professional", label: "Professional" },
                { value: "concise", label: "Concise & Direct" },
                { value: "executive", label: "Executive" },
              ]}
              required
            />
          </div>

          <Input
            label="Target Role (optional)"
            name="targetRole"
            value={form.values.targetRole}
            onChange={form.handleChange}
            placeholder="e.g. Senior Frontend Engineer"
          />

          <Textarea
            label="Text to Review"
            name="content"
            rows={8}
            value={form.values.content}
            onChange={form.handleChange}
            onBlur={form.handleBlur}
            error={form.touched.content && form.errors.content}
            placeholder="Paste your summary, work experience bullets, or project description..."
            showCount
            required
          />

          {error && (
            <div className="rounded-[8px] border border-[#fecaca] bg-[#fef2f2] px-3 py-2 text-xs text-[#991b1b]">{error}</div>
          )}

          <button type="submit" disabled={loading} className="btn-primary w-full">
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
            <span>{loading ? "Analyzing content..." : "Generate Review Suggestions"}</span>
          </button>
        </form>

        {/* Output / Review panel */}
        <div className="panel flex flex-col p-5">
          <div className="flex items-center justify-between border-b border-[#F0F0F2] pb-3">
            <h2 className="text-sm font-semibold text-[#090909]">Suggested Revision (Editable)</h2>
            {result && (
              <span className="rounded border border-[#E5E5E5] bg-[#F5F6F8] px-2 py-0.5 text-[11px] font-medium text-[#888888]">
                {result.source === "api" ? "API Response" : "Local Rule Review"}
              </span>
            )}
          </div>

          {!result ? (
            <div className="flex flex-1 flex-col items-center justify-center py-14 text-center text-sm text-[#888888]">
              <Sparkles className="mb-3 h-8 w-8 text-[#C5C5C5]" strokeWidth={1.5} />
              <p className="font-medium text-[#090909]">No suggestion generated yet</p>
              <p className="mt-1 max-w-xs text-xs text-[#888888]">
                Submit your draft on the left to review tightened phrasing, action verbs, and readability feedback before applying.
              </p>
            </div>
          ) : (
            <div className="mt-4 space-y-4">
              <Textarea
                label="Review & Edit Before Applying"
                name="editableSuggestion"
                rows={7}
                value={editableSuggestion}
                onChange={(e) => setEditableSuggestion(e.target.value)}
                showCount
              />

              <div className="flex flex-wrap items-center gap-2">
                <button type="button" onClick={handleCopy} className="btn-secondary text-xs">
                  {copied ? <Check className="h-3.5 w-3.5 text-[#166534]" /> : <Copy className="h-3.5 w-3.5" />}
                  {copied ? "Copied" : "Copy Text"}
                </button>
                {selectedResumeId && form.values.task === "improve-summary" && (
                  <button type="button" onClick={handleApplyToSummary} className="btn-primary text-xs">
                    Apply to Resume Summary
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>

              {result.notes?.length > 0 && (
                <div className="rounded-[8px] border border-[#E5E5E5] bg-[#F5F6F8] p-3">
                  <p className="text-xs font-semibold text-[#090909]">Review Notes</p>
                  <ul className="mt-1.5 list-disc space-y-1 pl-4 text-xs text-[#888888]">
                    {result.notes.map((n, i) => (
                      <li key={i}>{n}</li>
                    ))}
                  </ul>
                </div>
              )}

              {result.actionVerbs?.length > 0 && (
                <div>
                  <p className="mb-1.5 text-xs font-semibold text-[#090909]">Suggested Action Verbs</p>
                  <div className="flex flex-wrap gap-1.5">
                    {result.actionVerbs.map((verb) => (
                      <button
                        key={verb}
                        type="button"
                        onClick={() => navigator.clipboard?.writeText(verb)}
                        title="Click to copy"
                        className="rounded border border-[#E5E5E5] bg-white px-2 py-0.5 text-xs text-[#090909] hover:bg-[#F5F6F8]"
                      >
                        {verb}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {result.skillSuggestions?.length > 0 && (
                <div>
                  <p className="mb-1.5 text-xs font-semibold text-[#090909]">Optional Skill Keywords to Consider</p>
                  <div className="flex flex-wrap gap-1.5">
                    {result.skillSuggestions.map((sk) => (
                      <span key={sk} className="rounded border border-[#C5C5C5] bg-[#F4F4F7] px-2 py-0.5 text-xs text-[#090909]">
                        {sk}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              <p className="text-[11px] leading-relaxed text-[#BCBCBC]">{result.disclaimer}</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default AIAssistantPage;
