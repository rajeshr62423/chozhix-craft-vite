import React, { useEffect } from "react";
import { useFormik } from "formik";
import { Link } from "react-router-dom";
import { Sparkles } from "lucide-react";
import { Textarea } from "../forms/Textarea";
import { FormActions } from "../forms/FormActions";
import { summarySchema } from "../../validations/resumeSchemas";
import { useToast } from "../common/ToastProvider";

export function SummaryForm({ value = "", onSave }) {
  const { showToast } = useToast();

  const form = useFormik({
    enableReinitialize: true,
    initialValues: { summary: value || "" },
    validationSchema: summarySchema,
    onSubmit: (values) => {
      onSave?.(values.summary);
      showToast({ message: "Summary updated", type: "success" });
    },
  });

  useEffect(() => {
    if (!form.dirty) return;
    const timer = setTimeout(() => {
      onSave?.(form.values.summary);
    }, 350);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [form.values.summary, form.dirty]);

  const len = (form.values.summary || "").trim().length;
  const guidance =
    len === 0
      ? "Aim for 250–500 characters highlighting your core domain, years of experience, and impact."
      : len < 150
        ? "A bit brief — consider adding one measurable outcome or core specialty."
        : len <= 600
          ? "Good length — crisp, scannable, and recruiter-friendly."
          : "Long summary — consider tightening for better page fit.";

  return (
    <form onSubmit={form.handleSubmit} className="space-y-3" noValidate>
      <Textarea
        label="Professional Summary"
        name="summary"
        rows={7}
        value={form.values.summary}
        onChange={form.handleChange}
        onBlur={form.handleBlur}
        error={form.touched.summary && form.errors.summary}
        placeholder="Summarize your experience, technical focus, and key verified outcomes..."
        maxLength={1200}
        showCount
        helperText={guidance}
      />

      <div className="rounded-[8px] border border-[#E5E5E5] bg-[#F5F6F8] p-3">
        <div className="flex items-start justify-between gap-2">
          <div>
            <p className="text-xs font-medium text-[#090909]">Formatting tip</p>
            <p className="mt-0.5 text-xs text-[#888888]">
              Avoid first-person pronouns (&ldquo;I&rdquo;, &ldquo;my&rdquo;). Keep sentences direct and active.
            </p>
          </div>
          <Link
            to="/ai-assistant"
            state={{ prefillText: form.values.summary, task: "improve-summary" }}
            className="btn-secondary shrink-0 px-2.5 py-1.5 text-xs"
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span>Improve</span>
          </Link>
        </div>
      </div>

      <FormActions submitLabel="Save summary" />
    </form>
  );
}

export default SummaryForm;
