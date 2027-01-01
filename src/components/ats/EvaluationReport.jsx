import React, { useRef, useState } from "react";
import { useReactToPrint } from "react-to-print";
import {
  Award,
  CheckCircle2,
  AlertTriangle,
  AlertCircle,
  Info,
  Copy,
  Check,
  Printer,
  Download,
  Briefcase,
  Target,
  ShieldCheck,
  ClipboardList,
  ChevronDown,
  ChevronUp,
  Lightbulb,
  UserCheck,
  FileSearch,
} from "lucide-react";
import { Badge } from "../common/UIPrimitives";

function scoreTone(pct) {
  if (pct >= 78) return { bar: "bg-[#090909]", text: "text-[#166534]", badge: "green" };
  if (pct >= 58) return { bar: "bg-[#555555]", text: "text-[#854d0e]", badge: "amber" };
  return { bar: "bg-[#888888]", text: "text-[#991b1b]", badge: "red" };
}

function statusBadgeVariant(status) {
  if (status === "Strongly competitive" || status === "Met") return "green";
  if (status === "Potentially suitable" || status === "Partially Evidenced" || status === "Medium") return "amber";
  if (status === "Info" || status === "Low") return "neutral";
  return "red";
}

function ScoreMetricCard({ label, value, max = 100, subtitle }) {
  const pct = Math.max(0, Math.min(100, Math.round((value / max) * 100)));
  const tone = scoreTone(pct);
  return (
    <div className="rounded-[10px] border border-[#E5E5E5] bg-[#FDFDFD] p-4">
      <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#888888]">{label}</p>
      <div className="mt-2 flex items-baseline gap-1.5">
        <span className="text-[30px] font-bold leading-none tracking-[-0.02em] text-[#090909]">{value}</span>
        <span className="text-[13px] font-medium text-[#888888]">/ {max}</span>
      </div>
      <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-[#F0F0F2]">
        <div className={`h-full rounded-full transition-all duration-300 ${tone.bar}`} style={{ width: `${pct}%` }} />
      </div>
      {subtitle && <p className="mt-2 text-[11px] font-normal leading-snug text-[#888888]">{subtitle}</p>}
    </div>
  );
}

const REPORT_TABS = [
  { id: "overview", label: "Verdict & Overview", icon: Award },
  { id: "scorecard", label: "ATS Scorecard (100)", icon: ClipboardList },
  { id: "review", label: "Recruiter Review", icon: UserCheck },
  { id: "job-match", label: "Job Match", icon: Target },
  { id: "strategy", label: "Improvement Plan", icon: Lightbulb },
];

export function EvaluationReport({ report, onAddJobDescription }) {
  const [activeTab, setActiveTab] = useState("overview");
  const [expandedCat, setExpandedCat] = useState("keywords");
  const [copiedIdx, setCopiedIdx] = useState(null);
  const printRef = useRef(null);

  const handlePrint = useReactToPrint({
    contentRef: printRef,
    documentTitle: `Chozhix-Craft-ATS-Evaluation-${(report?.resumeTitle || "Report").replace(/[^a-zA-Z0-9_-]/g, "_")}`,
  });

  if (!report) return null;

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(report, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `chozhix-ats-report-${new Date(report.evaluatedAt || Date.now()).toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleCopy = async (text, idx) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedIdx(idx);
      setTimeout(() => setCopiedIdx(null), 1600);
    } catch {
      // Ignore clipboard failures
    }
  };

  const { finalVerdict, recruiterReview, jobAnalysis, categories = [], improvementStrategy = [] } = report;

  return (
    <div ref={printRef} className="space-y-5">
      {/* Executive Header */}
      <div className="panel p-5">
        <div className="flex flex-col justify-between gap-4 border-b border-[#F0F0F2] pb-4 md:flex-row md:items-start">
          <div className="min-w-0 space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="dark">Senior HR Director Assessment</Badge>
              <Badge variant={statusBadgeVariant(report.shortlistStatus)}>{report.shortlistStatus}</Badge>
              <Badge variant="neutral">
                {report.mode === "ai-backend" ? "AI Backend + Evidence" : "Evidence-Based Expert Engine"}
              </Badge>
            </div>
            <h2 className="text-[20px] font-bold tracking-[-0.01em] text-[#090909]">
              {report.resumeTitle}
            </h2>
            <p className="text-[12px] font-medium text-[#888888]">
              Evaluated {new Date(report.evaluatedAt).toLocaleString()} · {report.wordCount} words · ~{report.pageCount} page(s)
              {report.targetRole ? ` · Target: ${report.targetRole}` : ""}
              {report.experienceLevel && report.experienceLevel !== "Not specified" ? ` · ${report.experienceLevel}` : ""}
            </p>
          </div>

          <div className="no-print flex flex-wrap items-center gap-2">
            <button type="button" onClick={handleExportJson} className="btn-secondary text-xs">
              <Download className="h-3.5 w-3.5" strokeWidth={1.75} />
              Export JSON
            </button>
            <button type="button" onClick={handlePrint} className="btn-primary text-xs">
              <Printer className="h-3.5 w-3.5" strokeWidth={1.75} />
              Print / Save PDF
            </button>
          </div>
        </div>

        {report.backendFallbackNote && (
          <div className="mt-3 flex items-start gap-2 rounded-[8px] border border-[#E5E5E5] bg-[#F5F6F8] px-3 py-2 text-[12px] text-[#888888]">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#090909]" strokeWidth={1.75} />
            <span>{report.backendFallbackNote}</span>
          </div>
        )}

        {/* Dual Scorecards (Strictly separating ATS vs Presentation vs Job Match) */}
        <div className={`mt-4 grid grid-cols-1 gap-3 ${jobAnalysis ? "sm:grid-cols-3" : "sm:grid-cols-2"}`}>
          <ScoreMetricCard
            label="ATS Compatibility Score"
            value={report.overallScore}
            max={100}
            subtitle="Evidence-based weighted score across 7 parsing, keyword & structure criteria."
          />
          <ScoreMetricCard
            label="Presentation & Evidence Quality"
            value={report.presentationScore}
            max={100}
            subtitle="Recruiter readability, impact depth, ownership phrasing & summary framing (distinct from ATS)."
          />
          {jobAnalysis && (
            <ScoreMetricCard
              label="Job-Specific Match Score"
              value={jobAnalysis.matchScore}
              max={100}
              subtitle={`${jobAnalysis.matchedKeywords.length}/${jobAnalysis.totalJdKeywords} JD keywords matched · ${jobAnalysis.experienceFit.slice(0, 60)}${jobAnalysis.experienceFit.length > 60 ? "..." : ""}`}
            />
          )}
        </div>

        {/* Navigation Tabs */}
        <div className="no-print mt-5 flex gap-1.5 overflow-x-auto border-t border-[#F0F0F2] pt-4">
          {REPORT_TABS.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-[8px] px-3 py-1.5 text-[12px] font-semibold transition-colors duration-[180ms] ${
                  active
                    ? "bg-[#090909] text-[#FFFFFF]"
                    : "bg-[#F5F6F8] text-[#888888] hover:bg-[#F0F0F2] hover:text-[#090909]"
                }`}
              >
                <Icon className="h-3.5 w-3.5" strokeWidth={1.75} />
                {tab.label}
                {tab.id === "job-match" && jobAnalysis && (
                  <span className={`ml-0.5 rounded px-1 py-0.2 text-[10px] ${active ? "bg-white/20 text-white" : "bg-[#E5E5E5] text-[#090909]"}`}>
                    {jobAnalysis.matchScore}%
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* TAB 1: Executive Verdict & Overview */}
      {activeTab === "overview" && (
        <div className="space-y-4">
          <div className="panel p-5">
            <h3 className="text-[15px] font-bold text-[#090909]">Final Recruiter&apos;s Verdict</h3>
            <p className="mt-2 rounded-[8px] border border-[#E5E5E5] bg-[#FBFBFB] p-3.5 text-[13px] font-medium leading-relaxed text-[#090909]">
              {finalVerdict?.recommendation}
            </p>
            <p className="mt-2.5 text-[12px] font-normal leading-relaxed text-[#888888]">
              {recruiterReview?.shortlistRationale}
            </p>

            <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
              <div className="rounded-[8px] border border-[#F0F0F2] bg-[#FDFDFD] p-3.5">
                <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#888888]">Technical Competency</p>
                <p className="mt-1 text-[13px] text-[#090909]">{finalVerdict?.technicalCompetencySummary}</p>
              </div>
              <div className="rounded-[8px] border border-[#F0F0F2] bg-[#FDFDFD] p-3.5">
                <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#888888]">Experience Relevance</p>
                <p className="mt-1 text-[13px] text-[#090909]">{finalVerdict?.experienceRelevanceSummary}</p>
              </div>
              <div className="rounded-[8px] border border-[#F0F0F2] bg-[#FDFDFD] p-3.5">
                <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#888888]">Achievement Quality</p>
                <p className="mt-1 text-[13px] text-[#090909]">{finalVerdict?.achievementQualitySummary}</p>
              </div>
              <div className="rounded-[8px] border border-[#F0F0F2] bg-[#FDFDFD] p-3.5">
                <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#888888]">Job-Specific Suitability</p>
                <p className="mt-1 text-[13px] text-[#090909]">{finalVerdict?.jobSuitabilitySummary}</p>
              </div>
            </div>
          </div>

          {/* 7-Dimension Summary Bars */}
          <div className="panel p-5">
            <h3 className="text-[15px] font-bold text-[#090909]">Weighted ATS Breakdown (100 Points)</h3>
            <div className="mt-4 space-y-3">
              {categories.map((cat) => {
                const pct = Math.round((cat.score / cat.maxScore) * 100);
                const tone = scoreTone(pct);
                return (
                  <div key={cat.key} className="space-y-1">
                    <div className="flex items-center justify-between text-[13px]">
                      <span className="font-semibold text-[#090909]">{cat.label}</span>
                      <span className="font-bold text-[#090909]">
                        {cat.score} <span className="font-normal text-[#888888]">/ {cat.maxScore}</span>
                      </span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-[#F0F0F2]">
                      <div className={`h-full rounded-full ${tone.bar}`} style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Competitive Advantages vs Critical Gaps */}
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="panel p-5">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-[#166534]" strokeWidth={1.75} />
                <h3 className="text-[14px] font-bold text-[#090909]">Main Competitive Advantages</h3>
              </div>
              <ul className="mt-3 space-y-2 text-[13px] leading-relaxed text-[#090909]">
                {(finalVerdict?.competitiveAdvantages || []).map((item, i) => (
                  <li key={i} className="rounded-[8px] border border-[#F0F0F2] bg-[#FBFBFB] px-3 py-2">{item}</li>
                ))}
              </ul>
            </div>
            <div className="panel p-5">
              <div className="flex items-center gap-2">
                <AlertTriangle className="h-4 w-4 text-[#854d0e]" strokeWidth={1.75} />
                <h3 className="text-[14px] font-bold text-[#090909]">Critical Improvement Areas</h3>
              </div>
              <ul className="mt-3 space-y-2 text-[13px] leading-relaxed text-[#090909]">
                {(finalVerdict?.criticalImprovementAreas || []).map((item, i) => (
                  <li key={i} className="rounded-[8px] border border-[#F0F0F2] bg-[#FBFBFB] px-3 py-2">{item}</li>
                ))}
              </ul>
            </div>
          </div>

          {/* Extracted Signal Snapshot */}
          <div className="panel p-5">
            <h3 className="text-[14px] font-bold text-[#090909]">Extracted Resume Signals</h3>
            <div className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              {[
                { label: "Sections Recognized", val: report.extractedSignals?.sectionsRecognized?.length ?? 0 },
                { label: "Skills Identified", val: report.extractedSignals?.detectedSkillCount ?? 0 },
                { label: "Quantified Lines", val: report.extractedSignals?.quantifiedBulletCount ?? 0 },
                { label: "Dated Experience", val: `${report.extractedSignals?.totalExperienceYears ?? 0} yrs` },
              ].map((stat) => (
                <div key={stat.label} className="rounded-[8px] border border-[#E5E5E5] bg-[#FDFDFD] p-3">
                  <p className="text-[11px] font-medium text-[#888888]">{stat.label}</p>
                  <p className="mt-0.5 text-[18px] font-bold text-[#090909]">{stat.val}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: 7-Category Detailed ATS Scorecard */}
      {activeTab === "scorecard" && (
        <div className="space-y-3">
          {categories.map((cat) => {
            const pct = Math.round((cat.score / cat.maxScore) * 100);
            const tone = scoreTone(pct);
            const isOpen = expandedCat === cat.key;
            return (
              <div key={cat.key} className="panel overflow-hidden">
                <button
                  type="button"
                  onClick={() => setExpandedCat(isOpen ? "" : cat.key)}
                  className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left transition-colors duration-[180ms] hover:bg-[#FBFBFB]"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-[14px] font-bold text-[#090909]">{cat.label}</span>
                      <Badge variant={tone.badge}>{pct}%</Badge>
                    </div>
                    <p className="mt-1 text-[12px] text-[#888888]">{cat.recruiterAssessment}</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-[16px] font-bold text-[#090909]">
                      {cat.score}<span className="text-[12px] font-normal text-[#888888]">/{cat.maxScore}</span>
                    </span>
                    {isOpen ? (
                      <ChevronUp className="h-4 w-4 text-[#888888]" strokeWidth={1.75} />
                    ) : (
                      <ChevronDown className="h-4 w-4 text-[#888888]" strokeWidth={1.75} />
                    )}
                  </div>
                </button>
                {isOpen && (
                  <div className="space-y-3 border-t border-[#F0F0F2] bg-[#FBFBFB] px-5 py-4 text-[13px]">
                    <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                      <div>
                        <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#166534]">Evidence Found</p>
                        {cat.evidence?.length ? (
                          <ul className="mt-1.5 list-disc space-y-1 pl-4 text-[#090909]">
                            {cat.evidence.map((e, i) => <li key={i}>{e}</li>)}
                          </ul>
                        ) : (
                          <p className="mt-1 text-[12px] text-[#888888]">No supporting evidence detected for this category.</p>
                        )}
                      </div>
                      <div>
                        <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#991b1b]">Missing Elements</p>
                        {cat.missing?.length ? (
                          <ul className="mt-1.5 list-disc space-y-1 pl-4 text-[#090909]">
                            {cat.missing.map((m, i) => <li key={i}>{m}</li>)}
                          </ul>
                        ) : (
                          <p className="mt-1 text-[12px] text-[#888888]">No critical gaps flagged in this dimension.</p>
                        )}
                      </div>
                    </div>
                    {cat.recommendations?.length > 0 && (
                      <div className="rounded-[8px] border border-[#E5E5E5] bg-[#FFFFFF] p-3">
                        <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#888888]">Recruiter Recommendations</p>
                        <ul className="mt-1.5 list-disc space-y-1 pl-4 text-[#090909]">
                          {cat.recommendations.map((r, i) => <li key={i}>{r}</li>)}
                        </ul>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* TAB 3: Senior Recruiter's Critical Review (A–E) */}
      {activeTab === "review" && recruiterReview && (
        <div className="space-y-4">
          <div className="panel p-5">
            <h3 className="text-[14px] font-bold text-[#090909]">A. Recruiter&apos;s First Impression (6-Second Screen)</h3>
            <p className="mt-2 text-[13px] leading-relaxed text-[#090909]">{recruiterReview.firstImpression}</p>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="panel p-5">
              <h3 className="text-[14px] font-bold text-[#090909]">B. Candidate Strengths</h3>
              <ul className="mt-3 space-y-2 text-[13px] leading-relaxed text-[#090909]">
                {recruiterReview.strengths.map((s, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#166534]" strokeWidth={1.75} />
                    <span>{s}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="panel p-5">
              <h3 className="text-[14px] font-bold text-[#090909]">C. Critical Weaknesses</h3>
              <ul className="mt-3 space-y-2 text-[13px] leading-relaxed text-[#090909]">
                {recruiterReview.weaknesses.map((w, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#991b1b]" strokeWidth={1.75} />
                    <span>{w}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="panel p-5">
            <h3 className="text-[14px] font-bold text-[#090909]">D. Red Flags &amp; Verification Points</h3>
            <p className="mt-1 text-[12px] text-[#888888]">
              Presented strictly as neutral interview verification points — never assumptions of dishonesty. Gaps and pivots are evaluated in context.
            </p>
            <div className="mt-3 space-y-2.5">
              {recruiterReview.verificationPoints.map((vp, i) => (
                <div key={i} className="flex items-start justify-between gap-3 rounded-[8px] border border-[#E5E5E5] bg-[#FBFBFB] p-3">
                  <div className="min-w-0 flex-1">
                    <p className="text-[12px] font-bold text-[#090909]">{vp.type}</p>
                    <p className="mt-0.5 text-[12px] leading-relaxed text-[#888888]">{vp.detail}</p>
                  </div>
                  <Badge variant={statusBadgeVariant(vp.severity)}>{vp.severity}</Badge>
                </div>
              ))}
            </div>
          </div>

          <div className="panel p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-[14px] font-bold text-[#090909]">E. Shortlisting Assessment</h3>
              <Badge variant={statusBadgeVariant(recruiterReview.shortlistStatus)}>{recruiterReview.shortlistStatus}</Badge>
            </div>
            <p className="mt-2 text-[13px] leading-relaxed text-[#090909]">{recruiterReview.shortlistRationale}</p>
          </div>
        </div>
      )}

      {/* TAB 4: Job-Specific Recruitment Evaluation */}
      {activeTab === "job-match" && (
        jobAnalysis ? (
          <div className="space-y-4">
            <div className="panel p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-[15px] font-bold text-[#090909]">Job-Specific Recruitment Alignment</h3>
                  <p className="mt-0.5 text-[12px] text-[#888888]">{jobAnalysis.experienceFit}</p>
                </div>
                <Badge variant={scoreTone(jobAnalysis.matchScore).badge}>{jobAnalysis.matchScore}/100 Match</Badge>
              </div>
              <p className="mt-3 rounded-[8px] border border-[#E5E5E5] bg-[#FBFBFB] p-3 text-[13px] text-[#090909]">
                {jobAnalysis.suitabilityAssessment}
              </p>

              <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
                <div>
                  <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.06em] text-[#166534]">
                    Matched Keywords ({jobAnalysis.matchedKeywords.length})
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {jobAnalysis.matchedKeywords.length ? (
                      jobAnalysis.matchedKeywords.map((kw) => (
                        <Badge key={kw} variant="green">{kw}</Badge>
                      ))
                    ) : (
                      <span className="text-[12px] text-[#888888]">No exact keyword matches found.</span>
                    )}
                  </div>
                </div>
                <div>
                  <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.06em] text-[#991b1b]">
                    Missing Keywords ({jobAnalysis.missingKeywords.length})
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {jobAnalysis.missingKeywords.length ? (
                      jobAnalysis.missingKeywords.map((kw) => (
                        <Badge key={kw} variant="red">{kw}</Badge>
                      ))
                    ) : (
                      <span className="text-[12px] text-[#888888]">All extracted JD keywords matched!</span>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {jobAnalysis.comparisons?.length > 0 && (
              <div className="panel overflow-hidden">
                <div className="border-b border-[#F0F0F2] px-5 py-3.5">
                  <h3 className="text-[14px] font-bold text-[#090909]">Requirement-by-Requirement Comparison</h3>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[640px] text-left text-[12px]">
                    <thead className="border-b border-[#E5E5E5] bg-[#FBFBFB] text-[11px] font-semibold uppercase tracking-[0.05em] text-[#888888]">
                      <tr>
                        <th className="px-4 py-2.5">Type</th>
                        <th className="px-4 py-2.5">Requirement</th>
                        <th className="px-4 py-2.5">Status</th>
                        <th className="px-4 py-2.5">Resume Evidence</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#F0F0F2]">
                      {jobAnalysis.comparisons.map((row, i) => (
                        <tr key={i} className="hover:bg-[#FBFBFB]">
                          <td className="px-4 py-3 font-semibold text-[#090909]">{row.type}</td>
                          <td className="max-w-xs px-4 py-3 text-[#090909]">{row.requirement}</td>
                          <td className="px-4 py-3">
                            <Badge variant={statusBadgeVariant(row.status)}>{row.status}</Badge>
                          </td>
                          <td className="max-w-sm px-4 py-3 text-[#888888]">{row.evidence}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {jobAnalysis.transferableSkills?.length > 0 && (
                <div className="panel p-5">
                  <h3 className="text-[14px] font-bold text-[#090909]">Transferable Strengths</h3>
                  <p className="mt-1 text-[12px] text-[#888888]">Evidenced competencies beyond exact JD keywords that strengthen candidacy:</p>
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {jobAnalysis.transferableSkills.map((sk) => (
                      <Badge key={sk} variant="neutral">{sk}</Badge>
                    ))}
                  </div>
                </div>
              )}

              <div className="panel p-5">
                <div className="flex items-center gap-2">
                  <Briefcase className="h-4 w-4 text-[#090909]" strokeWidth={1.75} />
                  <h3 className="text-[14px] font-bold text-[#090909]">Interview Preparation Recommendations</h3>
                </div>
                <ul className="mt-3 list-disc space-y-2 pl-4 text-[12px] leading-relaxed text-[#090909]">
                  {jobAnalysis.interviewPrep.map((tip, i) => <li key={i}>{tip}</li>)}
                </ul>
              </div>
            </div>
          </div>
        ) : (
          <div className="panel flex flex-col items-center justify-center px-6 py-14 text-center">
            <FileSearch className="mb-3 h-8 w-8 text-[#BCBCBC]" strokeWidth={1.5} />
            <h3 className="text-[15px] font-bold text-[#090909]">No Job Description Supplied</h3>
            <p className="mt-1 max-w-md text-[13px] text-[#888888]">
              Paste a target job description in the evaluation form to unlock requirement-by-requirement matching, mandatory vs preferred gaps, and tailored interview preparation guidance.
            </p>
            {onAddJobDescription && (
              <button type="button" onClick={onAddJobDescription} className="btn-primary mt-4 text-xs">
                Add Job Description &amp; Re-Evaluate
              </button>
            )}
          </div>
        )
      )}

      {/* TAB 5: Prioritized Improvement Strategy */}
      {activeTab === "strategy" && (
        <div className="space-y-3">
          {improvementStrategy.length === 0 ? (
            <div className="panel p-8 text-center text-[13px] text-[#888888]">
              No high-priority structural rewrites flagged. Continue tailoring phrasing precisely to each target role.
            </div>
          ) : (
            improvementStrategy.map((item, idx) => (
              <div key={idx} className="panel space-y-3 p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Badge variant={item.priority === "High" ? "red" : item.priority === "Medium" ? "amber" : "neutral"}>
                      {item.priority} Priority
                    </Badge>
                    <h3 className="text-[14px] font-bold text-[#090909]">{item.area}</h3>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3 text-[12px] md:grid-cols-2">
                  <div className="rounded-[8px] border border-[#F0F0F2] bg-[#FBFBFB] p-3">
                    <p className="font-semibold text-[#090909]">Existing Issue</p>
                    <p className="mt-1 leading-relaxed text-[#888888]">{item.issue}</p>
                  </div>
                  <div className="rounded-[8px] border border-[#F0F0F2] bg-[#FBFBFB] p-3">
                    <p className="font-semibold text-[#090909]">Why Recruiters Care</p>
                    <p className="mt-1 leading-relaxed text-[#888888]">{item.whyProblematic}</p>
                  </div>
                </div>

                <p className="text-[12px] leading-relaxed text-[#090909]">
                  <strong className="font-semibold">What to improve:</strong> {item.whatToImprove}
                </p>

                <div className="rounded-[8px] border border-[#E5E5E5] bg-[#FDFDFD] p-3.5">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#888888]">
                      Suggested Fact-Preserving Rewrite
                    </p>
                    <button
                      type="button"
                      onClick={() => handleCopy(item.suggestedRewrite, idx)}
                      className="no-print inline-flex items-center gap-1 rounded-[6px] border border-[#E5E5E5] bg-[#FFFFFF] px-2 py-0.5 text-[11px] font-semibold text-[#090909] hover:bg-[#F4F4F7]"
                    >
                      {copiedIdx === idx ? <Check className="h-3 w-3 text-[#166534]" /> : <Copy className="h-3 w-3" />}
                      {copiedIdx === idx ? "Copied" : "Copy"}
                    </button>
                  </div>
                  <p className="mt-1.5 text-[13px] font-medium leading-relaxed text-[#090909]">{item.suggestedRewrite}</p>
                </div>

                <p className="text-[11px] text-[#888888]">
                  <strong className="font-semibold text-[#090909]">Expected impact:</strong> {item.expectedImpact}
                </p>
              </div>
            ))
          )}
        </div>
      )}

      {/* Standards & Disclaimer Footer */}
      <div className="flex items-start gap-2.5 rounded-[10px] border border-[#E5E5E5] bg-[#FBFBFB] p-3.5 text-[11px] leading-relaxed text-[#888888]">
        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#090909]" strokeWidth={1.75} />
        <p>{finalVerdict?.disclaimer}</p>
      </div>
    </div>
  );
}

export default EvaluationReport;
