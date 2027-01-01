import React, { useEffect, useState } from "react";
import { FieldArray, Formik, getIn } from "formik";
import { v4 as uuidv4 } from "uuid";
import { Plus, Trash2, ChevronDown, ChevronUp, ArrowUp, ArrowDown, Sparkles } from "lucide-react";
import { Link } from "react-router-dom";
import { Input } from "../forms/Input";
import { Textarea } from "../forms/Textarea";
import { Select } from "../forms/Select";
import { Checkbox } from "../forms/Checkbox";
import { DatePicker } from "../forms/DatePicker";
import { FormActions } from "../forms/FormActions";
import { EMPLOYMENT_TYPES, LANGUAGE_PROFICIENCIES, SKILL_PROFICIENCIES } from "../../constants";
import {
  achievementsListSchema,
  certificationsListSchema,
  customSectionListSchema,
  educationListSchema,
  experienceListSchema,
  interestsListSchema,
  languagesListSchema,
  projectsListSchema,
  publicationsListSchema,
  skillsListSchema,
  volunteerListSchema,
} from "../../validations/resumeSchemas";
import { useToast } from "../common/ToastProvider";

const SCHEMA_MAP = {
  experience: experienceListSchema,
  education: educationListSchema,
  skills: skillsListSchema,
  projects: projectsListSchema,
  certifications: certificationsListSchema,
  achievements: achievementsListSchema,
  languages: languagesListSchema,
  interests: interestsListSchema,
  publications: publicationsListSchema,
  volunteer: volunteerListSchema,
  custom: customSectionListSchema,
};

function createBlankItem(sectionType) {
  const id = uuidv4();
  switch (sectionType) {
    case "experience":
      return { id, company: "", jobTitle: "", employmentType: "Full-time", location: "", startDate: "", endDate: "", currentlyWorking: false, responsibilities: "", achievements: "" };
    case "education":
      return { id, institution: "", degree: "", fieldOfStudy: "", startDate: "", endDate: "", grade: "", description: "" };
    case "skills":
      return { id, name: "", category: "Frontend", proficiency: "Intermediate" };
    case "projects":
      return { id, name: "", description: "", technologies: "", projectUrl: "", githubUrl: "", startDate: "", endDate: "" };
    case "certifications":
      return { id, name: "", issuer: "", date: "", credentialId: "", url: "" };
    case "achievements":
      return { id, title: "", issuer: "", date: "", description: "" };
    case "languages":
      return { id, name: "", proficiency: "Professional Working" };
    case "interests":
      return { id, name: "" };
    case "publications":
      return { id, title: "", publisher: "", date: "", url: "", description: "" };
    case "volunteer":
      return { id, organization: "", role: "", startDate: "", endDate: "", currentlyWorking: false, description: "" };
    default:
      return { id, title: "", subtitle: "", date: "", description: "" };
  }
}

function getItemSummaryTitle(sectionType, item, idx) {
  if (!item) return `Item ${idx + 1}`;
  switch (sectionType) {
    case "experience":
      return item.jobTitle || item.company ? `${item.jobTitle || "Untitled Role"}${item.company ? ` — ${item.company}` : ""}` : `Experience #${idx + 1}`;
    case "education":
      return item.degree || item.institution ? `${item.degree || "Degree"}${item.institution ? ` — ${item.institution}` : ""}` : `Education #${idx + 1}`;
    case "skills":
      return item.name || `Skill #${idx + 1}`;
    case "projects":
      return item.name || `Project #${idx + 1}`;
    case "certifications":
      return item.name || `Certification #${idx + 1}`;
    case "achievements":
      return item.title || `Achievement #${idx + 1}`;
    case "languages":
      return item.name || `Language #${idx + 1}`;
    case "interests":
      return item.name || `Interest #${idx + 1}`;
    case "publications":
      return item.title || `Publication #${idx + 1}`;
    case "volunteer":
      return item.role || item.organization ? `${item.role || "Role"} — ${item.organization || ""}` : `Volunteer #${idx + 1}`;
    default:
      return item.title || `Entry #${idx + 1}`;
  }
}

function AutoSync({ dirty, values, onSync }) {
  useEffect(() => {
    if (!dirty) return;
    const t = setTimeout(() => {
      onSync?.(values);
    }, 400);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dirty, values]);
  return null;
}

