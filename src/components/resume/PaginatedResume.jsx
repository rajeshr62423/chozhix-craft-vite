import React, { useLayoutEffect, useMemo, useRef, useState } from "react";
import { getTemplateConfig } from "../../templates";
import { getStyleTokens } from "../../templates/templateUtils";
import { getFontFamilyCss, getPageSizeMeta, getSectionItems, getTemplateMeta, hasRichHtml, splitLines } from "../../utils/resumeHelpers";

const SIDEBAR_PAD = 12;
const SIDEBAR_BORDER = 1;
const SIDEBAR_CHROME_Y = (SIDEBAR_PAD + SIDEBAR_BORDER) * 2; // 26px top+bottom chrome

/**
 * Decomposes visible sections into atomic, unbreakable blocks.
 * - Normal short roles stay atomically intact so they never split unnecessarily.
 * - Very long Experience entries (>5 total bullets) decompose into a header block
 *   (kept glued to its first bullet) + individual bullet blocks so no single block
 *   can ever exceed a full page, clip, or strand an orphaned heading on an empty page!
 */
function buildBlocksForSections(resume, sections, columnKey) {
  const blocks = [];

  sections.forEach((section, secIdx) => {
    const isFirstSection = secIdx === 0;
    if (section.type === "summary") {
      if (!resume.summary?.trim()) return;
      blocks.push({
        key: `${columnKey}-${section.id}-heading`,
        sectionId: section.id,
        sectionType: "summary",
        kind: "heading",
        title: section.title,
        isFirstSection,
        keepWithNext: true,
      });
      blocks.push({
        key: `${columnKey}-${section.id}-body`,
        sectionId: section.id,
        sectionType: "summary",
        kind: "entry",
        item: { text: resume.summary },
        isLastInSection: true,
      });
      return;
    }

    if (section.type === "skills" || section.type === "languages" || section.type === "interests") {
      const items = getSectionItems(resume, section);
      if (!items.length) return;
      blocks.push({
        key: `${columnKey}-${section.id}-heading`,
        sectionId: section.id,
        sectionType: section.type,
        kind: "heading",
        title: section.title,
        isFirstSection,
        keepWithNext: true,
      });
      blocks.push({
        key: `${columnKey}-${section.id}-group`,
        sectionId: section.id,
        sectionType: section.type,
        kind: "entry",
        item: section.type === "skills" ? { skills: items } : { items },
        isLastInSection: true,
      });
      return;
    }

    const items = getSectionItems(resume, section);
    if (!items.length) return;

    blocks.push({
      key: `${columnKey}-${section.id}-heading`,
      sectionId: section.id,
      sectionType: section.type,
      kind: "heading",
      title: section.title,
      isFirstSection,
      keepWithNext: true,
    });

    items.forEach((item, idx) => {
      const isLastItem = idx === items.length - 1;
      const respLines = section.type === "experience" && !hasRichHtml(item.responsibilities) ? splitLines(item.responsibilities) : [];
      const achLines = section.type === "experience" && !hasRichHtml(item.achievements) ? splitLines(item.achievements) : [];
      const shouldSplitBullets = section.type === "experience" && respLines.length + achLines.length > 5;

      if (shouldSplitBullets) {
        blocks.push({
          key: `${columnKey}-${section.id}-${item.id || idx}-hdr`,
          sectionId: section.id,
          sectionType: "experience",
          kind: "entry",
          item: { ...item, _isHeaderOnly: true },
          isLastInSection: false,
          keepWithNext: true,
          tightAfter: true,
        });

        respLines.forEach((line, bIdx) => {
          const isVeryLast = isLastItem && achLines.length === 0 && bIdx === respLines.length - 1;
          blocks.push({
            key: `${columnKey}-${section.id}-${item.id || idx}-r${bIdx}`,
            sectionId: section.id,
            sectionType: "experience",
            kind: "entry",
            item: { _isBulletBlock: true, _text: line },
            isLastInSection: isVeryLast,
            tightAfter: !isVeryLast,
          });
        });

        achLines.forEach((line, aIdx) => {
          const isVeryLast = isLastItem && aIdx === achLines.length - 1;
          blocks.push({
            key: `${columnKey}-${section.id}-${item.id || idx}-a${aIdx}`,
            sectionId: section.id,
            sectionType: "experience",
            kind: "entry",
            item: { _isBulletBlock: true, _text: line, _label: aIdx === 0 ? "Key Achievements" : undefined },
            isLastInSection: isVeryLast,
            tightAfter: !isVeryLast,
          });
        });
        return;
      }

      blocks.push({
        key: `${columnKey}-${section.id}-${item.id || idx}`,
        sectionId: section.id,
        sectionType: section.type,
        kind: "entry",
        item,
        isLastInSection: isLastItem,
      });
    });
  });

  return blocks;
}

