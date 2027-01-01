import React, { useEffect, useState } from "react";
import ReactDOM from "react-dom/client";
import { PaginatedResume } from "../src/components/resume/PaginatedResume";
import { RESUME_TEMPLATES, PAGE_SIZES } from "../src/constants";
import { QA_SCENARIOS } from "./qaFixtures";
import "../src/styles/index.css";

function AuditApp() {
  const params = new URLSearchParams(window.location.search);
  const tplId = params.get("tpl") || "ats-professional";
  const scenarioId = (params.get("scenario") || "B").toUpperCase();
  const pageSizeId = (params.get("pageSize") || "A4").toUpperCase();
  const compact = params.get("compact") === "1";

  const tpl = RESUME_TEMPLATES.find((t) => t.id === tplId) || RESUME_TEMPLATES[0];
  const scenario = QA_SCENARIOS[scenarioId] || QA_SCENARIOS.B;
  const pageSize = PAGE_SIZES[pageSizeId] || PAGE_SIZES.A4;

  const [paginationInfo, setPaginationInfo] = useState(null);

  useEffect(() => {
    let styleEl = document.getElementById("qa-page-style");
    if (!styleEl) {
      styleEl = document.createElement("style");
      styleEl.id = "qa-page-style";
      document.head.appendChild(styleEl);
    }
    styleEl.textContent = `@page { size: ${pageSize.cssSize}; margin: 0; }`;
  }, [pageSize]);

  useEffect(() => {
    window.__QA_READY = false;
    window.__QA_PAGINATION = null;
    if (paginationInfo) {
      window.__QA_PAGINATION = paginationInfo;
      window.__QA_READY = true;
    }
  }, [paginationInfo]);

  const resume = {
    ...scenario.resume,
    templateId: tpl.id,
    customization: {
      ...scenario.resume.customization,
      fontFamily: tpl.recommendedFont,
      accentColor: tpl.defaultAccent,
      headingColor: tpl.defaultHeading,
      dividerColor: tpl.defaultDivider,
      pageSize: pageSizeId,
      compactMode: compact,
    },
  };

  return (
    <PaginatedResume
      resume={resume}
      zoom={1}
      showPageLabels={false}
      onPaginationChange={setPaginationInfo}
    />
  );
}

ReactDOM.createRoot(document.getElementById("audit-root")).render(<AuditApp />);
