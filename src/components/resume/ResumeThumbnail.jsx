import React, { useMemo } from "react";
import { getTemplateConfig } from "../../templates";
import { getStyleTokens } from "../../templates/templateUtils";
import { getFontFamilyCss, getPageSizeMeta, getSectionItems, getTemplateMeta } from "../../utils/resumeHelpers";

/**
 * Lightweight, non-measuring thumbnail rendering Page 1 scaled down cleanly
 * for Dashboard cards, My Resumes library, and Template gallery cards.
 */
export function ResumeThumbnail({ resume, templateOverride = null, width = 220, className = "" }) {
  const effectiveTemplateId = templateOverride || resume?.templateId || "ats-professional";
  const templateMeta = getTemplateMeta(effectiveTemplateId);
  const templateConfig = getTemplateConfig(effectiveTemplateId);
  const pageSize = getPageSizeMeta(resume?.customization?.pageSize || "A4");

  const tokens = useMemo(
    () =>
      getStyleTokens(
        {
          ...(resume?.customization || {}),
          ...(templateOverride
            ? {
                accentColor: templateMeta.defaultAccent,
                headingColor: templateMeta.defaultHeading,
                dividerColor: templateMeta.defaultDivider,
                layoutMode: "auto",
              }
            : {}),
        },
        {
          accentColor: templateMeta.defaultAccent,
          headingColor: templateMeta.defaultHeading,
          dividerColor: templateMeta.defaultDivider,
        }
      ),
    [resume?.customization, templateOverride, templateMeta]
  );

  const fontFamilyCss = getFontFamilyCss(
    templateOverride ? templateMeta.recommendedFont : resume?.customization?.fontFamily || templateMeta.recommendedFont
  );

  const scale = width / pageSize.widthPx;
  const height = Math.round(pageSize.heightPx * scale);

  const visible = (resume?.sectionOrder || []).filter((s) => s.visible);
  const isTwoCol = Boolean(templateConfig.isTwoColumn && (templateOverride || resume?.customization?.layoutMode !== "single"));
  const sideTypes = templateConfig.sidebarSections || [];
  const sideSections = isTwoCol ? visible.filter((s) => sideTypes.includes(s.type)) : [];
  const mainSections = isTwoCol && sideSections.length ? visible.filter((s) => !sideTypes.includes(s.type)) : visible;

  const renderSection = (sec, isSidebar = false) => {
    if (sec.type === "summary") {
      if (!resume?.summary) return null;
      return (
        <div key={sec.id} style={{ marginBottom: tokens.sectionSpacing }}>
          {templateConfig.renderHeading(sec.title, tokens, isSidebar)}
          {templateConfig.renderEntry("summary", { text: resume.summary }, tokens, isSidebar)}
        </div>
      );
    }
    const items = getSectionItems(resume, sec);
    if (!items.length) return null;
    if (sec.type === "skills" || sec.type === "languages" || sec.type === "interests") {
      return (
        <div key={sec.id} style={{ marginBottom: tokens.sectionSpacing }}>
          {templateConfig.renderHeading(sec.title, tokens, isSidebar)}
          {templateConfig.renderEntry(sec.type, sec.type === "skills" ? { skills: items } : { items }, tokens, isSidebar)}
        </div>
      );
    }
    return (
      <div key={sec.id} style={{ marginBottom: tokens.sectionSpacing }}>
        {templateConfig.renderHeading(sec.title, tokens, isSidebar)}
        <div style={{ display: "flex", flexDirection: "column", gap: tokens.contentSpacing }}>
          {items.slice(0, 3).map((item, idx) => (
            <div key={item.id || idx}>{templateConfig.renderEntry(sec.type, item, tokens, isSidebar)}</div>
          ))}
        </div>
      </div>
    );
  };

  return (
    <div
      className={`relative overflow-hidden rounded border border-[#E5E5E5] bg-white ${className}`}
      style={{ width: `${width}px`, height: `${height}px` }}
    >
      <div
        style={{
          width: `${pageSize.widthPx}px`,
          height: `${pageSize.heightPx}px`,
          padding: `${tokens.pageMargin}px`,
          boxSizing: "border-box",
          transform: `scale(${scale})`,
          transformOrigin: "top left",
          backgroundColor: tokens.pageBackground,
          fontFamily: fontFamilyCss,
          fontSize: `${tokens.baseFontPx}px`,
          lineHeight: tokens.lineHeight,
          color: tokens.primaryColor,
          pointerEvents: "none",
          userSelect: "none",
        }}
      >
        {templateConfig.renderHeader(resume || {}, tokens)}
        {isTwoCol && sideSections.length > 0 ? (
          <div style={{ display: "flex", gap: 22, alignItems: "flex-start" }}>
            {templateConfig.sidebarPosition === "left" ? (
              <>
                <div style={{ width: "33%", backgroundColor: templateConfig.sidebarBackground || "#f8fafc", padding: 10, borderRadius: 4, border: `1px solid ${tokens.dividerColor}` }}>
                  {sideSections.map((s) => renderSection(s, true))}
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>{mainSections.map((s) => renderSection(s, false))}</div>
              </>
            ) : (
              <>
                <div style={{ flex: 1, minWidth: 0 }}>{mainSections.map((s) => renderSection(s, false))}</div>
                <div style={{ width: "33%", backgroundColor: templateConfig.sidebarBackground || "#f8fafc", padding: 10, borderRadius: 4, border: `1px solid ${tokens.dividerColor}` }}>
                  {sideSections.map((s) => renderSection(s, true))}
                </div>
              </>
            )}
          </div>
        ) : (
          <div>{mainSections.map((s) => renderSection(s, false))}</div>
        )}
      </div>
    </div>
  );
}

export default ResumeThumbnail;
