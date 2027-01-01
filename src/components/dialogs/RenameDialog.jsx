import React from "react";
import { useFormik } from "formik";
import { Modal } from "./Modal";
import { Input } from "../forms/Input";
import { FormActions } from "../forms/FormActions";
import { renameResumeSchema } from "../../validations/resumeSchemas";

export function RenameDialog({ open, onClose, initialTitle = "", onRename }) {
  const form = useFormik({
    enableReinitialize: true,
    initialValues: { title: initialTitle },
    validationSchema: renameResumeSchema,
    onSubmit: (values) => {
      onRename?.(values.title.trim());
      onClose?.();
    },
  });

  return (
    <Modal open={open} onClose={onClose} title="Rename resume" description="Choose a clear title to identify this version." size="sm">
      <form onSubmit={form.handleSubmit} noValidate>
        <Input
          label="Resume Title"
          name="title"
          value={form.values.title}
          onChange={form.handleChange}
          onBlur={form.handleBlur}
          error={form.touched.title && form.errors.title}
          placeholder="e.g. Senior Frontend Engineer"
          autoFocus
          required
        />
        <FormActions submitLabel="Rename" onCancel={onClose} />
      </form>
    </Modal>
  );
}

export default RenameDialog;