export function SectionItemsForm({ section, items = [], onSave }) {
  const { showToast } = useToast();
  const sectionType = section.type;
  const schema = SCHEMA_MAP[sectionType] || customSectionListSchema;
  const isCompactRow = sectionType === "skills" || sectionType === "languages" || sectionType === "interests";
  const [expandedMap, setExpandedMap] = useState({});

  const toggleExpand = (id) => {
    setExpandedMap((prev) => ({ ...prev, [id]: prev[id] === false ? true : false }));
  };

  const isExpanded = (id, idx) => {
    if (expandedMap[id] !== undefined) return expandedMap[id];
    return idx === 0 || isCompactRow;
  };

  return (
    <Formik
      enableReinitialize
      initialValues={{
        title: section.title || "",
        items: items.map((it) => ({ ...createBlankItem(sectionType), ...it })),
      }}
      validationSchema={schema}
      onSubmit={(values) => {
        onSave?.({ items: values.items, title: values.title });
        showToast({ message: `${section.title} saved`, type: "success" });
      }}
    >
      {(form) => (
        <form onSubmit={form.handleSubmit} className="space-y-3" noValidate>
          <AutoSync
            dirty={form.dirty}
            values={form.values}
            onSync={(vals) => onSave?.({ items: vals.items, title: vals.title })}
          />

          {sectionType === "custom" && (
            <Input
              label="Section Heading"
              name="title"
              value={form.values.title}
              onChange={form.handleChange}
              onBlur={form.handleBlur}
              error={form.touched.title && form.errors.title}
              required
            />
          )}

          <FieldArray name="items">
            {({ push, remove, swap }) => (
              <div className="space-y-2.5">
                {form.values.items.length === 0 && (
                  <div className="rounded-[8px] border border-dashed border-[#C5C5C5] bg-[#F5F6F8] p-4 text-center text-xs text-[#888888]">
                    No entries yet. Click below to add your first item.
                  </div>
                )}

                {form.values.items.map((item, idx) => {
                  const fieldErr = (field) => {
                    const name = `items.${idx}.${field}`;
                    return getIn(form.touched, name) ? getIn(form.errors, name) : undefined;
                  };
                  const expanded = isExpanded(item.id, idx);

                  if (isCompactRow) {
                    return (
                      <div key={item.id || idx} className="rounded-[8px] border border-[#E5E5E5] bg-white p-2.5">
                        <div className="flex items-start gap-2">
                          <div className="flex-1 space-y-2">
                            {sectionType === "skills" && (
                              <>
                                <Input
                                  label="Skill Name"
                                  name={`items.${idx}.name`}
                                  value={item.name}
                                  onChange={form.handleChange}
                                  onBlur={form.handleBlur}
                                  error={fieldErr("name")}
                                  placeholder="e.g. React.js"
                                  required
                                />
                                <div className="grid grid-cols-2 gap-2">
                                  <Input
                                    label="Category"
                                    name={`items.${idx}.category`}
                                    value={item.category}
                                    onChange={form.handleChange}
                                    onBlur={form.handleBlur}
                                    placeholder="e.g. Frontend"
                                  />
                                  <Select
                                    label="Proficiency"
                                    name={`items.${idx}.proficiency`}
                                    value={item.proficiency}
                                    onChange={form.handleChange}
                                    onBlur={form.handleBlur}
                                    options={SKILL_PROFICIENCIES}
                                    placeholder="Optional"
                                  />
                                </div>
                              </>
                            )}
                            {sectionType === "languages" && (
                              <div className="grid grid-cols-2 gap-2">
                                <Input
                                  label="Language"
                                  name={`items.${idx}.name`}
                                  value={item.name}
                                  onChange={form.handleChange}
                                  onBlur={form.handleBlur}
                                  error={fieldErr("name")}
                                  placeholder="e.g. English"
                                  required
                                />
                                <Select
                                  label="Proficiency"
                                  name={`items.${idx}.proficiency`}
                                  value={item.proficiency}
                                  onChange={form.handleChange}
                                  onBlur={form.handleBlur}
                                  options={LANGUAGE_PROFICIENCIES}
                                  placeholder="Select"
                                />
                              </div>
                            )}
                            {sectionType === "interests" && (
                              <Input
                                label="Interest"
                                name={`items.${idx}.name`}
                                value={item.name}
                                onChange={form.handleChange}
                                onBlur={form.handleBlur}
                                error={fieldErr("name")}
                                placeholder="e.g. Distributed Systems"
                                required
                              />
                            )}
                          </div>
                          <div className="flex flex-col gap-0.5 pt-5">
                            <button type="button" onClick={() => idx > 0 && swap(idx, idx - 1)} disabled={idx === 0} className="btn-icon h-6 w-6" aria-label="Move item up">
                              <ArrowUp className="h-3.5 w-3.5" />
                            </button>
                            <button type="button" onClick={() => idx < form.values.items.length - 1 && swap(idx, idx + 1)} disabled={idx === form.values.items.length - 1} className="btn-icon h-6 w-6" aria-label="Move item down">
                              <ArrowDown className="h-3.5 w-3.5" />
                            </button>
                            <button type="button" onClick={() => remove(idx)} className="btn-icon h-6 w-6 text-[#BCBCBC] hover:bg-[#fef2f2] hover:text-[#991b1b]" aria-label="Remove item">
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  }

                  return (
                    <div key={item.id || idx} className="overflow-hidden rounded-[8px] border border-[#E5E5E5] bg-white">
                      <div className="flex items-center justify-between gap-2 bg-[#F5F6F8] px-3 py-2">
                        <button
                          type="button"
                          onClick={() => toggleExpand(item.id)}
                          className="flex min-w-0 flex-1 items-center gap-1.5 text-left text-xs font-semibold text-[#090909]"
                        >
                          {expanded ? <ChevronUp className="h-3.5 w-3.5 shrink-0 text-[#BCBCBC]" /> : <ChevronDown className="h-3.5 w-3.5 shrink-0 text-[#BCBCBC]" />}
                          <span className="truncate">{getItemSummaryTitle(sectionType, item, idx)}</span>
                        </button>
                        <div className="flex items-center gap-0.5 shrink-0">
                          <button type="button" onClick={() => idx > 0 && swap(idx, idx - 1)} disabled={idx === 0} className="btn-icon h-6 w-6" aria-label="Move up" title="Move up">
                            <ArrowUp className="h-3 w-3" />
                          </button>
                          <button type="button" onClick={() => idx < form.values.items.length - 1 && swap(idx, idx + 1)} disabled={idx === form.values.items.length - 1} className="btn-icon h-6 w-6" aria-label="Move down" title="Move down">
                            <ArrowDown className="h-3 w-3" />
                          </button>
                          <button type="button" onClick={() => remove(idx)} className="btn-icon h-6 w-6 text-[#BCBCBC] hover:bg-[#fef2f2] hover:text-[#991b1b]" aria-label="Delete entry" title="Delete entry">
                            <Trash2 className="h-3 w-3" />
                          </button>
                        </div>
                      </div>

                      {expanded && (
                        <div className="space-y-3 border-t border-[#E5E5E5] p-3">
                          {sectionType === "experience" && (
                            <>
                              <Input label="Job Title" name={`items.${idx}.jobTitle`} value={item.jobTitle} onChange={form.handleChange} onBlur={form.handleBlur} error={fieldErr("jobTitle")} placeholder="e.g. Senior Software Engineer" required />
                              <Input label="Company Name" name={`items.${idx}.company`} value={item.company} onChange={form.handleChange} onBlur={form.handleBlur} error={fieldErr("company")} placeholder="e.g. Acme Corp" required />
                              <div className="grid grid-cols-2 gap-2">
                                <Select label="Employment Type" name={`items.${idx}.employmentType`} value={item.employmentType} onChange={form.handleChange} onBlur={form.handleBlur} options={EMPLOYMENT_TYPES} />
                                <Input label="Location" name={`items.${idx}.location`} value={item.location} onChange={form.handleChange} onBlur={form.handleBlur} placeholder="City, State" />
                              </div>
                              <div className="grid grid-cols-2 gap-2">
                                <DatePicker label="Start Date" name={`items.${idx}.startDate`} value={item.startDate} onChange={form.handleChange} onBlur={form.handleBlur} error={fieldErr("startDate")} required />
                                <DatePicker label="End Date" name={`items.${idx}.endDate`} value={item.endDate} onChange={form.handleChange} onBlur={form.handleBlur} disabled={item.currentlyWorking} />
                              </div>
                              <Checkbox label="I currently work here" name={`items.${idx}.currentlyWorking`} checked={item.currentlyWorking} onChange={form.handleChange} />
                              <Textarea label="Responsibilities" name={`items.${idx}.responsibilities`} rows={4} value={item.responsibilities} onChange={form.handleChange} onBlur={form.handleBlur} error={fieldErr("responsibilities")} placeholder="One bullet per line..." helperText="Enter each bullet point on a new line." />
                              <Textarea label="Achievements" name={`items.${idx}.achievements`} rows={3} value={item.achievements} onChange={form.handleChange} onBlur={form.handleBlur} error={fieldErr("achievements")} placeholder="Quantifiable outcomes, one per line..." />
                              <Link to="/ai-assistant" state={{ prefillText: item.responsibilities, task: "rewrite-experience" }} className="inline-flex items-center gap-1.5 text-xs font-medium text-[#090909] hover:underline">
                                <Sparkles className="h-3.5 w-3.5" />
                                Refine bullets in AI Assistant
                              </Link>
                            </>
                          )}

                          {sectionType === "education" && (
                            <>
                              <Input label="Institution" name={`items.${idx}.institution`} value={item.institution} onChange={form.handleChange} onBlur={form.handleBlur} error={fieldErr("institution")} required />
                              <div className="grid grid-cols-2 gap-2">
                                <Input label="Degree" name={`items.${idx}.degree`} value={item.degree} onChange={form.handleChange} onBlur={form.handleBlur} error={fieldErr("degree")} placeholder="e.g. B.S." required />
                                <Input label="Field of Study" name={`items.${idx}.fieldOfStudy`} value={item.fieldOfStudy} onChange={form.handleChange} onBlur={form.handleBlur} placeholder="e.g. Computer Science" />
                              </div>
                              <div className="grid grid-cols-2 gap-2">
                                <DatePicker label="Start Date" name={`items.${idx}.startDate`} value={item.startDate} onChange={form.handleChange} onBlur={form.handleBlur} />
                                <DatePicker label="End Date" name={`items.${idx}.endDate`} value={item.endDate} onChange={form.handleChange} onBlur={form.handleBlur} />
                              </div>
                              <Input label="Grade / GPA / Percentage" name={`items.${idx}.grade`} value={item.grade} onChange={form.handleChange} onBlur={form.handleBlur} placeholder="e.g. 3.85 / 4.00" />
                              <Textarea label="Description / Coursework" name={`items.${idx}.description`} rows={2} value={item.description} onChange={form.handleChange} onBlur={form.handleBlur} />
                            </>
                          )}

                          {sectionType === "projects" && (
                            <>
                              <Input label="Project Name" name={`items.${idx}.name`} value={item.name} onChange={form.handleChange} onBlur={form.handleBlur} error={fieldErr("name")} required />
                              <Input label="Technologies" name={`items.${idx}.technologies`} value={item.technologies} onChange={form.handleChange} onBlur={form.handleBlur} placeholder="React, Node.js, PostgreSQL" helperText="Comma-separated list" />
                              <Textarea label="Description" name={`items.${idx}.description`} rows={4} value={item.description} onChange={form.handleChange} onBlur={form.handleBlur} error={fieldErr("description")} />
                              <div className="grid grid-cols-2 gap-2">
                                <DatePicker label="Start Date" name={`items.${idx}.startDate`} value={item.startDate} onChange={form.handleChange} onBlur={form.handleBlur} />
                                <DatePicker label="End Date" name={`items.${idx}.endDate`} value={item.endDate} onChange={form.handleChange} onBlur={form.handleBlur} />
                              </div>
                              <Input label="Project URL" name={`items.${idx}.projectUrl`} value={item.projectUrl} onChange={form.handleChange} onBlur={form.handleBlur} error={fieldErr("projectUrl")} placeholder="https://..." />
                              <Input label="GitHub URL" name={`items.${idx}.githubUrl`} value={item.githubUrl} onChange={form.handleChange} onBlur={form.handleBlur} error={fieldErr("githubUrl")} placeholder="https://github.com/..." />
                              <Link to="/ai-assistant" state={{ prefillText: item.description, task: "improve-project" }} className="inline-flex items-center gap-1.5 text-xs font-medium text-[#090909] hover:underline">
                                <Sparkles className="h-3.5 w-3.5" />
                                Improve description in AI Assistant
                              </Link>
                            </>
                          )}

                          {sectionType === "certifications" && (
                            <>
                              <Input label="Certification Name" name={`items.${idx}.name`} value={item.name} onChange={form.handleChange} onBlur={form.handleBlur} error={fieldErr("name")} required />
                              <Input label="Issuing Organization" name={`items.${idx}.issuer`} value={item.issuer} onChange={form.handleChange} onBlur={form.handleBlur} />
                              <div className="grid grid-cols-2 gap-2">
                                <DatePicker label="Issue Date" name={`items.${idx}.date`} value={item.date} onChange={form.handleChange} onBlur={form.handleBlur} />
                                <Input label="Credential ID" name={`items.${idx}.credentialId`} value={item.credentialId} onChange={form.handleChange} onBlur={form.handleBlur} />
                              </div>
                              <Input label="Credential URL" name={`items.${idx}.url`} value={item.url} onChange={form.handleChange} onBlur={form.handleBlur} error={fieldErr("url")} />
                            </>
                          )}

                          {sectionType === "achievements" && (
                            <>
                              <Input label="Title" name={`items.${idx}.title`} value={item.title} onChange={form.handleChange} onBlur={form.handleBlur} error={fieldErr("title")} required />
                              <div className="grid grid-cols-2 gap-2">
                                <Input label="Organization / Issuer" name={`items.${idx}.issuer`} value={item.issuer} onChange={form.handleChange} onBlur={form.handleBlur} />
                                <DatePicker label="Date" name={`items.${idx}.date`} value={item.date} onChange={form.handleChange} onBlur={form.handleBlur} />
                              </div>
                              <Textarea label="Description" name={`items.${idx}.description`} rows={2} value={item.description} onChange={form.handleChange} onBlur={form.handleBlur} />
                            </>
                          )}

                          {sectionType === "publications" && (
                            <>
                              <Input label="Publication Title" name={`items.${idx}.title`} value={item.title} onChange={form.handleChange} onBlur={form.handleBlur} error={fieldErr("title")} required />
                              <div className="grid grid-cols-2 gap-2">
                                <Input label="Publisher" name={`items.${idx}.publisher`} value={item.publisher} onChange={form.handleChange} onBlur={form.handleBlur} />
                                <DatePicker label="Date" name={`items.${idx}.date`} value={item.date} onChange={form.handleChange} onBlur={form.handleBlur} />
                              </div>
                              <Input label="URL" name={`items.${idx}.url`} value={item.url} onChange={form.handleChange} onBlur={form.handleBlur} error={fieldErr("url")} />
                              <Textarea label="Summary" name={`items.${idx}.description`} rows={2} value={item.description} onChange={form.handleChange} onBlur={form.handleBlur} />
                            </>
                          )}

                          {sectionType === "volunteer" && (
                            <>
                              <Input label="Role" name={`items.${idx}.role`} value={item.role} onChange={form.handleChange} onBlur={form.handleBlur} error={fieldErr("role")} required />
                              <Input label="Organization" name={`items.${idx}.organization`} value={item.organization} onChange={form.handleChange} onBlur={form.handleBlur} error={fieldErr("organization")} required />
                              <div className="grid grid-cols-2 gap-2">
                                <DatePicker label="Start Date" name={`items.${idx}.startDate`} value={item.startDate} onChange={form.handleChange} onBlur={form.handleBlur} />
                                <DatePicker label="End Date" name={`items.${idx}.endDate`} value={item.endDate} onChange={form.handleChange} onBlur={form.handleBlur} disabled={item.currentlyWorking} />
                              </div>
                              <Checkbox label="Currently volunteering here" name={`items.${idx}.currentlyWorking`} checked={item.currentlyWorking} onChange={form.handleChange} />
                              <Textarea label="Description" name={`items.${idx}.description`} rows={3} value={item.description} onChange={form.handleChange} onBlur={form.handleBlur} />
                            </>
                          )}

                          {sectionType === "custom" && (
                            <>
                              <Input label="Entry Title" name={`items.${idx}.title`} value={item.title} onChange={form.handleChange} onBlur={form.handleBlur} error={fieldErr("title")} required />
                              <div className="grid grid-cols-2 gap-2">
                                <Input label="Subtitle / Role" name={`items.${idx}.subtitle`} value={item.subtitle} onChange={form.handleChange} onBlur={form.handleBlur} />
                                <DatePicker label="Date" name={`items.${idx}.date`} value={item.date} onChange={form.handleChange} onBlur={form.handleBlur} />
                              </div>
                              <Textarea label="Description" name={`items.${idx}.description`} rows={3} value={item.description} onChange={form.handleChange} onBlur={form.handleBlur} />
                            </>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}

                <button
                  type="button"
                  onClick={() => {
                    const fresh = createBlankItem(sectionType);
                    push(fresh);
                    setExpandedMap((prev) => ({ ...prev, [fresh.id]: true }));
                  }}
                  className="btn-secondary w-full border-dashed text-xs"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Add {sectionType === "custom" ? "Entry" : section.title.replace(/s$/, "")}</span>
                </button>
              </div>
            )}
          </FieldArray>

          <FormActions submitLabel={`Save ${section.title}`} />
        </form>
      )}
    </Formik>
  );
}

export default SectionItemsForm;
