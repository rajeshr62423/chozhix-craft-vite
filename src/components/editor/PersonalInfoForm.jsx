import React, { useEffect } from "react";
import { useFormik } from "formik";
import { Upload, X } from "lucide-react";
import { Input } from "../forms/Input";
import { FormActions } from "../forms/FormActions";
import { personalInfoSchema } from "../../validations/resumeSchemas";
import { useToast } from "../common/ToastProvider";

export function PersonalInfoForm({ initialValues, onSave }) {
  const { showToast } = useToast();

  const form = useFormik({
    enableReinitialize: true,
    initialValues: {
      fullName: initialValues?.fullName || "",
      title: initialValues?.title || "",
      email: initialValues?.email || "",
      phone: initialValues?.phone || "",
      location: initialValues?.location || "",
      website: initialValues?.website || "",
      linkedin: initialValues?.linkedin || "",
      github: initialValues?.github || "",
      portfolio: initialValues?.portfolio || "",
      photoUrl: initialValues?.photoUrl || "",
    },
    validationSchema: personalInfoSchema,
    onSubmit: (values) => {
      onSave?.(values);
      showToast({ message: "Personal information saved", type: "success" });
    },
  });

  // Live preview sync debounced slightly when user edits
  useEffect(() => {
    if (!form.dirty) return;
    const timer = setTimeout(() => {
      onSave?.(form.values);
    }, 350);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [form.values, form.dirty]);

  const handlePhotoUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      showToast({ message: "Please select a valid image file.", type: "error" });
      return;
    }
    if (file.size > 1024 * 1024) {
      showToast({ message: "Image must be smaller than 1 MB.", type: "error" });
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      form.setFieldValue("photoUrl", String(reader.result || ""));
    };
    reader.readAsDataURL(file);
  };

  return (
    <form onSubmit={form.handleSubmit} className="space-y-3.5" noValidate>
      <div className="flex items-center gap-3 rounded-[8px] border border-[#E5E5E5] bg-[#F5F6F8] p-3">
        {form.values.photoUrl ? (
          <img
            src={form.values.photoUrl}
            alt="Profile preview"
            className="h-12 w-12 rounded-[8px] border border-[#E5E5E5] object-cover"
          />
        ) : (
          <div className="flex h-12 w-12 items-center justify-center rounded-[8px] border border-dashed border-[#C5C5C5] bg-white text-xs font-medium text-[#BCBCBC]">
            Photo
          </div>
        )}
        <div className="flex-1 min-w-0">
          <p className="text-xs font-medium text-[#090909]">Profile Photo (optional)</p>
          <p className="text-[11px] text-[#888888]">Shown on supported modern templates. Max 1 MB.</p>
          <div className="mt-1.5 flex items-center gap-2">
            <label className="relative inline-flex cursor-pointer items-center gap-1.5 overflow-hidden rounded border border-[#E5E5E5] bg-white px-2 py-1 text-xs font-medium text-[#090909] hover:bg-[#F5F6F8]">
              <Upload className="h-3 w-3" />
              <span>Upload</span>
              <input type="file" accept="image/*" className="sr-only" onChange={handlePhotoUpload} />
            </label>
            {form.values.photoUrl && (
              <button
                type="button"
                onClick={() => form.setFieldValue("photoUrl", "")}
                className="inline-flex items-center gap-1 text-xs text-[#991b1b] hover:text-[#991b1b]"
              >
                <X className="h-3 w-3" />
                Remove
              </button>
            )}
          </div>
        </div>
      </div>

      <Input
        label="Full Name"
        name="fullName"
        value={form.values.fullName}
        onChange={form.handleChange}
        onBlur={form.handleBlur}
        error={form.touched.fullName && form.errors.fullName}
        placeholder="e.g. Aarav Mehta"
        required
      />
      <Input
        label="Professional Title"
        name="title"
        value={form.values.title}
        onChange={form.handleChange}
        onBlur={form.handleBlur}
        error={form.touched.title && form.errors.title}
        placeholder="e.g. Senior Full-Stack Engineer"
      />
      <div className="grid grid-cols-1 gap-3">
        <Input
          label="Email"
          name="email"
          type="email"
          value={form.values.email}
          onChange={form.handleChange}
          onBlur={form.handleBlur}
          error={form.touched.email && form.errors.email}
          placeholder="you@example.com"
          required
        />
        <Input
          label="Phone"
          name="phone"
          value={form.values.phone}
          onChange={form.handleChange}
          onBlur={form.handleBlur}
          error={form.touched.phone && form.errors.phone}
          placeholder="+1 (555) 000-0000"
        />
      </div>
      <Input
        label="Location"
        name="location"
        value={form.values.location}
        onChange={form.handleChange}
        onBlur={form.handleBlur}
        error={form.touched.location && form.errors.location}
        placeholder="City, State / Country"
      />

      <div className="border-t border-[#E5E5E5] pt-3">
        <p className="mb-2.5 text-xs font-semibold uppercase tracking-wide text-[#888888]">Links & Profiles</p>
        <div className="space-y-3">
          <Input
            label="Website"
            name="website"
            value={form.values.website}
            onChange={form.handleChange}
            onBlur={form.handleBlur}
            error={form.touched.website && form.errors.website}
            placeholder="https://yoursite.com"
          />
          <Input
            label="LinkedIn"
            name="linkedin"
            value={form.values.linkedin}
            onChange={form.handleChange}
            onBlur={form.handleBlur}
            error={form.touched.linkedin && form.errors.linkedin}
            placeholder="linkedin.com/in/username"
          />
          <Input
            label="GitHub"
            name="github"
            value={form.values.github}
            onChange={form.handleChange}
            onBlur={form.handleBlur}
            error={form.touched.github && form.errors.github}
            placeholder="github.com/username"
          />
          <Input
            label="Portfolio"
            name="portfolio"
            value={form.values.portfolio}
            onChange={form.handleChange}
            onBlur={form.handleBlur}
            error={form.touched.portfolio && form.errors.portfolio}
            placeholder="portfolio.example.com"
          />
        </div>
      </div>

      <FormActions submitLabel="Save personal info" />
    </form>
  );
}

export default PersonalInfoForm;
