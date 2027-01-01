import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { useReactToPrint } from "react-to-print";
import { v4 as uuidv4 } from "uuid";
import {
  ArrowLeft,
  Save,
  Undo2,
  Redo2,
  Download,
  Printer,
  Eye,
  ZoomIn,
  ZoomOut,
  ChevronLeft,
  ChevronRight,
  Palette,
  FileEdit,
  Copy,
  Trash2,
  Check,
  AlertTriangle,
  Loader2,
  Layers,
  Type,
  Maximize2,
  Camera,
} from "lucide-react";
import {
  addSection,
  deleteResume,
  duplicateResume,
  markSaved,
  recordExportActivity,
  removeSection,
  renameResume,
  reorderSections,
  setActiveResume,
  toggleSectionVisibility,
  undo,
  redo,
  updateCustomization,
  updatePersonalInfo,
  updateResumeTemplate,
  updateSectionItems,
  updateSummary,
} from "../features/resume/resumeSlice";
import { saveResumeAsync } from "../features/resume/resumeThunks";
import { getPageSizeMeta, getSectionItems } from "../utils/resumeHelpers";
import { formatRelativeTime } from "../utils/dateUtils";
import { SectionsSidebarPanel } from "../components/editor/SectionsSidebarPanel";
import { PersonalInfoForm } from "../components/editor/PersonalInfoForm";
import { SummaryForm } from "../components/editor/SummaryForm";
import { SectionItemsForm } from "../components/editor/SectionItemsForm";
import { CustomizationPanel } from "../components/editor/CustomizationPanel";
import { PaginatedResume } from "../components/resume/PaginatedResume";
import { TooltipButton } from "../components/common/UIPrimitives";
import { ConfirmDialog } from "../components/dialogs/Modal";
import { RenameDialog } from "../components/dialogs/RenameDialog";
import { AdvancedExportModal } from "../components/dialogs/AdvancedExportModal";
import { addVersionSnapshot } from "../features/versions/versionsSlice";
import { useToast } from "../components/common/ToastProvider";
import { BrandLogo } from "../components/common/BrandLogo";
import { firestoreService } from "../services/firestoreService";

