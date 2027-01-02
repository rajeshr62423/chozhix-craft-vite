import React from "react";
import { useFormik } from "formik";
import { useDispatch, useSelector } from "react-redux";
import { useLocation, useNavigate } from "react-router-dom";
import { v4 as uuidv4 } from "uuid";
import { Check } from "lucide-react";
import { Input } from "../components/forms/Input";
import { Checkbox } from "../components/forms/Checkbox";
import { Select } from "../components/forms/Select";
import { FormActions } from "../components/forms/FormActions";
import { createResumeSchema } from "../validations/resumeSchemas";
import { createResume } from "../features/resume/resumeSlice";
import { RESUME_TEMPLATES } from "../constants";
import { createSampleResume } from "../constants/defaultData";
import { ResumeThumbnail } from "../components/resume/ResumeThumbnail";
import { useToast } from "../components/common/ToastProvider";

const previewFixture = createSampleResume();

export function CreateResumePage() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const { showToast } = useToast();
  const settings = useSelector((state) => state.settings);

  const preselectedTemplate = location.state?.templateId || settings.defaultTemplateId || "ats-professional";

  const form = useFormik({
    initialValues: {
      title: "",
      targetRole: "",
      templateId: preselectedTemplate,
      pageSize: settings.defaultPageSize || "A4",
      startWithSample: false,
    },
    validationSchema: createResumeSchema,
    onSubmit: (values) => {
      const newId = uuidv4();
      dispatch(createResume({ ...values, id: newId }));
      showToast({ message: `"${values.title}" created`, type: "success" });
      navigate(`/editor/${newId}`);
    },
  });

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-[#090909]">Create New Resume</h1>
        <p className="mt-1 text-sm text-[#888888]">
          Set up your resume details and choose a starting layout. You can switch templates at any time without losing content.
        </p>
      </div>

      <form onSubmit={form.handleSubmit} className="space-y-6" noValidate>
        <div className="panel grid grid-cols-1 gap-4 p-5 md:grid-cols-3">
          <Input
            label="Resume Title"
            name="title"
            value={form.values.title}
            onChange={form.handleChange}
            onBlur={form.handleBlur}
            error={form.touched.title && form.errors.title}
            placeholder="e.g. Frontend Engineer — 2025"
            required
          />
          <Input
            label="Target Job Role"
            name="targetRole"
            value={form.values.targetRole}
            onChange={form.handleChange}
            onBlur={form.handleBlur}
            error={form.touched.targetRole && form.errors.targetRole}
            placeholder="e.g. Senior React Developer"
          />
          <Select
            label="Page Size"
            name="pageSize"
            value={form.values.pageSize}
            onChange={form.handleChange}
            options={[
              { value: "A4", label: "A4 (210 × 297 mm)" },
              { value: "LETTER", label: "US Letter (8.5 × 11 in)" },
              { value: "LEGAL", label: "US Legal (8.5 × 14 in)" },
            ]}
          />
          <div className="md:col-span-3 pt-1">
            <Checkbox
              label="Pre-fill with realistic sample content"
              name="startWithSample"
              checked={form.values.startWithSample}
              onChange={form.handleChange}
              description="Includes 2 work experiences, 4 projects, 18 skills, education, certifications, and achievements so you can immediately test pagination and templates."
            />
          </div>
        </div>

        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-[#090909]">Choose a Template</h2>
            {form.touched.templateId && form.errors.templateId && (
              <span className="text-xs text-[#991b1b]">{form.errors.templateId}</span>
            )}
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {RESUME_TEMPLATES.map((tpl) => {
              const selected = form.values.templateId === tpl.id;
              return (
                <button
                  key={tpl.id}
                  type="button"
                  onClick={() => form.setFieldValue("templateId", tpl.id)}
                  className={`flex flex-col overflow-hidden rounded-[10px] border text-left transition-colors ${
                    selected
                      ? "border-[#090909] bg-white ring-1 ring-[#090909]"
                      : "border-[#E5E5E5] bg-white hover:border-[#C5C5C5]"
                  }`}
                >
                  <div className="flex justify-center border-b border-[#E5E5E5] bg-[#F5F6F8] py-4">
                    <ResumeThumbnail resume={previewFixture} templateOverride={tpl.id} width={180} />
                  </div>
                  <div className="p-3.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-[#090909]">{tpl.name}</span>
                      {selected ? (
                        <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#090909] text-white">
                          <Check className="h-3 w-3" />
                        </span>
                      ) : (
                        <span className="text-[11px] font-medium text-[#BCBCBC]">{tpl.category}</span>
                      )}
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-[#888888]">{tpl.description}</p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <div className="panel px-5 py-3">
          <FormActions submitLabel="Create & Open Editor" onCancel={() => navigate("/resumes")} />
        </div>
      </form>
    </div>
  );
}

export default CreateResumePage;
