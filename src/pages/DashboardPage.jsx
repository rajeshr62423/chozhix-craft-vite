import React, { useMemo, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { useReactToPrint } from "react-to-print";
import {
  Plus,
  Search,
  FileText,
  Edit,
  Eye,
  Copy,
  Trash2,
  Download,
  Type,
  Clock,
  LayoutTemplate,
  ClipboardCheck,
  Mail,
} from "lucide-react";
import {
  deleteResume,
  duplicateResume,
  renameResume,
  recordExportActivity,
  setActiveResume,
} from "../features/resume/resumeSlice";
import { RESUME_TEMPLATES } from "../constants";
import { calculateCompletionScore, getPageSizeMeta, getTemplateMeta } from "../utils/resumeHelpers";
import { formatRelativeTime } from "../utils/dateUtils";
import { ResumeThumbnail } from "../components/resume/ResumeThumbnail";
import { PaginatedResume } from "../components/resume/PaginatedResume";
import { Badge, EmptyState, TooltipButton } from "../components/common/UIPrimitives";
import { ConfirmDialog, Modal } from "../components/dialogs/Modal";
import { RenameDialog } from "../components/dialogs/RenameDialog";
import { useToast } from "../components/common/ToastProvider";

export function DashboardPage() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { showToast } = useToast();
  const { resumes, activities } = useSelector((state) => state.resume);
  const coverLetterCount = useSelector((state) => state.coverLetter.items.length);
  const latestAtsScore = useSelector((state) => state.ats.evaluations[0]?.overallScore ?? null);
  const settings = useSelector((state) => state.settings);

  const [query, setQuery] = useState("");
  const [templateFilter, setTemplateFilter] = useState("all");
  const [previewResume, setPreviewResume] = useState(null);
  const [renameTarget, setRenameTarget] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [exportTarget, setExportTarget] = useState(null);
  const printRef = useRef(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return [...resumes]
      .filter((r) => (templateFilter === "all" ? true : r.templateId === templateFilter))
      .filter(
        (r) =>
          !q ||
          r.title.toLowerCase().includes(q) ||
          (r.targetRole || "").toLowerCase().includes(q) ||
          (r.personal?.fullName || "").toLowerCase().includes(q)
      )
      .sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt));
  }, [resumes, query, templateFilter]);

  const recentResumes = filtered.slice(0, 6);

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
      showToast({ message: "PDF export failed. Please try printing from the editor.", type: "error" });
      setExportTarget(null);
    },
  });

  const triggerExport = (resume) => {
    setExportTarget(resume);
    setTimeout(() => {
      if (printRef.current) {
        handlePrint();
      }
    }, 280);
  };

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      {/* Welcome header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#888888]">
            Chozhix-Craft · Craft Your Career. Shape Your Future.
          </p>
          <h1 className="heading-page mt-1">
            {settings.userName?.trim()
              ? `Welcome back, ${settings.userName.trim().split(" ")[0]}`
              : "Welcome back"}
          </h1>
          <p className="mt-1 text-[14px] font-normal text-[#888888]">
            Manage your resumes, switch templates freely, and export paginated PDFs.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link to="/cover-letters" className="btn-secondary">
            <Mail className="h-4 w-4" />
            <span>Cover Letter</span>
          </Link>
          <Link to="/create" className="btn-primary">
            <Plus className="h-4 w-4" />
            <span>Create Resume</span>
          </Link>
        </div>
      </div>

      {/* Summary metrics */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="panel flex items-center justify-between p-4">
          <div>
            <p className="text-xs font-medium text-[#888888]">Total Resumes</p>
            <p className="mt-1 text-2xl font-semibold text-[#090909]">{resumes.length}</p>
          </div>
          <div className="flex h-9 w-9 items-center justify-center rounded-[8px] border border-[#E5E5E5] bg-[#F5F6F8] text-[#888888]">
            <FileText className="h-4 w-4" />
          </div>
        </div>
        <div className="panel flex items-center justify-between p-4">
          <div>
            <p className="text-xs font-medium text-[#888888]">Cover Letters</p>
            <p className="mt-1 text-2xl font-semibold text-[#090909]">{coverLetterCount}</p>
          </div>
          <div className="flex h-9 w-9 items-center justify-center rounded-[8px] border border-[#E5E5E5] bg-[#F5F6F8] text-[#888888]">
            <Mail className="h-4 w-4" />
          </div>
        </div>
        <Link to="/templates" className="panel flex items-center justify-between p-4 transition-colors hover:bg-[#F5F6F8]">
          <div>
            <p className="text-xs font-medium text-[#888888]">Templates Ready</p>
            <p className="mt-1 text-2xl font-semibold text-[#090909]">{RESUME_TEMPLATES.length}</p>
          </div>
          <div className="flex h-9 w-9 items-center justify-center rounded-[8px] border border-[#E5E5E5] bg-[#F5F6F8] text-[#888888]">
            <LayoutTemplate className="h-4 w-4" />
          </div>
        </Link>
        <Link to="/ats-analyzer" className="panel flex items-center justify-between p-4 transition-colors hover:bg-[#F5F6F8]">
          <div>
            <p className="text-xs font-medium text-[#888888]">ATS Evaluator</p>
            <p className="mt-1 text-sm font-semibold text-[#090909]">
              {latestAtsScore !== null ? `Latest: ${latestAtsScore}/100` : "Evaluate Resume"}
            </p>
          </div>
          <div className="flex h-9 w-9 items-center justify-center rounded-[8px] border border-[#E5E5E5] bg-[#F5F6F8] text-[#888888]">
            <ClipboardCheck className="h-4 w-4" />
          </div>
        </Link>
      </div>

      {/* Main grid: Resumes + Recent Activity */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <div className="space-y-4 xl:col-span-2">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <h2 className="text-base font-semibold text-[#090909]">Recently Edited Resumes</h2>
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative flex-1 sm:w-52 sm:flex-none">
                <Search className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-[#BCBCBC]" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search resumes..."
                  className="input-base pl-8 py-1.5 text-xs"
                  aria-label="Search resumes"
                />
              </div>
              <select
                value={templateFilter}
                onChange={(e) => setTemplateFilter(e.target.value)}
                className="input-base w-auto py-1.5 text-xs"
                aria-label="Filter by template"
              >
                <option value="all">All Templates ({RESUME_TEMPLATES.length})</option>
                {RESUME_TEMPLATES.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {recentResumes.length === 0 ? (
            <EmptyState
              icon={FileText}
              title={resumes.length === 0 ? "No resumes yet" : "No matching resumes"}
              description={
                resumes.length === 0
                  ? "Create your first resume using one of six professional templates."
                  : "Try adjusting your search query or template filter."
              }
              action={
                resumes.length === 0 ? (
                  <Link to="/create" className="btn-primary">
                    <Plus className="h-4 w-4" />
                    Create Your First Resume
                  </Link>
                ) : (
                  <button
                    type="button"
                    className="btn-secondary"
                    onClick={() => {
                      setQuery("");
                      setTemplateFilter("all");
                    }}
                  >
                    Clear filters
                  </button>
                )
              }
            />
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {recentResumes.map((resume) => {
                const tpl = getTemplateMeta(resume.templateId);
                const completion = calculateCompletionScore(resume);
                return (
                  <div key={resume.id} className="panel flex flex-col overflow-hidden transition-colors hover:border-[#C5C5C5]">
                    <div className="flex justify-center border-b border-[#E5E5E5] bg-[#F5F6F8] py-4">
                      <button
                        type="button"
                        onClick={() => {
                          dispatch(setActiveResume(resume.id));
                          navigate(`/editor/${resume.id}`);
                        }}
                        className="transition-opacity hover:opacity-90"
                        aria-label={`Open ${resume.title} in editor`}
                      >
                        <ResumeThumbnail resume={resume} width={170} />
                      </button>
                    </div>
                    <div className="flex flex-1 flex-col p-4">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <h3 className="truncate text-sm font-semibold text-[#090909]">{resume.title}</h3>
                          <p className="mt-0.5 truncate text-xs text-[#888888]">
                            {resume.targetRole || resume.personal?.title || "No target role"}
                          </p>
                        </div>
                        <Badge>{tpl.name}</Badge>
                      </div>

                      <div className="mt-3 flex items-center justify-between text-[11px] text-[#888888]">
                        <span className="inline-flex items-center gap-1">
                          <Clock className="h-3 w-3" />
                          {formatRelativeTime(resume.updatedAt)}
                        </span>
                        <span>{completion}% complete</span>
                      </div>
                      <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-[#F4F4F7]">
                        <div className="h-full bg-[#090909]" style={{ width: `${completion}%` }} />
                      </div>

                      <div className="mt-3.5 flex items-center justify-between gap-1 border-t border-[#F0F0F2] pt-2.5">
                        <button
                          type="button"
                          onClick={() => {
                            dispatch(setActiveResume(resume.id));
                            navigate(`/editor/${resume.id}`);
                          }}
                          className="btn-ghost px-2 py-1 text-xs font-semibold text-[#090909]"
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

          {resumes.length > 6 && (
            <div className="text-right">
              <Link to="/resumes" className="text-xs font-medium text-[#090909] hover:underline">
                View all {resumes.length} resumes →
              </Link>
            </div>
          )}
        </div>

        {/* Recent Activity */}
        <div className="space-y-4">
          <h2 className="text-base font-semibold text-[#090909]">Recent Activity</h2>
          <div className="panel divide-y divide-[#F0F0F2]">
            {activities.length === 0 ? (
              <div className="p-6 text-center text-sm text-[#888888]">No recent activity recorded.</div>
            ) : (
              activities.slice(0, 8).map((act) => (
                <div key={act.id} className="flex items-start justify-between gap-3 px-4 py-3">
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-[#090909]">{act.action}</p>
                    <p className="truncate text-xs text-[#888888]">{act.resumeTitle}</p>
                  </div>
                  <span className="shrink-0 text-[11px] text-[#BCBCBC]">{formatRelativeTime(act.timestamp)}</span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Offscreen print container for quick PDF download */}
      {exportTarget && (
        <div className="fixed -left-[12000px] top-0" aria-hidden="true">
          <PaginatedResume resume={exportTarget} printRef={printRef} showPageLabels={false} />
        </div>
      )}

      {/* Preview Modal */}
      <Modal
        open={Boolean(previewResume)}
        onClose={() => setPreviewResume(null)}
        title={previewResume?.title || "Resume Preview"}
        size="2xl"
      >
        {previewResume && (
          <div className="flex flex-col items-center gap-4 bg-[#F4F4F7] p-4 rounded-[8px]">
            <PaginatedResume resume={previewResume} zoom={0.82} />
            <div className="flex gap-2">
              <button
                type="button"
                className="btn-primary"
                onClick={() => {
                  const id = previewResume.id;
                  setPreviewResume(null);
                  dispatch(setActiveResume(id));
                  navigate(`/editor/${id}`);
                }}
              >
                <Edit className="h-4 w-4" />
                Open in Editor
              </button>
              <button type="button" className="btn-secondary" onClick={() => triggerExport(previewResume)}>
                <Download className="h-4 w-4" />
                Download PDF
              </button>
            </div>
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
        message={`"${deleteTarget?.title}" will be permanently removed from your workspace. This action cannot be undone.`}
        confirmLabel="Delete Resume"
        onConfirm={() => {
          dispatch(deleteResume(deleteTarget.id));
          showToast({ message: "Resume deleted", type: "info" });
        }}
      />
    </div>
  );
}

export default DashboardPage;
