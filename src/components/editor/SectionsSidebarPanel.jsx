import React, { useState } from "react";
import {
  DndContext,
  PointerSensor,
  KeyboardSensor,
  closestCenter,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import {
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
  arrayMove,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import {
  GripVertical,
  Eye,
  EyeOff,
  Check,
  Plus,
  Trash2,
  User,
  LayoutTemplate,
  List,
} from "lucide-react";
import { RESUME_TEMPLATES, SECTION_TYPES } from "../../constants";
import { SectionIcon } from "../common/UIPrimitives";
import { isSectionFilled, getSectionCount } from "../../utils/resumeHelpers";
import { ResumeThumbnail } from "../resume/ResumeThumbnail";
import { Modal } from "../dialogs/Modal";

function SortableSectionRow({ section, active, filled, count, onSelect, onToggleVisibility, onRemove }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: section.id });
  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    zIndex: isDragging ? 20 : undefined,
  };
  const meta = SECTION_TYPES[section.type] || SECTION_TYPES.custom;

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`group flex items-center gap-1.5 rounded-[8px] border px-2 py-2 text-xs transition-colors ${
        isDragging
          ? "border-[#090909] bg-[#F4F4F7] shadow-sm"
          : active
            ? "border-[#090909] bg-[#090909] text-white"
            : section.visible
              ? "border-[#E5E5E5] bg-white text-[#090909] hover:bg-[#F5F6F8]"
              : "border-dashed border-[#E5E5E5] bg-[#FBFBFB] text-[#BCBCBC]"
      }`}
    >
      <button
        type="button"
        {...attributes}
        {...listeners}
        className={`cursor-grab touch-none p-0.5 active:cursor-grabbing ${active ? "text-[#BCBCBC] hover:text-white" : "text-[#BCBCBC] hover:text-[#090909]"}`}
        aria-label={`Drag to reorder ${section.title}`}
        title="Drag to reorder"
      >
        <GripVertical className="h-3.5 w-3.5" />
      </button>

      <button
        type="button"
        onClick={onSelect}
        className="flex min-w-0 flex-1 items-center gap-2 text-left"
      >
        <SectionIcon name={meta.icon} className="h-3.5 w-3.5 shrink-0" />
        <span className="truncate font-medium">{section.title}</span>
        {filled ? (
          <span
            className={`ml-auto flex h-4 w-4 shrink-0 items-center justify-center rounded-full ${
              active ? "bg-emerald-500/20 text-emerald-300" : "bg-[#f0fdf4] text-[#166534]"
            }`}
            title={`Completed (${count})`}
          >
            <Check className="h-2.5 w-2.5" strokeWidth={2.5} />
          </span>
        ) : (
          <span className={`ml-auto h-2 w-2 shrink-0 rounded-full ${active ? "bg-[#888888]" : "bg-[#C5C5C5]"}`} title="Empty" />
        )}
      </button>

      <button
        type="button"
        onClick={onToggleVisibility}
        className={`rounded p-1 transition-colors ${active ? "text-[#C5C5C5] hover:bg-[#1f1f1f] hover:text-white" : "text-[#BCBCBC] hover:bg-[#F0F0F2] hover:text-[#090909]"}`}
        title={section.visible ? "Hide section" : "Show section"}
        aria-label={section.visible ? `Hide ${section.title}` : `Show ${section.title}`}
      >
        {section.visible ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
      </button>

      {section.type === "custom" && (
        <button
          type="button"
          onClick={onRemove}
          className={`rounded p-1 transition-colors ${active ? "text-[#C5C5C5] hover:bg-red-900/40 hover:text-red-300" : "text-[#BCBCBC] hover:bg-[#fef2f2] hover:text-[#991b1b]"}`}
          title="Remove custom section"
          aria-label={`Remove ${section.title}`}
        >
          <Trash2 className="h-3 w-3" />
        </button>
      )}
    </div>
  );
}

