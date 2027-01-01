import React, { useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import { Check, Eye, Plus, ArrowRight, Search, Columns, X } from "lucide-react";
import { RESUME_TEMPLATES } from "../constants";
import { createSampleResume } from "../constants/defaultData";
import { updateResumeTemplate } from "../features/resume/resumeSlice";
import { ResumeThumbnail } from "../components/resume/ResumeThumbnail";
import { PaginatedResume } from "../components/resume/PaginatedResume";
import { Badge, EmptyState } from "../components/common/UIPrimitives";
import { Modal } from "../components/dialogs/Modal";
import { useToast } from "../components/common/ToastProvider";

const fallbackFixture = createSampleResume();

const CATEGORY_ORDER = [
  "All",
  "ATS Friendly",
  "Minimalist",
  "Modern",
  "Executive",
  "Technology",
  "Fresher",
  "Creative",
  "Academic",
  "Industry Specific",
];

export function TemplatesPage() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { showToast } = useToast();
  const { resumes, activeResumeId } = useSelector((state) => state.resume);

  const [category, setCategory] = useState("All");
  const [atsFilter, setAtsFilter] = useState("all"); // 'all' | 'high' | 'two-column'
  const [query, setQuery] = useState("");
  const [previewTpl, setPreviewTpl] = useState(null);
  const [compareIds, setCompareIds] = useState([]);
  const [compareOpen, setCompareOpen] = useState(false);

  const activeResume = useMemo(
    () => resumes.find((r) => r.id === activeResumeId) || resumes[0] || fallbackFixture,
    [resumes, activeResumeId]
  );

  const categories = useMemo(() => {
    const present = new Set(RESUME_TEMPLATES.map((t) => t.category));
    return CATEGORY_ORDER.filter((c) => c === "All" || present.has(c));
  }, []);

  const visibleTemplates = useMemo(() => {
    const q = query.trim().toLowerCase();
    return RESUME_TEMPLATES.filter((t) => {
      if (category !== "All" && t.category !== category) return false;
      if (atsFilter === "high" && t.atsSuitability !== "high") return false;
      if (atsFilter === "two-column" && t.defaultLayout !== "two-column") return false;
      if (!q) return true;
      return (
        t.name.toLowerCase().includes(q) ||
        t.category.toLowerCase().includes(q) ||
        t.description.toLowerCase().includes(q) ||
        (t.recommendedFor || "").toLowerCase().includes(q)
      );
    });
  }, [category, atsFilter, query]);

  const compareTemplates = useMemo(
    () => compareIds.map((id) => RESUME_TEMPLATES.find((t) => t.id === id)).filter(Boolean),
    [compareIds]
  );

  const toggleCompare = (tplId) => {
    setCompareIds((prev) => {
      if (prev.includes(tplId)) return prev.filter((id) => id !== tplId);
      if (prev.length >= 3) {
        showToast({ message: "Select up to 3 templates to compare side-by-side.", type: "info" });
        return prev;
      }
      return [...prev, tplId];
    });
  };

  const applyToActive = (tplId) => {
    const realTarget = resumes.find((r) => r.id === activeResumeId) || resumes[0];
    if (!realTarget) {
      navigate("/create", { state: { templateId: tplId } });
      return;
    }
    dispatch(updateResumeTemplate({ id: realTarget.id, templateId: tplId, applyTemplateDefaults: true }));
    showToast({ message: `Applied template to "${realTarget.title}"`, type: "success" });
    navigate(`/editor/${realTarget.id}`);
  };

  return (
    <div className="mx-auto max-w-7xl space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[#090909]">Resume Templates</h1>
          <p className="mt-1 text-sm text-[#888888]">
            {RESUME_TEMPLATES.length} distinct templates across {categories.length - 1} categories, rendered live with your standardized resume data.
          </p>
        </div>

        {compareIds.length > 0 && (
          <div className="flex items-center gap-2">
            <button type="button" onClick={() => setCompareOpen(true)} className="btn-primary text-xs">
              <Columns className="h-3.5 w-3.5" />
              Compare ({compareIds.length})
            </button>
            <button type="button" onClick={() => setCompareIds([])} className="btn-ghost text-xs">
              <X className="h-3.5 w-3.5" />
              Clear
            </button>
          </div>
        )}
      </div>

      {/* Search + ATS filter bar */}
      <div className="panel flex flex-col gap-3 p-3.5">
        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative flex-1 sm:max-w-sm">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[#BCBCBC]" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by template, role, or industry..."
              className="input-base pl-9 py-1.5 text-xs"
              aria-label="Search templates"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={atsFilter}
              onChange={(e) => setAtsFilter(e.target.value)}
              className="input-base w-auto py-1.5 text-xs"
              aria-label="Filter by ATS suitability"
            >
              <option value="all">All Layouts ({RESUME_TEMPLATES.length})</option>
              <option value="high">High ATS Suitability (Single-col)</option>
              <option value="two-column">Two-Column Sidebar Layouts</option>
            </select>
            <span className="text-xs text-[#888888]">
              Showing <strong className="text-[#090909]">{visibleTemplates.length}</strong> of {RESUME_TEMPLATES.length}
            </span>
          </div>
        </div>

        {/* Category pills */}
        <div className="flex flex-wrap gap-1.5 border-t border-[#F0F0F2] pt-2.5">
          {categories.map((cat) => {
            const count =
              cat === "All"
                ? RESUME_TEMPLATES.length
                : RESUME_TEMPLATES.filter((t) => t.category === cat).length;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`whitespace-nowrap rounded-[8px] border px-2.5 py-1 text-xs font-medium transition-colors ${
                  category === cat
                    ? "border-[#090909] bg-[#090909] text-white"
                    : "border-[#E5E5E5] bg-white text-[#888888] hover:bg-[#F5F6F8]"
                }`}
              >
                {cat} <span className={category === cat ? "text-[#C5C5C5]" : "text-[#BCBCBC]"}>({count})</span>
              </button>
            );
          })}
        </div>
      </div>

      {visibleTemplates.length === 0 ? (
        <EmptyState
          icon={Search}
          title="No matching templates"
          description="Try clearing your search query or switching category filters."
          action={
            <button
              type="button"
              className="btn-secondary"
              onClick={() => {
                setQuery("");
                setCategory("All");
                setAtsFilter("all");
              }}
            >
              Reset Filters
            </button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {visibleTemplates.map((tpl) => {
            const isCurrent = activeResume?.templateId === tpl.id && resumes.length > 0;
            const isCompared = compareIds.includes(tpl.id);
            return (
              <div
                key={tpl.id}
                className={`panel flex flex-col overflow-hidden transition-colors ${
                  isCompared ? "border-[#090909] ring-1 ring-[#090909]" : "hover:border-[#C5C5C5]"
                }`}
              >
                <div className="relative flex justify-center border-b border-[#E5E5E5] bg-[#F5F6F8] py-5">
                  <button
                    type="button"
                    onClick={() => setPreviewTpl(tpl)}
                    className="hover:opacity-95"
                    aria-label={`Preview ${tpl.name}`}
                  >
                    <ResumeThumbnail resume={activeResume} templateOverride={tpl.id} width={210} />
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleCompare(tpl.id)}
                    className={`absolute right-2.5 top-2.5 inline-flex items-center gap-1 rounded border px-2 py-0.5 text-[11px] font-medium transition-colors ${
                      isCompared
                        ? "border-[#090909] bg-[#090909] text-white"
                        : "border-[#E5E5E5] bg-white/95 text-[#888888] hover:bg-[#F5F6F8]"
                    }`}
                    title="Select for side-by-side comparison"
                  >
                    <Columns className="h-3 w-3" />
                    {isCompared ? "Selected" : "Compare"}
                  </button>
                </div>

                <div className="flex flex-1 flex-col p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h2 className="text-sm font-semibold text-[#090909]">{tpl.name}</h2>
                      <div className="mt-1.5 flex flex-wrap items-center gap-1">
                        <Badge>{tpl.category}</Badge>
                        <Badge variant={tpl.atsSuitability === "high" ? "green" : "amber"}>
                          {tpl.atsSuitability === "high" ? "Single-col ATS" : "Two-col (Review PDF)"}
                        </Badge>
                        <Badge variant="neutral">
                          {tpl.defaultLayout === "two-column" ? "2-Col" : "1-Col"} · A4/Letter
                        </Badge>
                      </div>
                    </div>
                    {isCurrent && (
                      <Badge variant="blue">
                        <Check className="h-3 w-3" /> Active
                      </Badge>
                    )}
                  </div>

                  <p className="mt-2.5 flex-1 text-xs leading-relaxed text-[#888888]">{tpl.description}</p>
                  {tpl.recommendedFor && (
                    <p className="mt-2 text-[11px] text-[#888888]">
                      <span className="font-medium text-[#090909]">Best for:</span> {tpl.recommendedFor}
                    </p>
                  )}

                  <div className="mt-3.5 flex flex-wrap gap-2 border-t border-[#F0F0F2] pt-3">
                    <button type="button" onClick={() => setPreviewTpl(tpl)} className="btn-secondary flex-1 text-xs py-1.5">
                      <Eye className="h-3.5 w-3.5" />
                      Preview
                    </button>
                    <button type="button" onClick={() => applyToActive(tpl.id)} className="btn-primary flex-1 text-xs py-1.5">
                      Apply
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => navigate("/create", { state: { templateId: tpl.id } })}
                      className="btn-ghost w-full text-xs py-1"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Create new with this template
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Single Template Full Preview Modal */}
      <Modal
        open={Boolean(previewTpl)}
        onClose={() => setPreviewTpl(null)}
        title={previewTpl?.name}
        description={previewTpl?.description}
        size="2xl"
      >
        {previewTpl && (
          <div className="flex flex-col items-center gap-4 rounded-[8px] bg-[#F4F4F7] p-4">
            <PaginatedResume
              resume={{
                ...activeResume,
                templateId: previewTpl.id,
                customization: {
                  ...activeResume.customization,
                  fontFamily: previewTpl.recommendedFont,
                  accentColor: previewTpl.defaultAccent,
                  headingColor: previewTpl.defaultHeading,
                  dividerColor: previewTpl.defaultDivider,
                  layoutMode: "auto",
                },
              }}
              zoom={0.8}
            />
            <div className="flex gap-2">
              <button
                type="button"
                className="btn-primary"
                onClick={() => {
                  const id = previewTpl.id;
                  setPreviewTpl(null);
                  applyToActive(id);
                }}
              >
                Use {previewTpl.name}
              </button>
              <button
                type="button"
                className="btn-secondary"
                onClick={() => {
                  const id = previewTpl.id;
                  setPreviewTpl(null);
                  navigate("/create", { state: { templateId: id } });
                }}
              >
                Create New Resume
              </button>
            </div>
          </div>
        )}
      </Modal>

      {/* Side-by-Side Comparison Modal */}
      <Modal
        open={compareOpen}
        onClose={() => setCompareOpen(false)}
        title={`Compare Templates (${compareTemplates.length})`}
        description="Side-by-side comparison using your current resume content."
        size="2xl"
      >
        <div className={`grid gap-4 ${compareTemplates.length === 1 ? "grid-cols-1" : compareTemplates.length === 2 ? "grid-cols-1 md:grid-cols-2" : "grid-cols-1 md:grid-cols-3"}`}>
          {compareTemplates.map((tpl) => (
            <div key={tpl.id} className="flex flex-col items-center rounded-[8px] border border-[#E5E5E5] bg-[#F5F6F8] p-3">
              <div className="mb-2 w-full text-center">
                <p className="text-sm font-semibold text-[#090909]">{tpl.name}</p>
                <div className="mt-1 flex justify-center gap-1">
                  <Badge>{tpl.category}</Badge>
                  <Badge variant={tpl.atsSuitability === "high" ? "green" : "amber"}>
                    {tpl.atsSuitability === "high" ? "Single-col ATS" : "Two-col"}
                  </Badge>
                </div>
              </div>
              <ResumeThumbnail resume={activeResume} templateOverride={tpl.id} width={250} />
              <p className="mt-2 text-center text-[11px] text-[#888888]">{tpl.recommendedFor}</p>
              <button
                type="button"
                className="btn-primary mt-3 w-full text-xs"
                onClick={() => {
                  setCompareOpen(false);
                  applyToActive(tpl.id);
                }}
              >
                Apply {tpl.name}
              </button>
            </div>
          ))}
        </div>
      </Modal>
    </div>
  );
}

export default TemplatesPage;