export function EditorPage() {
  const { id } = useParams();
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { showToast } = useToast();

  const { resumes, history, dirty, saveStatus, lastSavedAt } = useSelector((state) => state.resume);
  const settings = useSelector((state) => state.settings);
  const authUser = useSelector((state) => state.auth.user);

  const resume = useMemo(() => resumes.find((r) => r.id === id) || null, [resumes, id]);

  const [activeSectionKey, setActiveSectionKey] = useState("personal");
  const [rightTab, setRightTab] = useState("content"); // 'content' | 'design'
  const [mobilePanel, setMobilePanel] = useState("preview"); // 'sections' | 'preview' | 'edit'
  const [zoom, setZoom] = useState(0.8);
  const [viewMode, setViewMode] = useState("all"); // 'all' | 'single'
  const [currentPage, setCurrentPage] = useState(1);
  const [paginationInfo, setPaginationInfo] = useState({ pageCount: 1, fitsOnePage: true, overflowPx: 0, compactWarning: false });
  const [isExporting, setIsExporting] = useState(false);
  const [exportPreviewOpen, setExportPreviewOpen] = useState(false);
  const [renameOpen, setRenameOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);

  const printRef = useRef(null);

  useEffect(() => {
    if (id) {
      dispatch(setActiveResume(id));
    }
  }, [id, dispatch]);

  // Keep active page within bounds
  useEffect(() => {
    if (currentPage > paginationInfo.pageCount) {
      setCurrentPage(paginationInfo.pageCount);
    }
  }, [paginationInfo.pageCount, currentPage]);

  // Automatic saving respecting settings (local + Firestore when signed in)
  useEffect(() => {
    if (!resume || !dirty || !settings.autoSaveEnabled) return;
    const delayMs = Math.max(1000, (settings.autoSaveIntervalSec || 3) * 1000);
    const timer = setTimeout(() => {
      dispatch(markSaved({ resume, log: false }));
      if (authUser?.uid && firestoreService.isConfigured()) {
        firestoreService.saveResume(authUser.uid, resume).catch(() => {});
      }
    }, delayMs);
    return () => clearTimeout(timer);
  }, [resume, dirty, settings.autoSaveEnabled, settings.autoSaveIntervalSec, authUser?.uid, dispatch]);

  const handleManualSave = useCallback(() => {
    if (!resume) return;
    const cloudSave =
      authUser?.uid && firestoreService.isConfigured()
        ? firestoreService.saveResume(authUser.uid, resume)
        : null;

    dispatch(saveResumeAsync(resume))
      .unwrap()
      .then(async () => {
        if (cloudSave) await cloudSave;
        dispatch(markSaved({ resume, log: true }));
        showToast({
          message: cloudSave ? "Saved locally & synced to Firestore" : "Resume saved",
          type: "success",
        });
      })
      .catch(() => {
        dispatch(markSaved({ resume, log: true }));
        showToast({ message: "Saved locally in your browser", type: "info" });
      });
  }, [resume, authUser?.uid, dispatch, showToast]);

  // Keyboard shortcuts: Ctrl/Cmd+S, Ctrl/Cmd+Z, Ctrl/Cmd+Shift+Z / Y
  useEffect(() => {
    const onKeyDown = (e) => {
      const tag = (e.target?.tagName || "").toLowerCase();
      const isInput = tag === "input" || tag === "textarea" || tag === "select";
      const mod = e.metaKey || e.ctrlKey;

      if (mod && e.key.toLowerCase() === "s") {
        e.preventDefault();
        handleManualSave();
        return;
      }
      if (!isInput && mod && e.key.toLowerCase() === "z") {
        e.preventDefault();
        if (e.shiftKey) {
          dispatch(redo(resume?.id));
        } else {
          dispatch(undo(resume?.id));
        }
      }
      if (!isInput && mod && e.key.toLowerCase() === "y") {
        e.preventDefault();
        dispatch(redo(resume?.id));
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [handleManualSave, dispatch, resume?.id]);

  const pageSize = getPageSizeMeta(resume?.customization?.pageSize || "A4");

  const runPrint = useReactToPrint({
    contentRef: printRef,
    documentTitle: resume?.title || "Resume",
    pageStyle: `@page { size: ${pageSize.cssSize}; margin: 0; }`,
    onBeforePrint: () => {
      setIsExporting(true);
      return Promise.resolve();
    },
    onAfterPrint: () => {
      setIsExporting(false);
      if (resume) {
        dispatch(recordExportActivity({ id: resume.id, title: resume.title, format: "PDF" }));
      }
    },
    onPrintError: (_loc, err) => {
      setIsExporting(false);
      showToast({
        message: err?.message || "Failed to generate PDF. Please try again.",
        type: "error",
      });
    },
  });

  const handleDownloadPdf = () => {
    if (!printRef.current) {
      showToast({ message: "Preview is not ready yet. Please wait a moment.", type: "error" });
      return;
    }
    setIsExporting(true);
    try {
      // Temporarily force all pages to be mounted inside printRef
      const prevMode = viewMode;
      if (prevMode !== "all") {
        setViewMode("all");
        setTimeout(() => {
          runPrint();
        }, 120);
      } else {
        runPrint();
      }
    } catch {
      setIsExporting(false);
      showToast({ message: "PDF export failed. Please check browser print permissions.", type: "error" });
    }
  };

  const handlePaginationChange = useCallback((info) => {
    setPaginationInfo((prev) =>
      prev.pageCount === info.pageCount &&
      prev.fitsOnePage === info.fitsOnePage &&
      prev.overflowPx === info.overflowPx &&
      prev.compactWarning === info.compactWarning
        ? prev
        : info
    );
  }, []);

  if (!resume) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#F5F6F8] p-6 text-center">
        <div className="mb-5">
          <BrandLogo variant="dark" size="md" />
        </div>
        <h1 className="text-xl font-semibold text-[#090909]">Resume not found</h1>
        <p className="mt-1 text-sm text-[#888888]">This resume may have been deleted or the link is invalid.</p>
        <button type="button" onClick={() => navigate("/resumes")} className="btn-primary mt-5">
          <ArrowLeft className="h-4 w-4" />
          Back to My Resumes
        </button>
      </div>
    );
  }

  const activeSection =
    activeSectionKey === "personal"
      ? null
      : (resume.sectionOrder || []).find((s) => s.id === activeSectionKey) || null;

  return (
    <div className="flex h-screen flex-col overflow-hidden bg-[#F4F4F7] text-[#090909]">
      {/* Top editor toolbar */}
      <header className="no-print flex h-14 shrink-0 items-center justify-between gap-2 border-b border-[#E5E5E5] bg-white px-3 sm:px-4">
        <div className="flex min-w-0 items-center gap-2">
          <div className="hidden pr-1 sm:flex">
            <BrandLogo variant="dark" layout="icon" size="sm" />
          </div>
          <TooltipButton label="Back to Dashboard" onClick={() => navigate("/resumes")} className="btn-icon">
            <ArrowLeft className="h-4 w-4" />
          </TooltipButton>

          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setRenameOpen(true)}
                className="truncate max-w-[160px] sm:max-w-[260px] rounded px-1.5 py-0.5 text-sm font-semibold text-[#090909] hover:bg-[#F4F4F7]"
                title="Click to rename"
              >
                {resume.title}
              </button>
              <button
                type="button"
                onClick={() => setRenameOpen(true)}
                className="btn-icon h-6 w-6"
                aria-label="Rename resume"
                title="Rename"
              >
                <Type className="h-3 w-3" />
              </button>
            </div>
            <div className="flex items-center gap-1.5 px-1.5 text-[11px] text-[#888888]">
              {saveStatus === "saving" ? (
                <>
                  <Loader2 className="h-3 w-3 animate-spin" />
                  <span>Saving...</span>
                </>
              ) : dirty ? (
                <>
                  <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
                  <span>Unsaved changes</span>
                </>
              ) : (
                <>
                  <Check className="h-3 w-3 text-[#166534]" />
                  <span>Saved {lastSavedAt ? formatRelativeTime(lastSavedAt) : "locally"}</span>
                </>
              )}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1 sm:gap-1.5">
          <div className="hidden items-center border-r border-[#E5E5E5] pr-1.5 sm:flex">
            <TooltipButton
              label="Undo (Ctrl+Z)"
              disabled={history.past.length === 0}
              onClick={() => dispatch(undo(resume.id))}
            >
              <Undo2 className="h-4 w-4" />
            </TooltipButton>
            <TooltipButton
              label="Redo (Ctrl+Shift+Z)"
              disabled={history.future.length === 0}
              onClick={() => dispatch(redo(resume.id))}
            >
              <Redo2 className="h-4 w-4" />
            </TooltipButton>
          </div>

          <TooltipButton
            label="Save version snapshot"
            className="btn-icon hidden md:inline-flex"
            onClick={() => {
              const snapId = uuidv4();
              const now = new Date().toISOString();
              const snapRecord = {
                id: snapId,
                resumeId: resume.id,
                versionName: `${resume.title} — ${new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}`,
                versionDescription: "Manual snapshot saved from Resume Editor",
                snapshotType: "manual",
                templateId: resume.templateId,
                atsScore: null,
                resumeData: JSON.parse(JSON.stringify(resume)),
                createdAt: now,
                updatedAt: now,
              };
              dispatch(addVersionSnapshot({ ...snapRecord, resume }));
              if (authUser?.uid && firestoreService.isConfigured()) {
                firestoreService.saveResumeVersion(authUser.uid, snapRecord).catch(() => {});
              }
              showToast({ message: "Snapshot saved to Version History", type: "success" });
            }}
          >
            <Camera className="h-4 w-4" />
          </TooltipButton>

          <TooltipButton label="Duplicate resume" className="btn-icon hidden md:inline-flex" onClick={() => {
            dispatch(duplicateResume(resume.id));
            showToast({ message: "Resume duplicated", type: "success" });
          }}>
            <Copy className="h-4 w-4" />
          </TooltipButton>

          <TooltipButton label="Delete resume" className="btn-icon hidden md:inline-flex hover:bg-[#fef2f2] hover:text-[#991b1b]" onClick={() => setDeleteOpen(true)}>
            <Trash2 className="h-4 w-4" />
          </TooltipButton>

          <button type="button" onClick={handleManualSave} className="btn-secondary px-2.5 py-1.5 text-xs">
            <Save className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Save</span>
          </button>

          <button type="button" onClick={() => setExportPreviewOpen(true)} className="btn-secondary hidden px-2.5 py-1.5 text-xs sm:inline-flex">
            <Eye className="h-3.5 w-3.5" />
            <span className="hidden lg:inline">Export (PDF/DOCX)</span>
          </button>

          <TooltipButton label="Print resume" className="btn-icon hidden sm:inline-flex" onClick={handleDownloadPdf}>
            <Printer className="h-4 w-4" />
          </TooltipButton>

          <button type="button" onClick={handleDownloadPdf} disabled={isExporting} className="btn-primary px-3 py-1.5 text-xs">
            {isExporting ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Download className="h-3.5 w-3.5" />}
            <span>{isExporting ? "Exporting..." : "Download PDF"}</span>
          </button>
        </div>
      </header>

      {/* Mobile panel switcher */}
      <div className="no-print grid grid-cols-3 border-b border-[#E5E5E5] bg-white lg:hidden">
        {[
          { id: "sections", label: "Sections", icon: Layers },
          { id: "preview", label: "Preview", icon: Eye },
          { id: "edit", label: "Edit / Style", icon: FileEdit },
        ].map((tab) => {
          const Icon = tab.icon;
          const active = mobilePanel === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setMobilePanel(tab.id)}
              className={`flex items-center justify-center gap-1.5 border-b-2 py-2.5 text-xs font-semibold ${
                active ? "border-[#090909] text-[#090909]" : "border-transparent text-[#888888]"
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Three-panel body */}
      <div className="flex min-h-0 flex-1 overflow-hidden">
        {/* LEFT PANEL: Sections & Templates */}
        <aside
          className={`no-print w-full shrink-0 border-r border-[#E5E5E5] bg-white lg:block lg:w-64 ${
            mobilePanel === "sections" ? "block" : "hidden"
          }`}
        >
          <SectionsSidebarPanel
            resume={resume}
            activeSectionKey={activeSectionKey}
            onSelectSection={(key) => {
              setActiveSectionKey(key);
              setRightTab("content");
              setMobilePanel("edit");
            }}
            onReorderSections={(order) => dispatch(reorderSections({ id: resume.id, sectionOrder: order }))}
            onToggleVisibility={(sectionId) => dispatch(toggleSectionVisibility({ id: resume.id, sectionId }))}
            onAddSection={(type, title) => {
              dispatch(addSection({ id: resume.id, type, title }));
              showToast({ message: `Added "${title}" section`, type: "success" });
            }}
            onRemoveSection={(sectionId) => {
              dispatch(removeSection({ id: resume.id, sectionId }));
              if (activeSectionKey === sectionId) setActiveSectionKey("personal");
            }}
            onSwitchTemplate={(tplId) => {
              dispatch(updateResumeTemplate({ id: resume.id, templateId: tplId, applyTemplateDefaults: true }));
              showToast({ message: "Template updated — all content preserved", type: "success" });
            }}
          />
        </aside>

        {/* CENTER PANEL: Live Paginated Preview */}
        <section
          className={`flex min-w-0 flex-1 flex-col bg-[#F4F4F7] ${
            mobilePanel === "preview" ? "flex" : "hidden lg:flex"
          }`}
        >
          {/* Preview Controls Bar */}
          <div className="no-print flex flex-wrap items-center justify-between gap-2 border-b border-[#E5E5E5] bg-white px-3 py-1.5 text-xs">
            <div className="flex items-center gap-2">
              <span className="font-medium text-[#888888]">
                {pageSize.label} · {paginationInfo.pageCount} {paginationInfo.pageCount === 1 ? "page" : "pages"}
              </span>
              {paginationInfo.compactWarning && (
                <span className="inline-flex items-center gap-1 rounded border border-[#fef08a] bg-[#fefce8] px-2 py-0.5 text-[11px] font-medium text-[#854d0e]">
                  <AlertTriangle className="h-3 w-3" />
                  Content exceeds 1 page
                </span>
              )}
            </div>

            <div className="flex items-center gap-2">
              {/* Page view toggle */}
              <div className="flex items-center rounded-[8px] border border-[#E5E5E5] bg-[#F5F6F8] p-0.5">
                <button
                  type="button"
                  onClick={() => setViewMode("all")}
                  className={`rounded px-2 py-0.5 text-[11px] font-medium ${viewMode === "all" ? "bg-white text-[#090909] shadow-xs" : "text-[#888888]"}`}
                >
                  All
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode("single")}
                  className={`rounded px-2 py-0.5 text-[11px] font-medium ${viewMode === "single" ? "bg-white text-[#090909] shadow-xs" : "text-[#888888]"}`}
                >
                  Single
                </button>
              </div>

              {viewMode === "single" && (
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    disabled={currentPage <= 1}
                    onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                    className="btn-icon h-6 w-6"
                    aria-label="Previous page"
                  >
                    <ChevronLeft className="h-3.5 w-3.5" />
                  </button>
                  <span className="font-semibold text-[11px] text-[#090909]">
                    {currentPage}/{paginationInfo.pageCount}
                  </span>
                  <button
                    type="button"
                    disabled={currentPage >= paginationInfo.pageCount}
                    onClick={() => setCurrentPage((p) => Math.min(paginationInfo.pageCount, p + 1))}
                    className="btn-icon h-6 w-6"
                    aria-label="Next page"
                  >
                    <ChevronRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              )}

              {/* Zoom Controls */}
              <div className="flex items-center gap-0.5 border-l border-[#E5E5E5] pl-2">
                <TooltipButton label="Zoom out" className="btn-icon h-6 w-6" onClick={() => setZoom((z) => Math.max(0.4, Math.round((z - 0.1) * 10) / 10))}>
                  <ZoomOut className="h-3.5 w-3.5" />
                </TooltipButton>
                <span className="w-10 text-center font-semibold text-[11px] text-[#090909]">{Math.round(zoom * 100)}%</span>
                <TooltipButton label="Zoom in" className="btn-icon h-6 w-6" onClick={() => setZoom((z) => Math.min(1.4, Math.round((z + 0.1) * 10) / 10))}>
                  <ZoomIn className="h-3.5 w-3.5" />
                </TooltipButton>
                <TooltipButton label="Reset zoom (80%)" className="btn-icon h-6 w-6" onClick={() => setZoom(0.8)}>
                  <Maximize2 className="h-3 w-3" />
                </TooltipButton>
              </div>
            </div>
          </div>

          {/* Scrollable Preview Canvas */}
          <div className="flex-1 overflow-auto p-6 thin-scroll">
            <div className="flex justify-center">
              <div
                style={{
                  width: `${Math.round(pageSize.widthPx * zoom)}px`,
                  minHeight: `${Math.round(pageSize.heightPx * zoom)}px`,
                }}
              >
                <PaginatedResume
                  resume={resume}
                  zoom={zoom}
                  activePage={viewMode === "single" ? currentPage : null}
                  onPaginationChange={handlePaginationChange}
                  printRef={printRef}
                />
              </div>
            </div>
          </div>
        </section>

        {/* RIGHT PANEL: Content Editing & Customization */}
        <aside
          className={`no-print flex w-full shrink-0 flex-col border-l border-[#E5E5E5] bg-white lg:flex lg:w-[340px] xl:w-[380px] ${
            mobilePanel === "edit" ? "flex" : "hidden"
          }`}
        >
          <div className="grid grid-cols-2 border-b border-[#E5E5E5] bg-white">
            <button
              type="button"
              onClick={() => setRightTab("content")}
              className={`flex items-center justify-center gap-1.5 border-b-2 py-2.5 text-xs font-semibold ${
                rightTab === "content" ? "border-[#090909] text-[#090909]" : "border-transparent text-[#888888] hover:text-[#090909]"
              }`}
            >
              <FileEdit className="h-3.5 w-3.5" />
              Content
            </button>
            <button
              type="button"
              onClick={() => setRightTab("design")}
              className={`flex items-center justify-center gap-1.5 border-b-2 py-2.5 text-xs font-semibold ${
                rightTab === "design" ? "border-[#090909] text-[#090909]" : "border-transparent text-[#888888] hover:text-[#090909]"
              }`}
            >
              <Palette className="h-3.5 w-3.5" />
              Design
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-4 thin-scroll">
            {rightTab === "design" ? (
              <CustomizationPanel
                customization={resume.customization}
                paginationInfo={paginationInfo}
                onChange={(changes) => dispatch(updateCustomization({ id: resume.id, changes }))}
              />
            ) : activeSectionKey === "personal" ? (
              <div>
                <h2 className="mb-3 text-sm font-semibold text-[#090909]">Personal Information</h2>
                <PersonalInfoForm
                  initialValues={resume.personal}
                  onSave={(personal) => dispatch(updatePersonalInfo({ id: resume.id, personal }))}
                />
              </div>
            ) : activeSection?.type === "summary" ? (
              <div>
                <h2 className="mb-3 text-sm font-semibold text-[#090909]">{activeSection.title}</h2>
                <SummaryForm
                  value={resume.summary}
                  onSave={(summary) => dispatch(updateSummary({ id: resume.id, summary }))}
                />
              </div>
            ) : activeSection ? (
              <div>
                <h2 className="mb-3 text-sm font-semibold text-[#090909]">{activeSection.title}</h2>
                <SectionItemsForm
                  key={activeSection.id}
                  section={activeSection}
                  items={getSectionItems(resume, activeSection)}
                  onSave={({ items, title }) =>
                    dispatch(
                      updateSectionItems({
                        id: resume.id,
                        sectionType: activeSection.type,
                        sectionId: activeSection.id,
                        items,
                        title,
                      })
                    )
                  }
                />
              </div>
            ) : null}
          </div>
        </aside>
      </div>

      {/* Advanced PDF / DOCX Export & Live Preview Modal */}
      <AdvancedExportModal
        open={exportPreviewOpen}
        onClose={() => setExportPreviewOpen(false)}
        resume={resume}
      />

      <RenameDialog
        open={renameOpen}
        onClose={() => setRenameOpen(false)}
        initialTitle={resume.title}
        onRename={(newTitle) => {
          dispatch(renameResume({ id: resume.id, title: newTitle }));
          showToast({ message: "Resume renamed", type: "success" });
        }}
      />

      <ConfirmDialog
        open={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        title="Delete this resume?"
        message={`"${resume.title}" will be permanently deleted. This action cannot be undone.`}
        confirmLabel="Delete Resume"
        onConfirm={() => {
          dispatch(deleteResume(resume.id));
          navigate("/resumes");
        }}
      />
    </div>
  );
}

export default EditorPage;