/**
 * Packs measured atomic blocks into pages respecting:
 * - Page 1 reduced budget (after header)
 * - No extra top gap on blocks landing at the top of Page 2+
 * - Keep-heading-with-next-entry rule (only moving both when they fit together on a fresh page!)
 * - Never discarding or truncating content
 */
function packBlocksIntoPages(blocks, heightsMap, sectionSpacing, firstPageBudget, otherPageBudget) {
  if (!blocks.length) return [[]];
  const pages = [];
  let current = [];
  let used = 0;

  const getBudget = (pageIndex) => (pageIndex === 0 ? firstPageBudget : otherPageBudget);
  const getEffectiveHeight = (block, isTopOfPage) => {
    const raw = heightsMap[block.key] ?? 24;
    if (isTopOfPage && block.kind === "heading" && !block.isFirstSection) {
      return Math.max(0, raw - sectionSpacing);
    }
    return raw;
  };

  for (let i = 0; i < blocks.length; i += 1) {
    const block = blocks[i];
    const budget = getBudget(pages.length);
    const isTop = current.length === 0;
    const h = getEffectiveHeight(block, isTop);

    // Keep heading / experience-header glued to its next block when feasible
    if (block.keepWithNext && i + 1 < blocks.length) {
      let groupH = h;
      const next1 = blocks[i + 1];
      groupH += heightsMap[next1.key] ?? 24;
      // Also peek one more if heading -> experience-hdr -> first bullet
      if (next1.keepWithNext && i + 2 < blocks.length) {
        groupH += heightsMap[blocks[i + 2].key] ?? 24;
      }

      if (!isTop && used + groupH > budget && groupH <= otherPageBudget) {
        pages.push(current);
        current = [];
        used = 0;
      }
      const adjustedH = getEffectiveHeight(block, current.length === 0);
      current.push(block);
      used += adjustedH;
      continue;
    }

    if (!isTop && used + h > budget) {
      pages.push(current);
      current = [];
      used = 0;
    }

    const adjustedH = getEffectiveHeight(block, current.length === 0);
    current.push(block);
    used += adjustedH;
  }

  if (current.length > 0) {
    pages.push(current);
  }
  return pages;
}

function getOuterHeight(el) {
  if (!el) return 0;
  const rect = el.getBoundingClientRect();
  const style = window.getComputedStyle(el);
  const mt = parseFloat(style.marginTop) || 0;
  const mb = parseFloat(style.marginBottom) || 0;
  return rect.height + mt + mb;
}

