import React, { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { v4 as uuidv4 } from "uuid";
import {
  GitBranch,
  Plus,
  Edit,
  Copy,
  Type,
  Trash2,
  Download,
  GitCompare,
  History,
  RotateCcw,
  Camera,
  FileDown,
} from "lucide-react";
import {
  createVersionFromResume,
  duplicateResume,
  renameResume,
  deleteResume,
  restoreResumeFromSnapshot,
  setActiveResume,
} from "../features/resume/resumeSlice";
import {
  addVersionSnapshot,
  deleteVersionSnapshot,
  clearExportHistory,
} from "../features/versions/versionsSlice";
import { firestoreService } from "../services/firestoreService";
import { RESUME_TEMPLATES } from "../constants";
import { getTemplateMeta } from "../utils/resumeHelpers";
import { formatRelativeTime } from "../utils/dateUtils";
import { compareResumeVersions } from "../utils/versionCompare";
import { ResumeThumbnail } from "../components/resume/ResumeThumbnail";
import { Badge, EmptyState, TooltipButton } from "../components/common/UIPrimitives";
import { ConfirmDialog, Modal } from "../components/dialogs/Modal";
import { RenameDialog } from "../components/dialogs/RenameDialog";
import { AdvancedExportModal } from "../components/dialogs/AdvancedExportModal";
import { useToast } from "../components/common/ToastProvider";

function diffBadgeVariant(status) {
  if (status === "added") return "green";
  if (status === "removed") return "red";
  if (status === "modified") return "amber";
  return "neutral";
}

export function VersionsPage() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { showToast } = useToast();
  const resumes = useSelector((state) => state.resume.resumes);
  const { evaluations } = useSelector((state) => state.ats);
  const { snapshots, exportHistory } = useSelector((state) => state.versions);
  const authUser = useSelector((state) => state.auth.user);

  const [activeTab, setActiveTab] = useState("versions");
  const [newVersionOpen, setNewVersionOpen] = useState(false);
  const [newVersionForm, setNewVersionForm] = useState({
    sourceId: resumes[0]?.id || "",
    title: "",
    targetRole: "",
    templateId: resumes[0]?.templateId || "ats-professional",
    description: "",
  });

  const [snapshotTarget, setSnapshotTarget] = useState(null);
  const [snapshotName, setSnapshotName] = useState("");
  const [snapshotDesc, setSnapshotDesc] = useState("");

  const [renameTarget, setRenameTarget] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [restoreTarget, setRestoreTarget] = useState(null);
  const [deleteSnapshotTarget, setDeleteSnapshotTarget] = useState(null);
  const [clearExportsOpen, setClearExportsOpen] = useState(false);
  const [exportTarget, setExportTarget] = useState(null);

  const [leftId, setLeftId] = useState(resumes[0] ? `resume:${resumes[0].id}` : "");
  const [rightId, setRightId] = useState(resumes[1] ? `resume:${resumes[1].id}` : "");
  const [historyFilterId, setHistoryFilterId] = useState("all");

  // Lookup latest ATS score by matching resume title (if evaluated)
  const getAtsScoreForResume = (resume) => {
    const match = evaluations.find(
      (ev) => ev.resumeTitle?.toLowerCase() === resume.title?.toLowerCase()
    );
    return match ? match.overallScore : null;
  };

  // All selectable entities for comparison (live resumes + saved snapshots)
  const compareOptions = useMemo(() => {
    const live = resumes.map((r) => ({
      value: `resume:${r.id}`,
      label: `[Live] ${r.title}`,
      data: r,
    }));
    const snaps = snapshots.map((s) => ({
      value: `snap:${s.id}`,
      label: `[Snapshot] ${s.versionName} (${new Date(s.createdAt).toLocaleDateString()})`,
      data: { ...s.resumeData, title: s.versionName },
    }));
    return [...live, ...snaps];
  }, [resumes, snapshots]);

  const diffReport = useMemo(() => {
    const left = compareOptions.find((o) => o.value === leftId)?.data;
    const right = compareOptions.find((o) => o.value === rightId)?.data;
    if (!left || !right) return null;
    return compareResumeVersions(left, right);
  }, [compareOptions, leftId, rightId]);

  const filteredSnapshots = useMemo(() => {
    if (historyFilterId === "all") return snapshots;
    return snapshots.filter((s) => s.resumeId === historyFilterId);
  }, [snapshots, historyFilterId]);

  const persistSnapshotCloud = (snapPayload) => {
    if (authUser?.uid && firestoreService.isConfigured()) {
      firestoreService.saveResumeVersion(authUser.uid, snapPayload).catch(() => {});
    }
  };

  const handleCreateVersion = (e) => {
    e.preventDefault();
    const source = resumes.find((r) => r.id === newVersionForm.sourceId);
    if (!source) return;
    const newId = uuidv4();
    dispatch(
      createVersionFromResume({
        sourceId: source.id,
        id: newId,
        title: newVersionForm.title.trim() || `${source.title} — ${newVersionForm.targetRole.trim() || "New Version"}`,
        targetRole: newVersionForm.targetRole,
        templateId: newVersionForm.templateId,
        versionDescription: newVersionForm.description,
      })
    );
    setNewVersionOpen(false);
    showToast({ message: "Created independent resume version", type: "success" });
    navigate(`/editor/${newId}`);
  };

  const handleSaveSnapshot = (e) => {
    e.preventDefault();
    if (!snapshotTarget) return;
    const snapId = uuidv4();
    const now = new Date().toISOString();
    const atsScore = getAtsScoreForResume(snapshotTarget);
    const snapRecord = {
      id: snapId,
      resumeId: snapshotTarget.id,
      versionName: snapshotName.trim() || `${snapshotTarget.title} — Snapshot`,
      versionDescription: snapshotDesc.trim(),
      snapshotType: "manual",
      templateId: snapshotTarget.templateId,
      atsScore,
      resumeData: JSON.parse(JSON.stringify(snapshotTarget)),
      createdAt: now,
      updatedAt: now,
    };
    dispatch(addVersionSnapshot({ ...snapRecord, resume: snapshotTarget }));
    persistSnapshotCloud(snapRecord);
    setSnapshotTarget(null);
    setSnapshotName("");
    setSnapshotDesc("");
    showToast({ message: "Snapshot saved to version history", type: "success" });
  };

  const handleRestoreSnapshot = (snap) => {
    const live = resumes.find((r) => r.id === snap.resumeId);
    if (!live) {
      showToast({ message: "Original resume no longer exists. Create a new version instead.", type: "error" });
      return;
    }
    // Always create an automatic safety backup BEFORE restoring!
    const backupId = uuidv4();
    const now = new Date().toISOString();
    const backupRecord = {
      id: backupId,
      resumeId: live.id,
      versionName: `Auto-backup before restoring "${snap.versionName}"`,
      versionDescription: "Created automatically prior to snapshot restore so newer changes are never lost.",
      snapshotType: "restore-backup",
      templateId: live.templateId,
      atsScore: getAtsScoreForResume(live),
      resumeData: JSON.parse(JSON.stringify(live)),
      createdAt: now,
      updatedAt: now,
    };
    dispatch(addVersionSnapshot({ ...backupRecord, resume: live }));
    persistSnapshotCloud(backupRecord);

    dispatch(
      restoreResumeFromSnapshot({
        targetResumeId: live.id,
        snapshotData: snap.resumeData,
        versionName: snap.versionName,
      })
    );
    showToast({
      message: `Restored "${snap.versionName}" (safety backup created automatically)`,
      type: "success",
    });
    setRestoreTarget(null);
  };

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#888888]">
            Chozhix-Craft · Tailored Versions &amp; Exports
          </p>
          <h1 className="heading-page mt-1">Resume Versions &amp; Exports</h1>
          <p className="mt-1 text-[14px] text-[#888888]">
            Maintain role-specific resume versions, compare differences side by side, restore snapshots safely, and track PDF/DOCX exports.
          </p>
        </div>
        {resumes.length > 0 && (
          <button
            type="button"
            onClick={() => {
              const first = resumes[0];
              setNewVersionForm({
                sourceId: first.id,
                title: "",
                targetRole: "",
                templateId: first.templateId,
                description: "",
              });
              setNewVersionOpen(true);
            }}
            className="btn-primary"
          >
            <Plus className="h-4 w-4" strokeWidth={2} />
            New Version
          </button>
        )}
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-[#E5E5E5] pb-3">
        {[
          { id: "versions", label: `Versions (${resumes.length})`, icon: GitBranch },
          { id: "compare", label: "Compare Versions", icon: GitCompare },
          { id: "history", label: `Snapshot History (${snapshots.length})`, icon: History },
          { id: "exports", label: `Export History (${exportHistory.length})`, icon: FileDown },
        ].map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center gap-1.5 rounded-[8px] px-3.5 py-2 text-[13px] font-semibold transition-colors duration-[180ms] ${
                active
                  ? "bg-[#090909] text-[#FFFFFF]"
                  : "border border-[#E5E5E5] bg-[#FFFFFF] text-[#888888] hover:bg-[#F4F4F7] hover:text-[#090909]"
              }`}
            >
              <Icon className="h-4 w-4" strokeWidth={1.75} />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* TAB 1: Version Dashboard */}
      {activeTab === "versions" && (
        resumes.length === 0 ? (
          <EmptyState
            icon={GitBranch}
            title="No resume versions yet"
            description="Create your first resume to start branching role-specific versions and snapshots."
            action={
              <button type="button" onClick={() => navigate("/create")} className="btn-primary text-xs">
                Create Resume
              </button>
            }
          />
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {resumes.map((resume) => {
              const tpl = getTemplateMeta(resume.templateId);
              const atsScore = getAtsScoreForResume(resume);
              const snapCount = snapshots.filter((s) => s.resumeId === resume.id).length;
              return (
                <div key={resume.id} className="panel flex flex-col overflow-hidden transition-colors hover:border-[#C5C5C5]">
                  <div className="flex justify-center border-b border-[#F0F0F2] bg-[#F5F6F8] p-3">
                    <ResumeThumbnail resume={resume} width={150} />
                  </div>
                  <div className="flex flex-1 flex-col p-4">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <h3 className="truncate text-[14px] font-bold text-[#090909]">{resume.title}</h3>
                        <p className="truncate text-[12px] text-[#888888]">{resume.targetRole || "General Resume"}</p>
                      </div>
                      <Badge variant="neutral">{resume.status || "active"}</Badge>
                    </div>

                    {resume.versionDescription && (
                      <p className="mt-2 line-clamp-2 text-[11px] text-[#888888]">{resume.versionDescription}</p>
                    )}

                    <div className="mt-3 flex flex-wrap gap-1.5">
                      <Badge variant="neutral">{tpl.name}</Badge>
                      {atsScore !== null && <Badge variant={atsScore >= 75 ? "green" : atsScore >= 55 ? "amber" : "red"}>ATS {atsScore}/100</Badge>}
                      {snapCount > 0 && <Badge variant="neutral">{snapCount} snapshot{snapCount === 1 ? "" : "s"}</Badge>}
                    </div>

                    <p className="mt-2.5 text-[11px] text-[#BCBCBC]">
                      Modified {formatRelativeTime(resume.updatedAt)}
                    </p>

                    <div className="mt-4 flex flex-wrap items-center justify-between gap-1.5 border-t border-[#F0F0F2] pt-3">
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

                      <div className="flex items-center gap-0.5">
                        <TooltipButton
                          label="Save Snapshot"
                          onClick={() => {
                            setSnapshotTarget(resume);
                            setSnapshotName(`${resume.title} — v${snapCount + 1}`);
                            setSnapshotDesc("");
                          }}
                        >
                          <Camera className="h-4 w-4" strokeWidth={1.75} />
                        </TooltipButton>
                        <TooltipButton
                          label="Compare"
                          onClick={() => {
                            setLeftId(`resume:${resume.id}`);
                            const other = resumes.find((r) => r.id !== resume.id);
                            if (other) setRightId(`resume:${other.id}`);
                            setActiveTab("compare");
                          }}
                        >
                          <GitCompare className="h-4 w-4" strokeWidth={1.75} />
                        </TooltipButton>
                        <TooltipButton label="Duplicate" onClick={() => {
                          dispatch(duplicateResume(resume.id));
                          showToast({ message: "Duplicated resume version", type: "success" });
                        }}>
                          <Copy className="h-4 w-4" strokeWidth={1.75} />
                        </TooltipButton>
                        <TooltipButton label="Rename" onClick={() => setRenameTarget(resume)}>
                          <Type className="h-4 w-4" strokeWidth={1.75} />
                        </TooltipButton>
                        <TooltipButton label="Advanced Export (PDF / DOCX)" onClick={() => setExportTarget(resume)}>
                          <Download className="h-4 w-4" strokeWidth={1.75} />
                        </TooltipButton>
                        <TooltipButton
                          label="Delete version"
                          className="btn-icon hover:bg-[#fef2f2] hover:text-[#991b1b]"
                          onClick={() => setDeleteTarget(resume)}
                        >
                          <Trash2 className="h-4 w-4" strokeWidth={1.75} />
                        </TooltipButton>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )
      )}

      {/* TAB 2: Side-by-Side Comparison */}
      {activeTab === "compare" && (
        <div className="space-y-4">
          <div className="panel grid grid-cols-1 gap-3 p-4 md:grid-cols-2">
            <div>
              <label htmlFor="cmp-left" className="label-base">Version A (Baseline)</label>
              <select id="cmp-left" value={leftId} onChange={(e) => setLeftId(e.target.value)} className="input-base text-[13px]">
                <option value="">Select Version A...</option>
                {compareOptions.map((o) => (
                  <option key={o.value} value={o.value}>{o.label}</option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="cmp-right" className="label-base">Version B (Compared)</label>
              <select id="cmp-right" value={rightId} onChange={(e) => setRightId(e.target.value)} className="input-base text-[13px]">
                <option value="">Select Version B...</option>
                {compareOptions.map((o) => (
                  <option key={o.value} value={o.value}>{o.label}</option>
                ))}
              </select>
            </div>
          </div>

          {!diffReport ? (
            <EmptyState
              icon={GitCompare}
              title="Select two versions to compare"
              description="Compare any two live resume versions or saved snapshots side by side without modifying either document."
            />
          ) : (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                {[
                  { label: "Added Sections", val: diffReport.summary.added, cls: "text-[#166534]" },
                  { label: "Removed Sections", val: diffReport.summary.removed, cls: "text-[#991b1b]" },
                  { label: "Modified Sections", val: diffReport.summary.modified, cls: "text-[#854d0e]" },
                  { label: "Unchanged Sections", val: diffReport.summary.unchanged, cls: "text-[#090909]" },
                ].map((s) => (
                  <div key={s.label} className="panel p-3.5">
                    <p className="text-[11px] font-medium text-[#888888]">{s.label}</p>
                    <p className={`mt-1 text-[22px] font-bold ${s.cls}`}>{s.val}</p>
                  </div>
                ))}
              </div>

              {diffReport.sections.map((sec) => (
                <div key={sec.key} className="panel overflow-hidden">
                  <div className="flex items-center justify-between border-b border-[#F0F0F2] bg-[#FBFBFB] px-4 py-3">
                    <h3 className="text-[14px] font-bold text-[#090909]">{sec.label}</h3>
                    <Badge variant={diffBadgeVariant(sec.status)}>{sec.status}</Badge>
                  </div>

                  {sec.status === "unchanged" ? (
                    <p className="px-4 py-3 text-[12px] text-[#888888]">No differences detected between versions.</p>
                  ) : sec.key === "summary" ? (
                    <div className="grid grid-cols-1 gap-3 p-4 md:grid-cols-2">
                      <div className="rounded-[8px] border border-[#fecaca] bg-[#fef2f2]/40 p-3">
                        <p className="text-[11px] font-semibold text-[#991b1b]">{diffReport.leftTitle}</p>
                        <p className="mt-1 text-[12px] leading-relaxed text-[#090909]">{sec.beforeText || "(empty)"}</p>
                      </div>
                      <div className="rounded-[8px] border border-[#bbf7d0] bg-[#f0fdf4]/50 p-3">
                        <p className="text-[11px] font-semibold text-[#166534]">{diffReport.rightTitle}</p>
                        <p className="mt-1 text-[12px] leading-relaxed text-[#090909]">{sec.afterText || "(empty)"}</p>
                      </div>
                    </div>
                  ) : sec.key === "skills" ? (
                    <div className="grid grid-cols-1 gap-3 p-4 md:grid-cols-2">
                      <div>
                        <p className="mb-1.5 text-[11px] font-semibold text-[#166534]">Added in Version B ({sec.addedTags.length})</p>
                        <div className="flex flex-wrap gap-1.5">
                          {sec.addedTags.length ? sec.addedTags.map((t) => <Badge key={t} variant="green">+ {t}</Badge>) : <span className="text-[12px] text-[#888888]">None</span>}
                        </div>
                      </div>
                      <div>
                        <p className="mb-1.5 text-[11px] font-semibold text-[#991b1b]">Removed from Version A ({sec.removedTags.length})</p>
                        <div className="flex flex-wrap gap-1.5">
                          {sec.removedTags.length ? sec.removedTags.map((t) => <Badge key={t} variant="red">− {t}</Badge>) : <span className="text-[12px] text-[#888888]">None</span>}
                        </div>
                      </div>
                    </div>
                  ) : sec.fieldDiffs ? (
                    <div className="divide-y divide-[#F0F0F2] text-[12px]">
                      {sec.fieldDiffs.map((fd, i) => (
                        <div key={i} className="grid grid-cols-1 gap-2 px-4 py-2.5 md:grid-cols-3">
                          <span className="font-semibold text-[#090909]">{fd.field}</span>
                          <span className="rounded bg-[#fef2f2] px-2 py-1 text-[#991b1b]">{fd.before}</span>
                          <span className="rounded bg-[#f0fdf4] px-2 py-1 text-[#166534]">{fd.after}</span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="space-y-2.5 p-4 text-[12px]">
                      {sec.added?.map((item, i) => (
                        <div key={`a-${i}`} className="rounded-[8px] border border-[#bbf7d0] bg-[#f0fdf4]/50 px-3 py-2 text-[#166534]">
                          <strong>Added:</strong> {item.label}
                        </div>
                      ))}
                      {sec.removed?.map((item, i) => (
                        <div key={`r-${i}`} className="rounded-[8px] border border-[#fecaca] bg-[#fef2f2]/50 px-3 py-2 text-[#991b1b]">
                          <strong>Removed:</strong> {item.label}
                        </div>
                      ))}
                      {sec.modified?.map((item, i) => (
                        <div key={`m-${i}`} className="rounded-[8px] border border-[#fef08a] bg-[#fefce8]/50 px-3 py-2 text-[#854d0e]">
                          <strong>Modified:</strong> {item.label}
                        </div>
                      ))}
                      {sec.unchanged?.length > 0 && (
                        <p className="text-[11px] text-[#888888]">{sec.unchanged.length} unchanged item(s)</p>
                      )}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: Snapshot History & Restore */}
      {activeTab === "history" && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <select
              value={historyFilterId}
              onChange={(e) => setHistoryFilterId(e.target.value)}
              aria-label="Filter snapshots by resume"
              className="input-base w-auto text-[12px]"
            >
              <option value="all">All Resumes</option>
              {resumes.map((r) => (
                <option key={r.id} value={r.id}>{r.title}</option>
              ))}
            </select>
            <p className="text-[12px] text-[#888888]">
              Restoring a snapshot automatically creates a safety backup of your current resume first.
            </p>
          </div>

          {filteredSnapshots.length === 0 ? (
            <EmptyState
              icon={History}
              title="No snapshots saved yet"
              description="Save a manual snapshot from the Versions dashboard or inside the Resume Editor to preserve historical milestones."
            />
          ) : (
            <div className="space-y-2.5">
              {filteredSnapshots.map((snap) => {
                const liveMatch = resumes.find((r) => r.id === snap.resumeId);
                return (
                  <div key={snap.id} className="panel flex flex-col justify-between gap-3 p-4 sm:flex-row sm:items-center">
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="truncate text-[14px] font-bold text-[#090909]">{snap.versionName}</h3>
                        <Badge variant={snap.snapshotType === "manual" ? "neutral" : "amber"}>
                          {snap.snapshotType === "restore-backup" ? "Safety Backup" : snap.snapshotType === "auto-backup" ? "Auto Backup" : "Manual"}
                        </Badge>
                        {snap.atsScore !== null && snap.atsScore !== undefined && (
                          <Badge variant="neutral">ATS {snap.atsScore}/100</Badge>
                        )}
                      </div>
                      {snap.versionDescription && (
                        <p className="text-[12px] text-[#888888]">{snap.versionDescription}</p>
                      )}
                      <p className="text-[11px] text-[#BCBCBC]">
                        {new Date(snap.createdAt).toLocaleString()} · {getTemplateMeta(snap.templateId).name}
                        {liveMatch ? ` · Resume: ${liveMatch.title}` : " · (Original resume deleted)"}
                      </p>
                    </div>
                    <div className="flex shrink-0 flex-wrap items-center gap-2">
                      {liveMatch && (
                        <button
                          type="button"
                          onClick={() => {
                            setLeftId(`snap:${snap.id}`);
                            setRightId(`resume:${liveMatch.id}`);
                            setActiveTab("compare");
                          }}
                          className="btn-secondary text-xs"
                        >
                          <GitCompare className="h-3.5 w-3.5" />
                          Compare to Live
                        </button>
                      )}
                      {liveMatch && (
                        <button
                          type="button"
                          onClick={() => setRestoreTarget(snap)}
                          className="btn-primary text-xs"
                        >
                          <RotateCcw className="h-3.5 w-3.5" />
                          Restore
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setDeleteSnapshotTarget(snap)}
                        className="btn-icon hover:bg-[#fef2f2] hover:text-[#991b1b]"
                        aria-label="Delete snapshot"
                      >
                        <Trash2 className="h-4 w-4" strokeWidth={1.75} />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 4: Export History */}
      {activeTab === "exports" && (
        <div className="space-y-4">
          {exportHistory.length > 0 && (
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setClearExportsOpen(true)}
                className="btn-secondary text-xs text-[#991b1b] hover:bg-[#fef2f2]"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Clear Export History
              </button>
            </div>
          )}

          {exportHistory.length === 0 ? (
            <EmptyState
              icon={FileDown}
              title="No exports recorded yet"
              description="Use Advanced Export to generate customized PDF or DOCX resumes — every download will be logged here."
            />
          ) : (
            <div className="panel overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[640px] text-left text-[12px]">
                  <thead className="border-b border-[#E5E5E5] bg-[#FBFBFB] text-[11px] font-semibold uppercase tracking-[0.05em] text-[#888888]">
                    <tr>
                      <th className="px-4 py-2.5">Resume</th>
                      <th className="px-4 py-2.5">Format</th>
                      <th className="px-4 py-2.5">Filename</th>
                      <th className="px-4 py-2.5">Layout</th>
                      <th className="px-4 py-2.5">Date</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F0F0F2]">
                    {exportHistory.map((rec) => (
                      <tr key={rec.id} className="hover:bg-[#FBFBFB]">
                        <td className="px-4 py-3 font-semibold text-[#090909]">{rec.resumeTitle}</td>
                        <td className="px-4 py-3">
                          <Badge variant={rec.format === "DOCX" ? "neutral" : "dark"}>{rec.format}</Badge>
                        </td>
                        <td className="px-4 py-3 font-mono text-[11px] text-[#090909]">{rec.filename}</td>
                        <td className="px-4 py-3 text-[#888888]">{rec.pageSize} · {rec.orientation}</td>
                        <td className="px-4 py-3 text-[#888888]">{new Date(rec.exportedAt).toLocaleString()}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Modal: New Version */}
      <Modal
        open={newVersionOpen}
        onClose={() => setNewVersionOpen(false)}
        title="Create New Resume Version"
        size="md"
      >
        <form onSubmit={handleCreateVersion} className="space-y-4">
          <div>
            <label htmlFor="nv-source" className="label-base">Base Resume</label>
            <select
              id="nv-source"
              value={newVersionForm.sourceId}
              onChange={(e) => {
                const src = resumes.find((r) => r.id === e.target.value);
                setNewVersionForm((p) => ({
                  ...p,
                  sourceId: e.target.value,
                  templateId: src?.templateId || p.templateId,
                }));
              }}
              className="input-base text-[13px]"
            >
              {resumes.map((r) => <option key={r.id} value={r.id}>{r.title}</option>)}
            </select>
          </div>
          <div>
            <label htmlFor="nv-title" className="label-base">Version Title</label>
            <input
              id="nv-title"
              type="text"
              required
              value={newVersionForm.title}
              onChange={(e) => setNewVersionForm((p) => ({ ...p, title: e.target.value }))}
              placeholder="e.g. Software Developer — Frontend Position"
              className="input-base text-[13px]"
            />
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="nv-role" className="label-base">Target Job Role</label>
              <input
                id="nv-role"
                type="text"
                value={newVersionForm.targetRole}
                onChange={(e) => setNewVersionForm((p) => ({ ...p, targetRole: e.target.value }))}
                placeholder="e.g. Frontend Engineer"
                className="input-base text-[13px]"
              />
            </div>
            <div>
              <label htmlFor="nv-tpl" className="label-base">Template</label>
              <select
                id="nv-tpl"
                value={newVersionForm.templateId}
                onChange={(e) => setNewVersionForm((p) => ({ ...p, templateId: e.target.value }))}
                className="input-base text-[13px]"
              >
                {RESUME_TEMPLATES.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
              </select>
            </div>
          </div>
          <div>
            <label htmlFor="nv-desc" className="label-base">Version Notes (optional)</label>
            <textarea
              id="nv-desc"
              rows={2}
              value={newVersionForm.description}
              onChange={(e) => setNewVersionForm((p) => ({ ...p, description: e.target.value }))}
              placeholder="What makes this version tailored?"
              className="input-base text-[13px]"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setNewVersionOpen(false)} className="btn-secondary text-xs">Cancel</button>
            <button type="submit" className="btn-primary text-xs">Create &amp; Edit Version</button>
          </div>
        </form>
      </Modal>

      {/* Modal: Save Snapshot */}
      <Modal
        open={Boolean(snapshotTarget)}
        onClose={() => setSnapshotTarget(null)}
        title="Save Manual Snapshot"
        size="sm"
      >
        <form onSubmit={handleSaveSnapshot} className="space-y-4">
          <div>
            <label htmlFor="snap-name" className="label-base">Snapshot Name</label>
            <input
              id="snap-name"
              type="text"
              required
              value={snapshotName}
              onChange={(e) => setSnapshotName(e.target.value)}
              className="input-base text-[13px]"
            />
          </div>
          <div>
            <label htmlFor="snap-desc" className="label-base">Description (optional)</label>
            <textarea
              id="snap-desc"
              rows={2}
              value={snapshotDesc}
              onChange={(e) => setSnapshotDesc(e.target.value)}
              placeholder="e.g. Before tailoring for Senior React role"
              className="input-base text-[13px]"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setSnapshotTarget(null)} className="btn-secondary text-xs">Cancel</button>
            <button type="submit" className="btn-primary text-xs">Save Snapshot</button>
          </div>
        </form>
      </Modal>

      <RenameDialog
        open={Boolean(renameTarget)}
        initialTitle={renameTarget?.title || ""}
        onClose={() => setRenameTarget(null)}
        onRename={(newTitle) => {
          if (renameTarget) {
            dispatch(renameResume({ id: renameTarget.id, title: newTitle }));
            showToast({ message: "Renamed resume version", type: "success" });
          }
          setRenameTarget(null);
        }}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title="Delete resume version?"
        message={`Delete "${deleteTarget?.title}"? Saved snapshots linked to it remain available in Snapshot History.`}
        confirmLabel="Delete"
        onConfirm={() => {
          if (deleteTarget) {
            dispatch(deleteResume(deleteTarget.id));
            showToast({ message: "Deleted resume version", type: "info" });
          }
          setDeleteTarget(null);
        }}
      />

      <ConfirmDialog
        open={Boolean(restoreTarget)}
        onClose={() => setRestoreTarget(null)}
        title="Restore this snapshot?"
        message={`An automatic safety backup of your current resume will be saved before restoring "${restoreTarget?.versionName}". Newer work will not be lost.`}
        confirmLabel="Backup & Restore"
        onConfirm={() => {
          if (restoreTarget) handleRestoreSnapshot(restoreTarget);
        }}
      />

      <ConfirmDialog
        open={Boolean(deleteSnapshotTarget)}
        onClose={() => setDeleteSnapshotTarget(null)}
        title="Delete snapshot?"
        message={`Remove snapshot "${deleteSnapshotTarget?.versionName}" from history?`}
        confirmLabel="Delete"
        onConfirm={() => {
          if (deleteSnapshotTarget) {
            dispatch(deleteVersionSnapshot(deleteSnapshotTarget.id));
            if (authUser?.uid && firestoreService.isConfigured()) {
              firestoreService.deleteResumeVersion(authUser.uid, deleteSnapshotTarget.id).catch(() => {});
            }
            showToast({ message: "Deleted snapshot", type: "info" });
          }
          setDeleteSnapshotTarget(null);
        }}
      />

      <ConfirmDialog
        open={clearExportsOpen}
        onClose={() => setClearExportsOpen(false)}
        title="Clear local export history?"
        message="Removes the export activity log from your browser. Downloaded files and resumes are untouched."
        confirmLabel="Clear Log"
        onConfirm={() => {
          dispatch(clearExportHistory());
          showToast({ message: "Cleared export history", type: "info" });
        }}
      />

      <AdvancedExportModal
        open={Boolean(exportTarget)}
        onClose={() => setExportTarget(null)}
        resume={exportTarget}
      />
    </div>
  );
}

export default VersionsPage;