export function SectionsSidebarPanel({
  resume,
  activeSectionKey,
  onSelectSection,
  onReorderSections,
  onToggleVisibility,
  onAddSection,
  onRemoveSection,
  onSwitchTemplate,
}) {
  const [tab, setTab] = useState("sections");
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [customTitle, setCustomTitle] = useState("");

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  const sectionOrder = resume?.sectionOrder || [];

  const handleDragEnd = (event) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const oldIdx = sectionOrder.findIndex((s) => s.id === active.id);
    const newIdx = sectionOrder.findIndex((s) => s.id === over.id);
    if (oldIdx !== -1 && newIdx !== -1) {
      onReorderSections?.(arrayMove(sectionOrder, oldIdx, newIdx));
    }
  };

  const availableOptionalTypes = Object.values(SECTION_TYPES).filter(
    (meta) => meta.type !== "personal" && meta.type !== "custom" && !sectionOrder.some((s) => s.type === meta.type)
  );

  const personalFilled = Boolean(resume?.personal?.fullName && resume?.personal?.email);

  return (
    <div className="flex h-full flex-col">
      {/* Tabs */}
      <div className="grid grid-cols-2 border-b border-[#E5E5E5] bg-white">
        <button
          type="button"
          onClick={() => setTab("sections")}
          className={`flex items-center justify-center gap-1.5 border-b-2 py-2.5 text-xs font-semibold transition-colors ${
            tab === "sections" ? "border-[#090909] text-[#090909]" : "border-transparent text-[#888888] hover:text-[#090909]"
          }`}
        >
          <List className="h-3.5 w-3.5" />
          Sections
        </button>
        <button
          type="button"
          onClick={() => setTab("templates")}
          className={`flex items-center justify-center gap-1.5 border-b-2 py-2.5 text-xs font-semibold transition-colors ${
            tab === "templates" ? "border-[#090909] text-[#090909]" : "border-transparent text-[#888888] hover:text-[#090909]"
          }`}
        >
          <LayoutTemplate className="h-3.5 w-3.5" />
          Templates
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-3 thin-scroll">
        {tab === "sections" ? (
          <div className="space-y-2">
            {/* Fixed Personal Info item */}
            <button
              type="button"
              onClick={() => onSelectSection("personal")}
              className={`flex w-full items-center gap-2 rounded-[8px] border px-2.5 py-2 text-xs font-medium transition-colors ${
                activeSectionKey === "personal"
                  ? "border-[#090909] bg-[#090909] text-white"
                  : "border-[#E5E5E5] bg-white text-[#090909] hover:bg-[#F5F6F8]"
              }`}
            >
              <User className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">Personal Information</span>
              <span
                className={`ml-auto flex h-4 w-4 shrink-0 items-center justify-center rounded-full ${
                  personalFilled
                    ? activeSectionKey === "personal"
                      ? "bg-emerald-500/20 text-emerald-300"
                      : "bg-[#f0fdf4] text-[#166534]"
                    : "bg-amber-100 text-amber-700"
                }`}
              >
                {personalFilled ? <Check className="h-2.5 w-2.5" strokeWidth={2.5} /> : "!"}
              </span>
            </button>

            <div className="pt-1 pb-0.5 text-[10px] font-semibold uppercase tracking-wider text-[#BCBCBC]">
              Drag to reorder
            </div>

            <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
              <SortableContext items={sectionOrder.map((s) => s.id)} strategy={verticalListSortingStrategy}>
                <div className="space-y-1.5">
                  {sectionOrder.map((section) => (
                    <SortableSectionRow
                      key={section.id}
                      section={section}
                      active={activeSectionKey === section.id}
                      filled={isSectionFilled(resume, section)}
                      count={getSectionCount(resume, section)}
                      onSelect={() => onSelectSection(section.id)}
                      onToggleVisibility={() => onToggleVisibility(section.id)}
                      onRemove={() => onRemoveSection(section.id)}
                    />
                  ))}
                </div>
              </SortableContext>
            </DndContext>

            <button
              type="button"
              onClick={() => setAddModalOpen(true)}
              className="btn-secondary mt-3 w-full border-dashed text-xs"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Add Section</span>
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            <p className="text-xs text-[#888888]">
              Switch templates instantly without losing any of your resume data.
            </p>
            <div className="grid grid-cols-1 gap-3">
              {RESUME_TEMPLATES.map((tpl) => {
                const active = resume?.templateId === tpl.id;
                return (
                  <button
                    key={tpl.id}
                    type="button"
                    onClick={() => onSwitchTemplate(tpl.id)}
                    className={`group rounded-[10px] border p-2 text-left transition-colors ${
                      active ? "border-[#090909] bg-[#F5F6F8] ring-1 ring-[#090909]" : "border-[#E5E5E5] bg-white hover:border-[#C5C5C5]"
                    }`}
                  >
                    <div className="flex justify-center overflow-hidden rounded bg-[#F5F6F8] py-1.5">
                      <ResumeThumbnail resume={resume} templateOverride={tpl.id} width={164} />
                    </div>
                    <div className="mt-2 flex items-center justify-between gap-2">
                      <div>
                        <p className="text-xs font-semibold text-[#090909]">{tpl.name}</p>
                        <p className="text-[11px] text-[#888888]">{tpl.category}</p>
                      </div>
                      {active && (
                        <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#090909] text-white">
                          <Check className="h-3 w-3" />
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Add section modal */}
      <Modal
        open={addModalOpen}
        onClose={() => setAddModalOpen(false)}
        title="Add Resume Section"
        description="Add a standard section or create a custom heading."
        size="sm"
      >
        <div className="space-y-4">
          {availableOptionalTypes.length > 0 && (
            <div className="space-y-1.5">
              <p className="text-xs font-semibold uppercase tracking-wide text-[#888888]">Available Sections</p>
              {availableOptionalTypes.map((meta) => (
                <button
                  key={meta.type}
                  type="button"
                  onClick={() => {
                    onAddSection(meta.type, meta.label);
                    setAddModalOpen(false);
                  }}
                  className="flex w-full items-center justify-between rounded-[8px] border border-[#E5E5E5] px-3 py-2 text-left text-sm hover:bg-[#F5F6F8]"
                >
                  <span className="flex items-center gap-2 font-medium text-[#090909]">
                    <SectionIcon name={meta.icon} className="h-4 w-4 text-[#888888]" />
                    {meta.label}
                  </span>
                  <Plus className="h-4 w-4 text-[#BCBCBC]" />
                </button>
              ))}
            </div>
          )}

          <div className="border-t border-[#E5E5E5] pt-3">
            <label className="label-base" htmlFor="custom-section-title">
              Create Custom Section
            </label>
            <div className="flex gap-2">
              <input
                id="custom-section-title"
                type="text"
                value={customTitle}
                onChange={(e) => setCustomTitle(e.target.value)}
                placeholder="e.g. Conferences, Awards, Patents"
                className="input-base"
              />
              <button
                type="button"
                className="btn-primary shrink-0"
                disabled={!customTitle.trim()}
                onClick={() => {
                  onAddSection("custom", customTitle.trim());
                  setCustomTitle("");
                  setAddModalOpen(false);
                }}
              >
                Add
              </button>
            </div>
          </div>
        </div>
      </Modal>
    </div>
  );
}

export default SectionsSidebarPanel;