export function PaginatedResume({
  resume,
  onPaginationChange,
  zoom = 1,
  activePage = null,
  printRef = null,
  showPageLabels = true,
  exportOptions = null,
  className = "",
}) {
  const measureRef = useRef(null);
  const [pagination, setPagination] = useState({
    pageCount: 1,
    mainPages: [[]],
    sidebarPages: [[]],
    headerHeight: 0,
    overflowPx: 0,
    fitsOnePage: true,
  });

  const orientation = exportOptions?.orientation === "landscape" ? "landscape" : "portrait";
  const showPhoto = exportOptions?.showPhoto !== false;
  const showPageNumbers = Boolean(exportOptions?.showPageNumbers);
  const showHeaderFooter = Boolean(exportOptions?.showHeaderFooter);
  const headerText = exportOptions?.headerText || "";
  const footerText = exportOptions?.footerText || "";
  const chromeTopPx = showHeaderFooter && headerText ? 22 : 0;
  const chromeBottomPx = showPageNumbers || (showHeaderFooter && footerText) ? 24 : 0;

  const effectiveResume = useMemo(() => {
    if (!resume) return null;
    if (showPhoto) return resume;
    return {
      ...resume,
      personal: {
        ...(resume.personal || {}),
        photoUrl: "",
      },
    };
  }, [resume, showPhoto]);

  const customization = effectiveResume?.customization || {};
  const templateMeta = getTemplateMeta(effectiveResume?.templateId);
  const templateConfig = getTemplateConfig(effectiveResume?.templateId);
  const basePageSize = getPageSizeMeta(customization.pageSize);
  const pageSize = useMemo(() => {
    if (orientation !== "landscape") return basePageSize;
    return {
      ...basePageSize,
      widthPx: basePageSize.heightPx,
      heightPx: basePageSize.widthPx,
      widthMm: basePageSize.heightMm,
      heightMm: basePageSize.widthMm,
      description: `${basePageSize.description} · Landscape`,
      cssSize: basePageSize.cssSize.replace("portrait", "landscape"),
    };
  }, [basePageSize, orientation]);
  const tokens = useMemo(
    () =>
      getStyleTokens(customization, {
        accentColor: templateMeta.defaultAccent,
        headingColor: templateMeta.defaultHeading,
        dividerColor: templateMeta.defaultDivider,
      }),
    [customization, templateMeta]
  );

  const fontFamilyCss = getFontFamilyCss(customization.fontFamily || templateMeta.recommendedFont);

  const useTwoColumn = useMemo(() => {
    if (customization.layoutMode === "single") return false;
    if (customization.layoutMode === "two-column") return true;
    return Boolean(templateConfig.isTwoColumn);
  }, [customization.layoutMode, templateConfig.isTwoColumn]);

  const sidebarSectionTypes = useMemo(() => {
    return templateConfig.sidebarSections?.length
      ? templateConfig.sidebarSections
      : ["skills", "languages", "certifications", "interests"];
  }, [templateConfig.sidebarSections]);

  const { mainSections, sidebarSections } = useMemo(() => {
    const visible = (resume?.sectionOrder || []).filter((s) => s.visible);
    if (!useTwoColumn) {
      return { mainSections: visible, sidebarSections: [] };
    }
    const side = [];
    const main = [];
    visible.forEach((s) => {
      if (sidebarSectionTypes.includes(s.type)) {
        side.push(s);
      } else {
        main.push(s);
      }
    });
    if (side.length === 0) {
      return { mainSections: visible, sidebarSections: [] };
    }
    return { mainSections: main, sidebarSections: side };
  }, [resume?.sectionOrder, useTwoColumn, sidebarSectionTypes]);

  const mainBlocks = useMemo(
    () => buildBlocksForSections(effectiveResume, mainSections, "main"),
    [effectiveResume, mainSections]
  );
  const sidebarBlocks = useMemo(
    () => buildBlocksForSections(effectiveResume, sidebarSections, "side"),
    [effectiveResume, sidebarSections]
  );

  const actuallyTwoCol = useTwoColumn && sidebarSections.length > 0;
  const colGap = 22;
  const innerWidth = pageSize.widthPx - tokens.pageMargin * 2;
  const sidebarRatio = Math.min(44, Math.max(24, tokens.sidebarWidth || 34)) / 100;
  const sidebarWidthPx = actuallyTwoCol ? Math.round((innerWidth - colGap) * sidebarRatio) : 0;
  const sidebarInnerWidthPx = actuallyTwoCol ? Math.max(80, sidebarWidthPx - SIDEBAR_CHROME_Y) : 0;
  const mainWidthPx = actuallyTwoCol ? innerWidth - colGap - sidebarWidthPx : innerWidth;

  const baseDocStyle = useMemo(
    () => ({
      fontFamily: fontFamilyCss,
      fontSize: `${tokens.baseFontPx}px`,
      lineHeight: tokens.lineHeight,
      fontWeight: tokens.fontWeight,
      color: tokens.primaryColor,
    }),
    [fontFamilyCss, tokens]
  );

  useLayoutEffect(() => {
    let rafId = null;
    let cancelled = false;

    const measure = () => {
      if (cancelled || !measureRef.current) return;
      const root = measureRef.current;

      const headerEl = root.querySelector('[data-measure="header"]');
      const headerHeight = headerEl ? getOuterHeight(headerEl) : 0;

      const heights = {};
      root.querySelectorAll("[data-block-key]").forEach((el) => {
        const key = el.getAttribute("data-block-key");
        if (key) {
          heights[key] = getOuterHeight(el);
        }
      });

      // Keep 2px safety cushion so sub-pixel rounding never overflows sheet bottom
      const fullPageContentBudget = Math.max(
        180,
        pageSize.heightPx - tokens.pageMargin * 2 - chromeTopPx - chromeBottomPx - 2
      );
      const firstPageBudget = Math.max(120, fullPageContentBudget - headerHeight);
      const sideFirstPageBudget = Math.max(100, firstPageBudget - SIDEBAR_CHROME_Y);
      const sideOtherPageBudget = Math.max(160, fullPageContentBudget - SIDEBAR_CHROME_Y);

      const packedMain = packBlocksIntoPages(mainBlocks, heights, tokens.sectionSpacing, firstPageBudget, fullPageContentBudget);
      const packedSide = actuallyTwoCol
        ? packBlocksIntoPages(sidebarBlocks, heights, tokens.sectionSpacing, sideFirstPageBudget, sideOtherPageBudget)
        : [[]];

      const totalPages = Math.max(1, packedMain.length, actuallyTwoCol ? packedSide.length : 1);

      const totalMainHeight = mainBlocks.reduce((acc, b) => acc + (heights[b.key] ?? 0), 0);
      const totalSideHeight = actuallyTwoCol
        ? sidebarBlocks.reduce((acc, b) => acc + (heights[b.key] ?? 0), 0) + SIDEBAR_CHROME_Y
        : 0;
      const maxColHeight = Math.max(totalMainHeight, totalSideHeight);
      const overflowPx = Math.max(0, Math.round(maxColHeight - firstPageBudget));
      const fitsOnePage = totalPages === 1;

      const nextState = {
        pageCount: totalPages,
        mainPages: packedMain,
        sidebarPages: packedSide,
        headerHeight,
        overflowPx,
        fitsOnePage,
      };
      setPagination(nextState);
      onPaginationChange?.({
        pageCount: totalPages,
        fitsOnePage,
        overflowPx,
        compactWarning: Boolean(tokens.compact && !fitsOnePage),
      });
    };

    rafId = requestAnimationFrame(measure);
    if (document.fonts?.ready) {
      document.fonts.ready.then(() => {
        if (!cancelled) requestAnimationFrame(measure);
      });
    }

    return () => {
      cancelled = true;
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [
    mainBlocks,
    sidebarBlocks,
    actuallyTwoCol,
    pageSize.heightPx,
    pageSize.widthPx,
    tokens.pageMargin,
    tokens.baseFontPx,
    tokens.headingPx,
    tokens.namePx,
    tokens.lineHeight,
    tokens.fontWeight,
    tokens.sidebarWidth,
    tokens.sectionSpacing,
    tokens.contentSpacing,
    tokens.compact,
    fontFamilyCss,
    chromeTopPx,
    chromeBottomPx,
    orientation,
    effectiveResume?.templateId,
    effectiveResume?.personal,
    effectiveResume?.summary,
    onPaginationChange,
  ]);

  const renderBlock = (block, isSidebar = false, isTopOfPage = false) => {
    if (block.kind === "heading") {
      return (
        <div
          style={{
            marginTop: block.isFirstSection || isTopOfPage ? 0 : tokens.sectionSpacing,
          }}
        >
          {templateConfig.renderHeading(block.title, tokens, isSidebar)}
        </div>
      );
    }
    const bottomGap = block.isLastInSection ? 0 : block.tightAfter ? 2 : tokens.contentSpacing;
    return (
      <div style={{ marginBottom: bottomGap }}>
        {templateConfig.renderEntry(block.sectionType, block.item, tokens, isSidebar)}
      </div>
    );
  };

  if (!effectiveResume) return null;

  const sidebarPos = templateConfig.sidebarPosition || "left";
  const pageIndices =
    activePage && activePage >= 1 && activePage <= pagination.pageCount
      ? [activePage - 1]
      : Array.from({ length: pagination.pageCount }, (_, i) => i);

  const portraitW = basePageSize.id === "LETTER" || basePageSize.id === "LEGAL" ? "8.5in" : "210mm";
  const portraitH = basePageSize.id === "LEGAL" ? "13.99in" : basePageSize.id === "LETTER" ? "10.99in" : "296.8mm";
  const printWidthCss = orientation === "landscape" ? portraitH : portraitW;
  const printHeightCss = orientation === "landscape" ? portraitW : portraitH;

  return (
    <div className={className}>
      {/* Hidden accurate off-screen measurement layer matching EXACT box geometry */}
      <div
        aria-hidden="true"
        className="no-print"
        style={{
          position: "fixed",
          left: "-10000px",
          top: 0,
          width: `${pageSize.widthPx}px`,
          padding: `${tokens.pageMargin}px`,
          boxSizing: "border-box",
          visibility: "hidden",
          pointerEvents: "none",
          ...baseDocStyle,
        }}
        ref={measureRef}
      >
        <div data-measure="header" style={{ display: "flow-root" }}>
          {templateConfig.renderHeader(effectiveResume, tokens)}
        </div>
        <div style={{ width: `${mainWidthPx}px` }}>
          {mainBlocks.map((b) => (
            <div key={b.key} data-block-key={b.key} style={{ display: "flow-root" }}>
              {renderBlock(b, false, false)}
            </div>
          ))}
        </div>
        {actuallyTwoCol && (
          <div style={{ width: `${sidebarInnerWidthPx}px`, boxSizing: "border-box" }}>
            {sidebarBlocks.map((b) => (
              <div key={b.key} data-block-key={b.key} style={{ display: "flow-root" }}>
                {renderBlock(b, true, false)}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Rendered real pages (zoom applies only to screen wrapper, NOT printed DOM) */}
      <div
        style={{
          transform: zoom !== 1 ? `scale(${zoom})` : undefined,
          transformOrigin: "top center",
        }}
      >
        <div ref={printRef} className="print-pages-container flex flex-col items-center gap-6">
          {pageIndices.map((pageIdx) => {
            const mBlocks = pagination.mainPages[pageIdx] || [];
            const sBlocks = pagination.sidebarPages[pageIdx] || [];
            const hasSidebarContent = actuallyTwoCol && sBlocks.length > 0;

            const mainColEl = (
              <div
                style={{
                  width: hasSidebarContent ? `${mainWidthPx}px` : "100%",
                  flexShrink: 0,
                  minWidth: 0,
                }}
              >
                {mBlocks.map((b, bIdx) => (
                  <div key={b.key} style={{ display: "flow-root" }}>
                    {renderBlock(b, false, bIdx === 0)}
                  </div>
                ))}
              </div>
            );

            const sideColEl = hasSidebarContent ? (
              <div
                style={{
                  width: `${sidebarWidthPx}px`,
                  flexShrink: 0,
                  minWidth: 0,
                  backgroundColor: templateConfig.sidebarBackground || "#f8fafc",
                  padding: `${SIDEBAR_PAD}px`,
                  borderRadius: 4,
                  boxSizing: "border-box",
                  alignSelf: "flex-start",
                  border: `${SIDEBAR_BORDER}px solid ${tokens.dividerColor}`,
                }}
              >
                {sBlocks.map((b, bIdx) => (
                  <div key={b.key} style={{ display: "flow-root" }}>
                    {renderBlock(b, true, bIdx === 0)}
                  </div>
                ))}
              </div>
            ) : null;

            return (
              <div key={pageIdx} className="flex flex-col items-center">
                {showPageLabels && (
                  <div className="no-print mb-1.5 flex w-full items-center justify-between text-[11px] font-medium text-[#888888]">
                    <span>
                      Page {pageIdx + 1} of {pagination.pageCount}
                    </span>
                    <span>
                      {pageSize.label} ({pageSize.description})
                    </span>
                  </div>
                )}
                <article
                  className="resume-sheet shadow-sheet"
                  style={{
                    width: `${pageSize.widthPx}px`,
                    height: `${pageSize.heightPx}px`,
                    padding: `${tokens.pageMargin}px`,
                    backgroundColor: tokens.pageBackground,
                    display: "flex",
                    flexDirection: "column",
                    "--sheet-print-w": printWidthCss,
                    "--sheet-print-h": printHeightCss,
                    ...baseDocStyle,
                  }}
                >
                  {chromeTopPx > 0 && (
                    <div
                      style={{
                        height: `${chromeTopPx}px`,
                        flexShrink: 0,
                        fontSize: "9px",
                        color: tokens.secondaryColor,
                        borderBottom: `1px solid ${tokens.dividerColor}`,
                        marginBottom: 4,
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                      }}
                    >
                      <span>{headerText}</span>
                      <span>{effectiveResume.personal?.fullName || ""}</span>
                    </div>
                  )}

                  <div style={{ flex: 1, minHeight: 0, overflow: "hidden" }}>
                    {pageIdx === 0 && (
                      <div style={{ display: "flow-root" }}>
                        {templateConfig.renderHeader(effectiveResume, tokens)}
                      </div>
                    )}

                    {hasSidebarContent ? (
                      <div style={{ display: "flex", gap: `${colGap}px`, alignItems: "flex-start" }}>
                        {sidebarPos === "left" ? (
                          <>
                            {sideColEl}
                            {mainColEl}
                          </>
                        ) : (
                          <>
                            {mainColEl}
                            {sideColEl}
                          </>
                        )}
                      </div>
                    ) : (
                      mainColEl
                    )}
                  </div>

                  {chromeBottomPx > 0 && (
                    <div
                      style={{
                        height: `${chromeBottomPx}px`,
                        flexShrink: 0,
                        fontSize: "9px",
                        color: tokens.secondaryColor,
                        borderTop: `1px solid ${tokens.dividerColor}`,
                        marginTop: 4,
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                      }}
                    >
                      <span>{showHeaderFooter ? footerText : ""}</span>
                      {showPageNumbers && (
                        <span>
                          Page {pageIdx + 1} of {pagination.pageCount}
                        </span>
                      )}
                    </div>
                  )}
                </article>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export default PaginatedResume;
