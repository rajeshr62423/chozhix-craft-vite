import React, { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { useReactToPrint } from "react-to-print";
import { Plus, Search, FileText, Edit, Eye, Copy, Trash2, Download, Type, Loader2 } from "lucide-react";
import {
  deleteResume,
  duplicateResume,
  recordExportActivity,
  renameResume,
  setActiveResume,
  setFilterTemplate,
  setSearchQuery,
  setSortBy,
} from "../features/resume/resumeSlice";
import { fetchResumes } from "../features/resume/resumeThunks";
import { calculateCompletionScore, getPageSizeMeta, getTemplateMeta } from "../utils/resumeHelpers";
import { formatRelativeTime } from "../utils/dateUtils";
import { RESUME_TEMPLATES } from "../constants";
import { ResumeThumbnail } from "../components/resume/ResumeThumbnail";
import { PaginatedResume } from "../components/resume/PaginatedResume";
import { Badge, EmptyState, TooltipButton } from "../components/common/UIPrimitives";
import { ConfirmDialog, Modal } from "../components/dialogs/Modal";
import { RenameDialog } from "../components/dialogs/RenameDialog";
import { useToast } from "../components/common/ToastProvider";

export function MyResumesPage() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { showToast } = useToast();
  const { resumes, loading, error, searchQuery, sortBy, filterTemplate } = useSelector((state) => state.resume);

  const [previewResume, setPreviewResume] = useState(null);
  const [renameTarget, setRenameTarget] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [exportTarget, setExportTarget] = useState(null);
  const printRef = useRef(null);

  useEffect(() => {
    dispatch(fetchResumes());
  }, [dispatch]);

  const filtered = useMemo(() => {
    const q = (searchQuery || "").trim().toLowerCase();
    return [...resumes]
      .filter((r) => (filterTemplate === "all" ? true : r.templateId === filterTemplate))
      .filter(
        (r) =>
          !q ||
          r.title.toLowerCase().includes(q) ||
          (r.targetRole || "").toLowerCase().includes(q) ||
          (r.personal?.fullName || "").toLowerCase().includes(q)
      )
      .sort((a, b) => {
        if (sortBy === "title") return a.title.localeCompare(b.title);
        if (sortBy === "createdAt") return new Date(b.createdAt) - new Date(a.createdAt);
        return new Date(b.updatedAt) - new Date(a.updatedAt);
      });
  }, [resumes, searchQuery, filterTemplate, sortBy]);

  const printSize = getPageSizeMeta(exportTarget?.customization?.pageSize || "A4");
  const handlePrint = useReactToPrint({
    contentRef: printRef,
    documentTitle: exportTarget?.title || "Resume",
    pageStyle: `@page { size: ${printSize.cssSize}; margin: 0; }`,
    onAfterPrint: () => {
      if (exportTarget) {
        dispatch(recordExportActivity({ id: exportTarget.id, title: exportTarget.title, format: "PDF" }));
      }
      setExportTarget(null);
    },
    onPrintError: () => {
      showToast({ message: "Unable to export PDF.", type: "error" });
      setExportTarget(null);
    },
  });

  const triggerExport = (resume) => {
    setExportTarget(resume);
    setTimeout(() => {
      if (printRef.current) handlePrint();
    }, 280);
  };

  return (
    <div className="mx-auto max-w-7xl space-y-5">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[#090909]">My Resumes</h1>
          <p className="text-sm text-[#888888]">
            {resumes.length} resume{resumes.length === 1 ? "" : "s"} saved locally and ready to tailor.
          </p>
        </div>
        <Link to="/create" className="btn-primary">
          <Plus className="h-4 w-4" />
          New Resume
        </Link>
      </div>

      {/* Filters */}
      <div className="panel flex flex-col gap-3 p-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 sm:max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[#BCBCBC]" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => dispatch(setSearchQuery(e.target.value))}
            placeholder="Search by title, name, or target role..."
            className="input-base pl-9"
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={filterTemplate}
            onChange={(e) => dispatch(setFilterTemplate(e.target.value))}
            className="input-base w-auto text-xs"
            aria-label="Filter by template"
          >
            <option value="all">All Templates</option>
            {RESUME_TEMPLATES.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </select>
          <select
            value={sortBy}
            onChange={(e) => dispatch(setSortBy(e.target.value))}
            className="input-base w-auto text-xs"
            aria-label="Sort resumes"
          >
            <option value="updatedAt">Recently Modified</option>
            <option value="createdAt">Recently Created</option>
            <option value="title">Title (A–Z)</option>
          </select>
        </div>
      </div>

      {error && (
        <div className="rounded-[8px] border border-[#fef08a] bg-[#fefce8] px-4 py-2.5 text-sm text-[#854d0e]">
          {error} — showing your locally persisted resumes.
        </div>
      )}

      {loading ? (
        <div className="flex items-center justify-center py-16 text-[#888888]">
          <Loader2 className="mr-2 h-5 w-5 animate-spin" />
          Loading resumes...
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={FileText}
          title={resumes.length === 0 ? "You haven't created any resumes yet" : "No resumes match your search"}
          description={
            resumes.length === 0
              ? "Start from scratch or use sample data to explore templates and pagination."
              : "Reset your search terms or template filter to see all resumes."
          }
          action={
            resumes.length === 0 ? (
              <Link to="/create" className="btn-primary">
                <Plus className="h-4 w-4" />
                Create Resume
              </Link>
            ) : (
              <button
                type="button"
                className="btn-secondary"
                onClick={() => {
                  dispatch(setSearchQuery(""));
                  dispatch(setFilterTemplate("all"));
                }}
              >
                Reset Filters
              </button>
            )
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((resume) => {
            const tpl = getTemplateMeta(resume.templateId);
            const completion = calculateCompletionScore(resume);
            return (
              <div key={resume.id} className="panel flex flex-col overflow-hidden transition-colors hover:border-[#C5C5C5]">
                <div className="flex justify-center border-b border-[#E5E5E5] bg-[#F5F6F8] py-5">
                  <button
                    type="button"
                    onClick={() => {
                      dispatch(setActiveResume(resume.id));
                      navigate(`/editor/${resume.id}`);
                    }}
                    className="hover:opacity-90"
                    aria-label={`Edit ${resume.title}`}
                  >
                    <ResumeThumbnail resume={resume} width={185} />
                  </button>
                </div>
                <div className="flex flex-1 flex-col p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h3 className="truncate text-sm font-semibold text-[#090909]">{resume.title}</h3>
                      <p className="mt-0.5 truncate text-xs text-[#888888]">
                        {resume.targetRole || resume.personal?.title || "General resume"}
                      </p>
                    </div>
                    <Badge>{resume.customization?.pageSize || "A4"}</Badge>
                  </div>
                  <div className="mt-2 flex items-center justify-between text-xs text-[#888888]">
                    <span>{tpl.name}</span>
                    <span>Updated {formatRelativeTime(resume.updatedAt)}</span>
                  </div>
                  <div className="mt-2.5 flex items-center gap-2">
                    <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-[#F4F4F7]">
                      <div className="h-full bg-[#090909]" style={{ width: `${completion}%` }} />
                    </div>
                    <span className="text-[11px] font-medium text-[#888888]">{completion}%</span>
                  </div>
                  <div className="mt-3 flex items-center justify-between border-t border-[#F0F0F2] pt-2.5">
                    <button
                      type="button"
                      onClick={() => {
                        dispatch(setActiveResume(resume.id));
                        navigate(`/editor/${resume.id}`);
                      }}
                      className="btn-primary px-3 py-1.5 text-xs"
                    >
                      <Edit className="h-3.5 w-3.5" />
                      Edit
                    </button>
                    <div className="flex items-center">
                      <TooltipButton label="Preview" onClick={() => setPreviewResume(resume)}>
                        <Eye className="h-3.5 w-3.5" />
                      </TooltipButton>
                      <TooltipButton label="Rename" onClick={() => setRenameTarget(resume)}>
                        <Type className="h-3.5 w-3.5" />
                      </TooltipButton>
                      <TooltipButton
                        label="Duplicate"
                        onClick={() => {
                          dispatch(duplicateResume(resume.id));
                          showToast({ message: "Resume duplicated", type: "success" });
                        }}
                      >
                        <Copy className="h-3.5 w-3.5" />
                      </TooltipButton>
                      <TooltipButton label="Download PDF" onClick={() => triggerExport(resume)}>
                        <Download className="h-3.5 w-3.5" />
                      </TooltipButton>
                      <TooltipButton
                        label="Delete"
                        className="btn-icon text-[#BCBCBC] hover:bg-[#fef2f2] hover:text-[#991b1b]"
                        onClick={() => setDeleteTarget(resume)}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </TooltipButton>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {exportTarget && (
        <div className="fixed -left-[12000px] top-0" aria-hidden="true">
          <PaginatedResume resume={exportTarget} printRef={printRef} showPageLabels={false} />
        </div>
      )}

      <Modal open={Boolean(previewResume)} onClose={() => setPreviewResume(null)} title={previewResume?.title} size="2xl">
        {previewResume && (
          <div className="flex flex-col items-center gap-4 rounded-[8px] bg-[#F4F4F7] p-4">
            <PaginatedResume resume={previewResume} zoom={0.82} />
          </div>
        )}
      </Modal>

      <RenameDialog
        open={Boolean(renameTarget)}
        onClose={() => setRenameTarget(null)}
        initialTitle={renameTarget?.title}
        onRename={(newTitle) => {
          dispatch(renameResume({ id: renameTarget.id, title: newTitle }));
          showToast({ message: "Resume renamed", type: "success" });
        }}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title="Delete resume?"
        message={`Permanently delete "${deleteTarget?.title}"? This cannot be undone.`}
        confirmLabel="Delete Resume"
        onConfirm={() => {
          dispatch(deleteResume(deleteTarget.id));
          showToast({ message: "Resume deleted", type: "info" });
        }}
      />
    </div>
  );
}

export default MyResumesPage;
