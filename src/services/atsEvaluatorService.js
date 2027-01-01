import { v4 as uuidv4 } from "uuid";
import axiosInstance, { isBackendConfigured } from "./axiosInstance";
import { COMPETENCY_TAXONOMY, WEAK_PHRASES, parseResumeSignals } from "../utils/resumeExtractor";

export const RECRUITER_SYSTEM_RUBRIC = `
Act as an exceptionally experienced Senior HR Director, Executive Recruiter, Talent Acquisition Specialist, and ATS Consultant with 50+ years of equivalent recruitment expertise.
Evaluate objectively, critically, fairly, and strictly from verbatim resume evidence.
- Never inflate scores or invent skills, metrics, dates, or achievements.
- Clearly separate ATS compatibility from candidate presentation quality.
- Never discriminate on age, gender, religion, ethnicity, disability, or other protected characteristics.
- Treat employment gaps and career transitions neutrally in context, never as automatic negatives.
- Label unverified claims as verification points, never as fraudulent.
- Never guarantee ATS selection or interview calls.
`.trim();

function clamp(val, min, max) {
  return Math.max(min, Math.min(max, Math.round(val)));
}

function escapeRegex(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function extractJdAnalysis(jobDescription = "", signals) {
  const jd = (jobDescription || "").trim();
  if (!jd || jd.length < 30) return null;

  const jdLower = jd.toLowerCase();
  const resumeLower = signals.text.toLowerCase();

  // Extract required competencies from taxonomy matching JD
  const jdSkills = [];
  const seen = new Set();
  for (const term of COMPETENCY_TAXONOMY) {
    const p = new RegExp(`(^|[^a-zA-Z0-9+#.])${escapeRegex(term)}(?=$|[^a-zA-Z0-9+#.])`, "i");
    if (p.test(jd) && !seen.has(term.toLowerCase())) {
      seen.add(term.toLowerCase());
      jdSkills.push(term);
    }
  }

  // Also pull high-signal uppercase acronyms / domain terms (skip substrings already covered by multi-word phrases like "REST API")
  const existingWords = new Set(
    jdSkills.flatMap((s) => s.toLowerCase().split(/[\s/-]+/)).filter(Boolean)
  );
  const acronymMatches = jd.match(/\b[A-Z][A-Z0-9+#/-]{1,8}\b/g) || [];
  const STOP_ACRONYMS = new Set(["AND", "THE", "FOR", "WITH", "YOU", "OUR", "ARE", "NOT", "WILL", "WHO", "ALL", "HAS", "HAVE", "ANY", "NEW", "JOB", "ROLE", "REQ", "MIN", "MAX", "URL", "USA", "PDF", "ETC", "PER", "MUST", "PLUS", "NICE", "FULL", "TIME", "WORK", "FROM", "HOME", "DAYS", "WEEK", "YEAR", "BOTH", "HIGH", "LOW", "THIS", "THAT"]);
  for (const ac of acronymMatches) {
    if (STOP_ACRONYMS.has(ac) || ac.length < 2) continue;
    const key = ac.toLowerCase();
    if (!seen.has(key) && !existingWords.has(key) && ac.length <= 8) {
      seen.add(key);
      jdSkills.push(ac);
    }
  }

  // Limit to meaningful top 30 JD keywords
  const targetKeywords = jdSkills.slice(0, 30);
  const matchedKeywords = [];
  const missingKeywords = [];
  const keywordEvidence = [];

  for (const kw of targetKeywords) {
    const p = new RegExp(`(^|[^a-zA-Z0-9+#.])${escapeRegex(kw)}(?=$|[^a-zA-Z0-9+#.])`, "i");
    if (p.test(signals.text)) {
      matchedKeywords.push(kw);
      // Find a short verbatim line as evidence
      const matchingLine = signals.cleanedBullets.find((b) => p.test(b)) ||
        signals.text.split("\n").find((l) => p.test(l) && l.length > 10) ||
        kw;
      keywordEvidence.push({ keyword: kw, excerpt: matchingLine.slice(0, 140) });
    } else {
      missingKeywords.push(kw);
    }
  }

  // Extract required years of experience mentioned in JD
  const yrsMatches = [...jd.matchAll(/(\d{1,2})\s*\+?\s*(?:to\s*\d{1,2}\s*)?years?(?:\s+of)?(?:\s+\w+){0,3}\s+experience/gi)];
  const requiredYears = yrsMatches.length
    ? Math.max(...yrsMatches.map((m) => parseInt(m[1], 10)).filter((n) => n >= 0 && n <= 25))
    : null;

  // Split JD into requirement lines & classify mandatory vs preferred
  const rawLines = jd
    .split(/\r?\n|(?<=[.!?])\s+/)
    .map((l) => l.replace(/^[-•*▪▸●◦]\s*/, "").trim())
    .filter((l) => l.length >= 22 && l.length <= 240);

  const mandatoryReqs = [];
  const preferredReqs = [];
  for (const line of rawLines) {
    const isPref = /\b(preferred|nice to have|bonus|plus|desired|ideally|advantage|good to have)\b/i.test(line);
    const isMand = /\b(must|required|minimum|mandatory|essential|need to|proven experience|hands-on|proficiency|strong experience|experience with|experience in|responsible for|bachelor|master|degree|certification)\b/i.test(line);
    if (isPref && preferredReqs.length < 6) {
      preferredReqs.push(line);
    } else if (isMand && mandatoryReqs.length < 8) {
      mandatoryReqs.push(line);
    }
  }

  // Requirement-by-requirement evaluation using verbatim overlap
  const compareRequirement = (reqText, type) => {
    const reqSkills = targetKeywords.filter((kw) =>
      new RegExp(`(^|[^a-zA-Z0-9+#.])${escapeRegex(kw)}(?=$|[^a-zA-Z0-9+#.])`, "i").test(reqText)
    );
    const meaningfulWords = reqText
      .toLowerCase()
      .replace(/[^a-z0-9+#.\s-]/g, " ")
      .split(/\s+/)
      .filter((w) => w.length >= 5 && !["experience", "required", "preferred", "strong", "ability", "using", "across", "working", "hands", "years", "including", "skills", "knowledge", "understanding", "building", "proven", "excellent", "degree", "minimum", "bonus", "should", "within", "related", "field"].includes(w));

    const matchedReqSkills = reqSkills.filter((sk) =>
      new RegExp(`(^|[^a-zA-Z0-9+#.])${escapeRegex(sk)}(?=$|[^a-zA-Z0-9+#.])`, "i").test(signals.text)
    );
    const wordHits = meaningfulWords.filter((w) => resumeLower.includes(w));

    let status = "Not Evidenced";
    let evidence = "No direct supporting evidence located in the extracted resume text.";

    if (reqSkills.length > 0) {
      const ratio = matchedReqSkills.length / reqSkills.length;
      if (ratio >= 0.7) {
        status = "Met";
        const firstMatched = matchedReqSkills[0];
        const found = keywordEvidence.find((k) => k.keyword === firstMatched);
        evidence = found ? `Matched ${matchedReqSkills.join(", ")}: "${found.excerpt}"` : `Matched ${matchedReqSkills.join(", ")}.`;
      } else if (ratio > 0 || wordHits.length >= 2) {
        status = "Partially Evidenced";
        evidence = matchedReqSkills.length
          ? `Found ${matchedReqSkills.join(", ")}; missing ${reqSkills.filter((s) => !matchedReqSkills.includes(s)).join(", ")}.`
          : `Related context found (${wordHits.slice(0, 3).join(", ")}), but named requirement (${reqSkills.join(", ")}) is not explicitly stated.`;
      }
    } else if (meaningfulWords.length > 0) {
      const ratio = wordHits.length / meaningfulWords.length;
      if (ratio >= 0.45) {
        status = "Met";
        evidence = `Direct terminology match on: ${[...new Set(wordHits)].slice(0, 4).join(", ")}.`;
      } else if (ratio >= 0.2) {
        status = "Partially Evidenced";
        evidence = `Partial context found (${[...new Set(wordHits)].slice(0, 3).join(", ")}). Consider clarifying scope if you have direct experience.`;
      }
    }

    return { type, requirement: reqText, status, evidence };
  };

  const comparisons = [
    ...mandatoryReqs.map((r) => compareRequirement(r, "Mandatory")),
    ...preferredReqs.map((r) => compareRequirement(r, "Preferred")),
  ];

  // Transferable skills (present in resume, relevant adjacent competencies even if not exact JD word)
  const transferableSkills = signals.skillsWithContext
    .filter((sk) => !matchedKeywords.some((m) => m.toLowerCase() === sk.toLowerCase()))
    .slice(0, 8);

  // Experience level comparison
  let experienceFit = "Not specified in job description";
  let experiencePenalty = 0;
  if (requiredYears !== null) {
    if (signals.totalExperienceYears === 0) {
      experienceFit = `JD references ${requiredYears}+ yrs experience; resume does not display dated work history to verify tenure.`;
      experiencePenalty = Math.min(20, requiredYears * 4);
    } else if (signals.totalExperienceYears >= requiredYears) {
      experienceFit = `Meets tenure benchmark (~${signals.totalExperienceYears} yrs dated history vs ${requiredYears}+ yrs stated).`;
    } else if (signals.totalExperienceYears >= requiredYears * 0.7) {
      experienceFit = `Slightly below tenure benchmark (~${signals.totalExperienceYears} yrs vs ${requiredYears}+ yrs stated). Relevant depth and achievements can offset tenure variance.`;
      experiencePenalty = 6;
    } else {
      experienceFit = `Below stated tenure benchmark (~${signals.totalExperienceYears} yrs vs ${requiredYears}+ yrs stated). Ensure the strongest direct impact evidence is prominently placed.`;
      experiencePenalty = 14;
    }
  }

  // Honest Job Match Score (0..100)
  const keywordScore = targetKeywords.length > 0
    ? (matchedKeywords.length / targetKeywords.length) * 65
    : 35;
  const mandatoryList = comparisons.filter((c) => c.type === "Mandatory");
  const reqScore = mandatoryList.length > 0
    ? (mandatoryList.reduce((acc, c) => acc + (c.status === "Met" ? 1 : c.status === "Partially Evidenced" ? 0.5 : 0), 0) / mandatoryList.length) * 35
    : 20;
  const matchScore = clamp(keywordScore + reqScore - experiencePenalty, 8, 96);

  // Interview preparation guidance tied to REAL gaps & verification points
  const interviewPrep = [];
  if (missingKeywords.length > 0) {
    interviewPrep.push(
      `Be ready to discuss transferable experience or hands-on familiarity for JD terms not highlighted on your resume: ${missingKeywords.slice(0, 5).join(", ")}. Never overstate proficiency — explain accurately what you have used vs learned.`
    );
  }
  if (requiredYears !== null && signals.totalExperienceYears < requiredYears) {
    interviewPrep.push(
      `Prepare concrete examples demonstrating ownership and scope comparable to a ${requiredYears}+ year role (architecture decisions, business impact, or mentoring).`
    );
  }
  if (signals.quantifiedBullets.length > 0) {
    interviewPrep.push(
      `Review the baseline, methodology, and your individual contribution behind your quantified results (e.g., "${signals.quantifiedBullets[0].slice(0, 90)}...") so you can answer follow-up verification questions crisply.`
    );
  }
  if (jdLower.includes("system design") || jdLower.includes("architecture")) {
    interviewPrep.push("Prepare one end-to-end architecture walkthrough covering trade-offs, bottlenecks, scalability, and failure recovery from a system you actually built.");
  }
  if (jdLower.includes("stakeholder") || jdLower.includes("cross-functional") || jdLower.includes("lead")) {
    interviewPrep.push("Prepare two STAR stories showing cross-functional alignment, prioritization trade-offs, and how you resolved conflicting stakeholder expectations.");
  }
  if (interviewPrep.length === 0) {
    interviewPrep.push("Prepare concise STAR narratives linking your most relevant achievements directly to the core problems described in the posting.");
  }

  return {
    matchScore,
    requiredYears,
    experienceFit,
    totalJdKeywords: targetKeywords.length,
    matchedKeywords,
    missingKeywords,
    keywordEvidence,
    comparisons,
    transferableSkills,
    suitabilityAssessment:
      matchScore >= 78
        ? "Strong alignment with core stated requirements based on submitted text. Minor targeted phrasing refinements can further sharpen screening clarity."
        : matchScore >= 58
          ? "Moderate alignment — several mandatory competencies are demonstrated, though key role-specific evidence or keywords are under-represented or missing."
          : matchScore >= 38
            ? "Partial alignment — notable gaps appear between stated role requirements and demonstrated resume evidence. Assess honestly before applying and emphasize genuine transferable work."
            : "Limited evidenced alignment with this job description. Applying as-is carries high screening risk unless directly relevant experience is currently omitted from the resume.",
    interviewPrep,
  };
}

/**
 * Produce a fact-preserving suggested rewrite of a real bullet/excerpt WITHOUT inventing metrics or skills.
 */
function buildFactPreservingRewrite(excerpt) {
  let rewritten = excerpt.trim();
  const changes = [];
  for (const wp of WEAK_PHRASES) {
    wp.regex.lastIndex = 0;
    if (wp.regex.test(rewritten)) {
      const firstReplacement = wp.replacement.split("/")[0].trim();
      rewritten = rewritten.replace(wp.regex, firstReplacement);
      changes.push(`Replaced passive "${wp.label}" with active "${firstReplacement}"`);
    }
  }
  rewritten = rewritten.replace(/\s{2,}/g, " ").trim();
  if (rewritten.length > 0) rewritten = rewritten.charAt(0).toUpperCase() + rewritten.slice(1);
  if (rewritten.length > 12 && !/[.!?]$/.test(rewritten)) rewritten += ".";
  const hasMetric = /\d/.test(rewritten);
  if (!hasMetric) {
    rewritten += " [Add verified outcome or scope only if true, e.g. users served, latency/cost change, or team size.]";
    changes.push("Flagged missing scope/outcome prompt without fabricating numbers");
  }
  return { rewritten, changes };
}

/**
 * Core deterministic evidence-based Senior Recruitment Expert evaluator.
 * Strictly zero inflation, zero hallucinated evidence, zero discriminatory factors.
 */
function runLocalExpertEvaluation({ signals, targetRole, experienceLevel, jobDescription }) {
  const jdAnalysis = extractJdAnalysis(jobDescription, signals);
  const effectiveRole = (targetRole || "").trim();

  // -----------------------------------------------------------------------
  // 1. Keyword optimization (Max: 20)
  // -----------------------------------------------------------------------
  let kwScore = 0;
  const kwEvidence = [];
  const kwMissing = [];
  const kwRecs = [];

  if (jdAnalysis && jdAnalysis.totalJdKeywords > 0) {
    const ratio = jdAnalysis.matchedKeywords.length / jdAnalysis.totalJdKeywords;
    kwScore = clamp(ratio * 20, 2, 19);
    kwEvidence.push(
      `Matched ${jdAnalysis.matchedKeywords.length} of ${jdAnalysis.totalJdKeywords} role-specific terms from the supplied job description: ${jdAnalysis.matchedKeywords.slice(0, 10).join(", ") || "none"}.`
    );
    if (jdAnalysis.missingKeywords.length > 0) {
      kwMissing.push(`Missing JD terminology: ${jdAnalysis.missingKeywords.slice(0, 10).join(", ")}.`);
      kwRecs.push("Mirror exact phrasing from the job description ONLY for competencies you genuinely possess and can defend in an interview.");
    }
  } else {
    const skillCount = signals.detectedSkills.length;
    const baseKw = Math.min(13, skillCount * 0.9);
    const contextBonus = signals.skillsWithContext.length >= 6 ? 4 : signals.skillsWithContext.length >= 3 ? 2 : 0;
    const roleMatchBonus = effectiveRole && signals.text.toLowerCase().includes(effectiveRole.toLowerCase().split(" ")[0]) ? 2 : 0;
    kwScore = clamp(baseKw + contextBonus + roleMatchBonus, 2, 18);
    if (signals.detectedSkills.length > 0) {
      kwEvidence.push(`Identified ${signals.detectedSkills.length} recognizable domain keywords (${signals.detectedSkills.slice(0, 10).join(", ")}).`);
    } else {
      kwMissing.push("Few standard industry/technical keywords were detected across the text.");
    }
    kwMissing.push("No job description was supplied; keyword scoring reflects general industry terminology rather than exact role matching.");
    kwRecs.push("Paste the target job description to unlock exact mandatory-vs-preferred keyword optimization scoring.");
  }
  if (signals.nonStandardHeaders.length > 0) {
    kwScore = clamp(kwScore - 2, 0, 20);
    kwMissing.push(`Non-standard headings (${signals.nonStandardHeaders.map((h) => h.text).join(", ")}) weaken ATS section indexing.`);
  }

  // -----------------------------------------------------------------------
  // 2. Skills and competency relevance (Max: 20)
  // -----------------------------------------------------------------------
  let skillsScore = 0;
  const skEvidence = [];
  const skMissing = [];
  const skRecs = [];

  const hasSkillsSection = Boolean(signals.sections.skills?.length);
  const contextualRatio = signals.detectedSkills.length > 0
    ? signals.skillsWithContext.length / Math.min(40, signals.detectedSkills.length)
    : 0;

  skillsScore =
    (hasSkillsSection ? 5 : 1) +
    Math.min(7, signals.detectedSkills.length * 0.55) +
    contextualRatio * 7;
  if (jdAnalysis && jdAnalysis.totalJdKeywords > 0) {
    const jdSkillMatch = jdAnalysis.matchedKeywords.length / jdAnalysis.totalJdKeywords;
    skillsScore = skillsScore * 0.5 + jdSkillMatch * 20 * 0.5;
  }
  skillsScore = clamp(skillsScore, 2, 19);

  if (signals.skillsWithContext.length > 0) {
    skEvidence.push(`${signals.skillsWithContext.length} competencies are backed by experience/project context: ${signals.skillsWithContext.slice(0, 10).join(", ")}.`);
  }
  if (signals.skillsWithoutContext.length > 0) {
    skMissing.push(`${signals.skillsWithoutContext.length} listed skills lack contextual evidence inside experience/projects: ${signals.skillsWithoutContext.slice(0, 8).join(", ")}.`);
    skRecs.push("Senior recruiters discount bare keyword lists. Demonstrate where and how you applied core skills inside experience or project bullets.");
  }
  if (!hasSkillsSection) {
    skMissing.push("No dedicated Skills/Competencies section heading was detected.");
    skRecs.push("Add a clearly labeled 'Skills' section grouped logically by category (e.g., Languages, Frameworks, Cloud/Tools).");
  }

  // -----------------------------------------------------------------------
  // 3. Work experience relevance (Max: 20)
  // -----------------------------------------------------------------------
  let expScore = 0;
  const expEvidence = [];
  const expMissing = [];
  const expRecs = [];

  const hasExpSection = Boolean(signals.sections.experience?.length);
  const isEntry = /fresher|intern|graduate|entry/i.test(experienceLevel || "");
  if (hasExpSection) {
    expScore += 6;
    expScore += Math.min(6, signals.experienceCount * 2.2);
    expScore += Math.min(4, signals.dateRanges.length * 1.5);
    expScore += Math.min(3, signals.strongVerbHits.length * 0.45);
    if (signals.dateIssues.length > 0) expScore -= 2;
    if (signals.leadershipCount >= 2) expScore += 1;
    expEvidence.push(`Work Experience section present with ${signals.experienceCount} role(s) and ~${signals.totalExperienceYears} yrs of dated timeline coverage.`);
  } else if (isEntry && signals.projectCount >= 1) {
    expScore = clamp(8 + signals.projectCount * 2.5, 6, 15);
    expEvidence.push(`Entry-level/graduate profile evaluated in context: ${signals.projectCount} project(s) provide practical evidence in place of formal employment.`);
    expRecs.push("Highlight internships, capstone projects, open-source contributions, or freelance work with dates and measurable outcomes.");
  } else {
    expScore = 3;
    expMissing.push("No dedicated Work Experience section was detected.");
    expRecs.push("Add a clearly structured 'Work Experience' section with Job Title, Company, Location, Dates, and impact-focused bullets.");
  }
  if (signals.dateIssues.length > 0) {
    expMissing.push(...signals.dateIssues);
    expRecs.push("Verify and standardize all employment start/end dates (e.g., 'Jan 2022 – Present') for clean ATS timeline parsing.");
  }
  if (signals.weakPhraseHits.length >= 2) {
    expScore -= Math.min(3, Math.floor(signals.weakPhraseHits.length / 2));
    expMissing.push(`${signals.weakPhraseHits.length} bullet lines rely on passive duty phrasing (e.g., "${signals.weakPhraseHits[0].phrase}").`);
    expRecs.push("Shift bullets from job duties ('responsible for') to direct ownership and execution verbs backed by real outcomes.");
  }
  expScore = clamp(expScore, 2, 19);

  // -----------------------------------------------------------------------
  // 4. Professional achievements (Max: 15)
  // -----------------------------------------------------------------------
  let achScore = 0;
  const achEvidence = [];
  const achMissing = [];
  const achRecs = [];

  const qCount = signals.quantifiedBullets.length;
  achScore = Math.min(11, qCount * 2.2) + (signals.sections.achievements?.length ? 2 : 0) + (signals.leadershipCount >= 2 ? 1.5 : 0);
  if (signals.unquantifiedBullets.length >= 5 && qCount === 0) achScore = 2;
  achScore = clamp(achScore, 1, 14);

  if (qCount > 0) {
    achEvidence.push(`Found ${qCount} bullet(s)/line(s) with quantified metrics or scope (e.g., "${signals.quantifiedBullets[0].slice(0, 115)}").`);
  } else {
    achMissing.push("No quantified business impact, scale, revenue, latency, cost, or efficiency metrics were found.");
  }
  if (qCount < 3) {
    achMissing.push("Insufficient measurable outcomes to distinguish top-performing candidates during director-level screening.");
    achRecs.push("Where true and verifiable, attach concrete scope or before/after metrics (%, volume, turnaround time, cost, user count) to your top 3–5 achievements.");
  }

  // -----------------------------------------------------------------------
  // 5. Resume structure and formatting (Max: 10)
  // -----------------------------------------------------------------------
  let fmtScore = 10;
  const fmtEvidence = [];
  const fmtMissing = [];
  const fmtRecs = [];

  const coreSectionsPresent = ["summary", "experience", "education", "skills"].filter((k) => Boolean(signals.sections[k]?.length));
  if (coreSectionsPresent.length < 4) {
    fmtScore -= (4 - coreSectionsPresent.length) * 1.4;
    const missingNames = ["summary", "experience", "education", "skills"].filter((k) => !signals.sections[k]?.length);
    fmtMissing.push(`Missing standard ATS section(s): ${missingNames.join(", ")}.`);
  } else {
    fmtEvidence.push(`All 4 core ATS sections recognized: ${coreSectionsPresent.join(", ")}.`);
  }
  const contactHits = [
    signals.contacts.email ? "Email" : null,
    signals.contacts.phone ? "Phone" : null,
    signals.contacts.hasLinkedIn ? "LinkedIn" : null,
    signals.contacts.hasLocation ? "Location" : null,
  ].filter(Boolean);
  if (contactHits.length >= 3) {
    fmtEvidence.push(`Complete header contact signals detected (${contactHits.join(", ")}).`);
  } else {
    fmtScore -= 1.2;
    fmtMissing.push(`Incomplete contact metadata detected (found: ${contactHits.join(", ") || "none"}).`);
    fmtRecs.push("Ensure email, phone number, city/country (or Remote), and LinkedIn/portfolio URL appear cleanly as selectable text in the header.");
  }
  if (signals.nonStandardHeaders.length > 0) fmtScore -= 1.5;
  if (signals.wordCount < 180) fmtScore -= 2;
  else if (signals.wordCount > 1350) fmtScore -= 1;
  fmtScore = clamp(fmtScore, 2, 10);
  signals.formattingIssues.forEach((issue) => {
    if (!fmtMissing.includes(issue)) fmtMissing.push(issue);
  });
  if (signals.pageCount > 2 && signals.totalExperienceYears < 10) {
    fmtRecs.push(`Estimated ${signals.pageCount} pages for ~${signals.totalExperienceYears || "limited"} yrs experience — tighten older details toward 1–2 concise pages.`);
  }

  // -----------------------------------------------------------------------
  // 6. Education and certifications (Max: 10)
  // -----------------------------------------------------------------------
  let eduScore = 0;
  const eduEvidence = [];
  const eduMissing = [];
  const eduRecs = [];

  if (signals.sections.education?.length || signals.uniqueDegrees.length > 0) {
    eduScore += 5.5;
    eduEvidence.push(
      signals.uniqueDegrees.length
        ? `Education credentials identified: ${signals.uniqueDegrees.join(", ")}.`
        : "Education section heading and entries are present."
    );
  } else {
    eduScore += 1;
    eduMissing.push("No Education section or degree credential was recognized.");
    eduRecs.push("Add an Education section listing institution, qualification, field of study, and completion year (if applicable).");
  }
  if (signals.uniqueCerts.length > 0 || signals.sections.certifications?.length) {
    eduScore += 3.5;
    eduEvidence.push(
      signals.uniqueCerts.length
        ? `Certifications/credentials noted: ${signals.uniqueCerts.slice(0, 5).join(", ")}.`
        : "Certifications section is present."
    );
  } else {
    eduMissing.push("No recognized industry certifications or structured professional development entries detected.");
    eduRecs.push("Include relevant verified certifications, licenses, or continuing education only if genuinely completed.");
  }
  eduScore = clamp(eduScore, 1, 10);

  // -----------------------------------------------------------------------
  // 7. Grammar and readability (Max: 5)
  // -----------------------------------------------------------------------
  let gramScore = 5;
  const gramEvidence = [];
  const gramMissing = [];
  const gramRecs = [];

  if (signals.firstPersonCount >= 3) {
    gramScore -= 1;
    gramMissing.push(`Contains ${signals.firstPersonCount} first-person pronouns (I/me/my).`);
    gramRecs.push("Rewrite sentences to omit first-person pronouns for crisp resume register.");
  }
  if (signals.buzzwordHits.length >= 2) {
    gramScore -= 1;
    gramMissing.push(`Contains generic buzzwords (${signals.buzzwordHits.slice(0, 4).join(", ")}).`);
    gramRecs.push("Replace self-congratulatory buzzwords with factual, observable accomplishments.");
  }
  if (signals.longSentenceCount >= 3) {
    gramScore -= 1;
    gramMissing.push(`Detected ${signals.longSentenceCount} overly long sentences (>32 words) that slow skimming.`);
    gramRecs.push("Break dense sentences into concise 1–2 line bullets.");
  }
  if (signals.repeatedOpenings.length > 0) {
    gramScore -= 0.5;
    gramMissing.push(`Repeated bullet openings: ${signals.repeatedOpenings.slice(0, 3).map((r) => `"${r.word}" (${r.count}x)`).join(", ")}.`);
    gramRecs.push("Vary leading action verbs to improve reading rhythm and clarity.");
  }
  if (gramMissing.length === 0) {
    gramEvidence.push(`Clean executive readability: ~${signals.avgBulletWords || 16} words/bullet average, minimal filler or repetition detected.`);
  } else {
    gramEvidence.push(`Analyzed ${signals.cleanedBullets.length || signals.lineCount} lines across ${signals.wordCount} words.`);
  }
  gramScore = clamp(gramScore, 1, 5);

  // Total 100-pt ATS Compatibility Score
  const categories = [
    {
      key: "keywords",
      label: "Keyword Optimization",
      score: kwScore,
      maxScore: 20,
      evidence: kwEvidence,
      missing: kwMissing,
      recruiterAssessment:
        kwScore >= 16
          ? "Strong alignment between resume vocabulary and standard role/ATS search terms."
          : kwScore >= 11
            ? "Moderate keyword presence; tightening alignment with verified role terminology would improve automated ranking."
            : "Weak keyword indexing — risk of being filtered out before human review unless relevant terms are accurately surfaced.",
      recommendations: kwRecs,
    },
    {
      key: "skills",
      label: "Skills & Competency Relevance",
      score: skillsScore,
      maxScore: 20,
      evidence: skEvidence,
      missing: skMissing,
      recruiterAssessment:
        skillsScore >= 16
          ? "Core competencies are both clearly catalogued and substantiated in project/work bullets."
          : skillsScore >= 11
            ? "Competencies appear relevant, but too many skills are asserted without demonstrating practical usage."
            : "Competency evidence is thin or largely disconnected from real work/project deliverables.",
      recommendations: skRecs,
    },
    {
      key: "experience",
      label: "Work Experience Relevance",
      score: expScore,
      maxScore: 20,
      evidence: expEvidence,
      missing: expMissing,
      recruiterAssessment:
        expScore >= 16
          ? "Clear employment trajectory with structured dates, ownership verbs, and strong role relevance."
          : expScore >= 11
            ? "Experience is readable, though passive phrasing, missing dates, or limited depth dampen director-level impact."
            : "Work history lacks sufficient clarity, dates, or role-specific ownership to pass a competitive shortlist.",
      recommendations: expRecs,
    },
    {
      key: "achievements",
      label: "Professional Achievements",
      score: achScore,
      maxScore: 15,
      evidence: achEvidence,
      missing: achMissing,
      recruiterAssessment:
        achScore >= 11
          ? "Demonstrates measurable business or technical impact — stands out strongly against duty-only resumes."
          : achScore >= 7
            ? "Shows partial impact evidence; adding verified scope/metrics to more bullets would strengthen credibility."
            : "Predominantly responsibility-focused with little measurable outcome evidence. Recruiters struggle to rank seniority or impact.",
      recommendations: achRecs,
    },
    {
      key: "structure",
      label: "Resume Structure & Formatting",
      score: fmtScore,
      maxScore: 10,
      evidence: fmtEvidence,
      missing: fmtMissing,
      recruiterAssessment:
        fmtScore >= 8
          ? "Clean, ATS-parseable hierarchy with standard headings and reliable contact metadata."
          : fmtScore >= 6
            ? "Generally readable, with minor structural or contact gaps that can affect parsing accuracy."
            : "Structural deficiencies threaten both ATS extraction accuracy and rapid human scanning.",
      recommendations: fmtRecs,
    },
    {
      key: "education",
      label: "Education & Certifications",
      score: eduScore,
      maxScore: 10,
      evidence: eduEvidence,
      missing: eduMissing,
      recruiterAssessment:
        eduScore >= 8
          ? "Educational credentials and continuous professional development are clearly documented."
          : eduScore >= 5
            ? "Baseline educational credentials are present; verified role-relevant certifications could add differentiation."
            : "Academic or credential documentation is sparse or missing; ensure completed qualifications are listed clearly.",
      recommendations: eduRecs,
    },
    {
      key: "readability",
      label: "Grammar & Readability",
      score: gramScore,
      maxScore: 5,
      evidence: gramEvidence,
      missing: gramMissing,
      recruiterAssessment:
        gramScore >= 4
          ? "Professional, concise register suitable for multinational executive and hiring-manager review."
          : "Noticeable stylistic noise (filler buzzwords, first-person phrasing, or overly long lines) reduces polish.",
      recommendations: gramRecs,
    },
  ];

  const overallScore = categories.reduce((sum, c) => sum + c.score, 0);

  // Separate Presentation & Candidate Evidence Quality score (strictly distinct from ATS keyword score!)
  const presentationScore = clamp(
    (achScore / 15) * 30 +
      (expScore / 20) * 25 +
      (fmtScore / 10) * 20 +
      (gramScore / 5) * 15 +
      (signals.summaryText.length >= 100 && signals.summaryText.length <= 550 ? 10 : signals.summaryText.length > 0 ? 5 : 1),
    15,
    95
  );

  // -----------------------------------------------------------------------
  // Senior Recruiter's Critical Review (A–E)
  // -----------------------------------------------------------------------
  const firstImpression =
    overallScore >= 78
      ? `During a 6-second initial screen, this resume presents a well-structured, credible profile (${signals.wordCount} words across ~${signals.pageCount} page(s)) with ${signals.detectedSkills.length} recognized competencies and ${signals.quantifiedBullets.length} quantified outcome line(s). A hiring director can immediately assess scope and trajectory.`
      : overallScore >= 58
        ? `At first glance, the profile reads as a workable draft (${signals.wordCount} words, ~${signals.pageCount} page(s)), but key differentiators do not jump off the page immediately. With ${signals.quantifiedBullets.length} quantified outcome(s) and ${signals.weakPhraseHits.length} passive phrasing flag(s), it risks blending into a crowded applicant pool.`
        : `In an initial 6-second director-level screen, this submission feels under-developed (${signals.wordCount} words) and difficult to benchmark competitively. Missing sections, limited measurable impact, or unclear structure force a recruiter to hunt for basic qualification evidence.`;

  const strengths = [];
  if (signals.quantifiedBullets.length >= 2) {
    strengths.push(`Evidence of measurable impact: ${signals.quantifiedBullets.length} bullet(s) cite concrete metrics or operational scale (e.g., "${signals.quantifiedBullets[0].slice(0, 100)}").`);
  }
  if (signals.skillsWithContext.length >= 4) {
    strengths.push(`Grounded competencies: ${signals.skillsWithContext.length} core skills are demonstrated inside work/project narratives rather than listed only in isolation.`);
  }
  if (signals.strongVerbHits.length >= 4) {
    strengths.push(`Direct execution vocabulary: strong action verbs (${signals.strongVerbHits.slice(0, 6).join(", ")}) reinforce accountability.`);
  }
  if (signals.leadershipCount >= 2) {
    strengths.push(`Leadership & collaboration cues detected (${signals.leadershipCount} mentions of leading, mentoring, architecture, or cross-functional scope).`);
  }
  if (signals.uniqueCerts.length > 0) {
    strengths.push(`Verified continuous learning: ${signals.uniqueCerts.slice(0, 3).join(", ")}.`);
  }
  if (coreSectionsPresent.length === 4 && signals.contacts.email && signals.contacts.phone) {
    strengths.push("Standard ATS-friendly section taxonomy and complete core contact header support clean automated parsing.");
  }
  if (strengths.length === 0) {
    strengths.push("Submitted document contains extractable, selectable text — a baseline prerequisite for ATS indexing.");
  }

  const weaknesses = [];
  if (signals.quantifiedBullets.length < 2) {
    weaknesses.push("Limited quantified evidence: without verified numbers/scope, recruiters cannot easily gauge the business magnitude of your work.");
  }
  if (signals.weakPhraseHits.length > 0) {
    weaknesses.push(`Passive duty phrasing found in ${signals.weakPhraseHits.length} line(s) (e.g., "${signals.weakPhraseHits[0].phrase}"), weakening perceived ownership.`);
  }
  if (signals.skillsWithoutContext.length >= 4) {
    weaknesses.push(`${signals.skillsWithoutContext.length} listed skills lack contextual evidence in experience/projects — directors typically treat unsubstantiated keywords skeptically.`);
  }
  if (!signals.summaryText) {
    weaknesses.push("Missing Professional Summary: recruiters lose a rapid 2–3 line framing of seniority, domain focus, and key value proposition.");
  }
  if (signals.buzzwordHits.length > 0) {
    weaknesses.push(`Generic self-descriptions detected (${signals.buzzwordHits.slice(0, 4).join(", ")}), which add noise without verifiable substance.`);
  }
  if (jdAnalysis && jdAnalysis.missingKeywords.length >= 4) {
    weaknesses.push(`Role-specific keyword gap: ${jdAnalysis.missingKeywords.slice(0, 6).join(", ")} from the target job description are absent from the resume.`);
  }
  if (weaknesses.length === 0) {
    weaknesses.push("No severe structural deficits detected; focus refinements on tailoring phrasing tightly to the specific hiring team's priorities.");
  }

  // Red Flags & Verification Points — strictly NEUTRAL verification framing!
  const verificationPoints = [];
  signals.dateIssues.forEach((di) => {
    verificationPoints.push({ type: "Date Consistency", detail: di, severity: "High" });
  });
  signals.timelineGaps.forEach((g) => {
    verificationPoints.push({
      type: "Contextual Timeline Note",
      detail: g.note,
      severity: "Info",
    });
  });
  if (signals.quantifiedBullets.length > 0) {
    const bigClaims = signals.quantifiedBullets.filter((b) => /\b([7-9]\d|100)\s*%|\b[5-9]\d*x\b|\$\s*\d{2,}[mMbB]/.test(b));
    bigClaims.slice(0, 2).forEach((claim) => {
      verificationPoints.push({
        type: "Impact Claim Verification",
        detail: `High-magnitude metric should be ready for baseline/attribution verification during interviews: "${claim.slice(0, 120)}"`,
        severity: "Medium",
      });
    });
  }
  if (signals.skillsWithoutContext.length >= 5) {
    verificationPoints.push({
      type: "Unsubstantiated Skill Claims",
      detail: `Skills listed without accompanying role/project context (${signals.skillsWithoutContext.slice(0, 6).join(", ")}) may prompt technical verification probing.`,
      severity: "Medium",
    });
  }
  if (signals.buzzwordHits.length >= 3) {
    verificationPoints.push({
      type: "Generic Statement Repetition",
      detail: `Multiple generic self-assessments (${signals.buzzwordHits.slice(0, 4).join(", ")}) appear without supporting examples.`,
      severity: "Low",
    });
  }
  if (!signals.contacts.email || !signals.contacts.phone) {
    verificationPoints.push({
      type: "Missing Contact Detail",
      detail: "Primary contact details (email and/or phone) could not be extracted cleanly — confirm they are not embedded inside an image/graphic.",
      severity: "High",
    });
  }
  if (verificationPoints.length === 0) {
    verificationPoints.push({
      type: "Consistency Check",
      detail: "No glaring date inversions, missing contact fields, or uncontextualized spikes detected in the extracted text.",
      severity: "Info",
    });
  }

  // Shortlisting Assessment (E)
  const effectiveBenchmark = jdAnalysis ? Math.round(overallScore * 0.45 + jdAnalysis.matchScore * 0.55) : overallScore;
  let shortlistStatus;
  let shortlistRationale;
  if (effectiveBenchmark >= 78) {
    shortlistStatus = "Strongly competitive";
    shortlistRationale = jdAnalysis
      ? `Both ATS structure (${overallScore}/100) and job-specific evidence alignment (${jdAnalysis.matchScore}/100) indicate strong shortlist competitiveness based on verifiable submitted evidence.`
      : `Demonstrates strong structural clarity (${overallScore}/100), substantiated competencies, and measurable impact. Add a target JD to validate role-specific cutoffs.`;
  } else if (effectiveBenchmark >= 62) {
    shortlistStatus = "Potentially suitable";
    shortlistRationale = `Core foundation is viable (${overallScore}/100${jdAnalysis ? `; JD match ${jdAnalysis.matchScore}/100` : ""}), though targeted refinement of measurable outcomes and role-aligned phrasing is recommended before competing against top-tier applicants.`;
  } else if (effectiveBenchmark >= 45) {
    shortlistStatus = "Requires improvement";
    shortlistRationale = `Recruiters are likely to hesitate based on current presentation (${overallScore}/100${jdAnalysis ? `; JD match ${jdAnalysis.matchScore}/100` : ""}). Prioritize strengthening concrete impact evidence, fixing passive phrasing, and resolving structural gaps.`;
  } else {
    shortlistStatus = "Not sufficiently demonstrated for the target role";
    shortlistRationale = `Submitted text does not yet present adequate verifiable evidence of required competencies, achievements, or structure (${overallScore}/100${jdAnalysis ? `; JD match ${jdAnalysis.matchScore}/100` : ""}). Address the High-priority strategy items before applying.`;
  }

  // -----------------------------------------------------------------------
  // Prioritized Resume Improvement Strategy (fact-preserving rewrites!)
  // -----------------------------------------------------------------------
  const improvementStrategy = [];

  if (signals.weakPhraseHits.length > 0) {
    signals.weakPhraseHits.slice(0, 3).forEach((wp) => {
      const rw = buildFactPreservingRewrite(wp.excerpt);
      improvementStrategy.push({
        priority: "High",
        area: "Impact & Ownership Phrasing",
        issue: `Passive phrase "${wp.phrase}" found in bullet: "${wp.excerpt.slice(0, 120)}"`,
        whyProblematic: "Experienced recruiters read 'responsible for' or 'worked on' as job-description copy-paste rather than proven execution or ownership.",
        whatToImprove: `Lead directly with a precise action verb (${wp.replacement}) and state what actually changed because of your work.`,
        suggestedRewrite: rw.rewritten,
        expectedImpact: "Improves 6-second director scannability and perceived seniority without altering facts.",
      });
    });
  }

  if (signals.unquantifiedBullets.length > 0 && signals.quantifiedBullets.length < 3) {
    const sample = signals.unquantifiedBullets[0];
    const rw = buildFactPreservingRewrite(sample);
    improvementStrategy.push({
      priority: "High",
      area: "Quantifiable Business Impact",
      issue: `Outcome/scale missing on key bullet: "${sample.slice(0, 120)}"`,
      whyProblematic: "Without verifiable scale (users, volume, turnaround time, cost, accuracy), hiring panels cannot distinguish senior delivery from routine maintenance.",
      whatToImprove: "Append real, verifiable scope or before/after delta if available — leave metrics blank rather than estimating unverified numbers.",
      suggestedRewrite: rw.rewritten,
      expectedImpact: "Directly strengthens the Professional Achievements dimension (15% ATS weight) and interview differentiation.",
    });
  }

  if (jdAnalysis && jdAnalysis.missingKeywords.length > 0) {
    improvementStrategy.push({
      priority: "High",
      area: "Job-Specific Competency Alignment",
      issue: `Missing JD terms: ${jdAnalysis.missingKeywords.slice(0, 7).join(", ")}`,
      whyProblematic: "Both ATS keyword queries and fast human recruiters scan first for explicit matches against mandatory posting criteria.",
      whatToImprove: "If you genuinely hold hands-on experience with any of these competencies, name them accurately in both your Skills section and the relevant experience bullet. Omit skills you do not possess.",
      suggestedRewrite: `Skills (tailored): [Keep verified existing skills] + [Add ONLY genuinely held skills from: ${jdAnalysis.missingKeywords.slice(0, 5).join(", ")}]`,
      expectedImpact: "Substantially reduces false-negative ATS screening while preserving 100% factual integrity.",
    });
  }

  if (!signals.summaryText) {
    improvementStrategy.push({
      priority: "Medium",
      area: "Executive Summary Framing",
      issue: "No Professional Summary section detected.",
      whyProblematic: "Senior HR directors expect a concise 2–3 line anchor clarifying your target discipline, real scope, and core verified strengths before scanning roles.",
      whatToImprove: "Add a crisp 30–55 word summary strictly grounded in your actual tenure, domain, and competencies.",
      suggestedRewrite: `${effectiveRole || "[Your Verified Role/Title]"} with ${signals.totalExperienceYears ? `${signals.totalExperienceYears}+ years` : "[verified tenure]"} of experience focused on ${signals.skillsWithContext.slice(0, 3).join(", ") || "[core verified competencies]"}. Track record grounded in [add 1 verified key achievement/domain outcome].`,
      expectedImpact: "Improves immediate positioning clarity in the first 6 seconds of recruiter screening.",
    });
  }

  if (signals.skillsWithoutContext.length >= 3) {
    improvementStrategy.push({
      priority: "Medium",
      area: "Evidence-Backed Skills",
      issue: `${signals.skillsWithoutContext.length} skills listed without body context (${signals.skillsWithoutContext.slice(0, 6).join(", ")}).`,
      whyProblematic: "Skill walls unbacked by experience or projects are routinely discounted by technical interviewers and hiring managers.",
      whatToImprove: "Move secondary buzzwords out and weave core verified tools directly into the bullets describing how you actually used them.",
      suggestedRewrite: `Example framing: "Applied [${signals.skillsWithoutContext[0]}] to [actual deliverable/project from your history], enabling [verified outcome]."`,
      expectedImpact: "Raises credibility across both Skills Relevance (20%) and technical interview readiness.",
    });
  }

  if (signals.buzzwordHits.length > 0 || signals.firstPersonCount >= 3 || signals.longSentenceCount >= 2) {
    improvementStrategy.push({
      priority: "Low",
      area: "Executive Polish & Readability",
      issue: [
        signals.buzzwordHits.length ? `Generic terms (${signals.buzzwordHits.slice(0, 3).join(", ")})` : null,
        signals.firstPersonCount >= 3 ? `First-person pronouns (${signals.firstPersonCount}x)` : null,
        signals.longSentenceCount >= 2 ? `${signals.longSentenceCount} dense sentences (>32 words)` : null,
      ].filter(Boolean).join(" · "),
      whyProblematic: "Stylistic clutter lowers executive polish and slows rapid multi-resume comparisons.",
      whatToImprove: "Trim filler adverbs, drop 'I/my/me', and tighten each bullet to 1–2 crisp lines (12–24 words).",
      suggestedRewrite: "Keep every bullet strictly factual: [Strong Verb] + [Specific Deliverable/Scope] + [Verified Outcome].",
      expectedImpact: "Boosts readability, executive tone, and presentation quality score.",
    });
  }

  // Final Verdict
  const finalVerdict = {
    overallScore,
    presentationScore,
    technicalCompetencySummary:
      signals.detectedSkills.length >= 10 && signals.skillsWithContext.length >= 5
        ? `Solid demonstrable breadth (${signals.detectedSkills.length} recognized competencies; ${signals.skillsWithContext.length} evidenced in context).`
        : signals.detectedSkills.length >= 5
          ? `Moderate competency footprint (${signals.detectedSkills.length} recognized; ${signals.skillsWithoutContext.length} still need contextual backing).`
          : `Limited detectable domain competencies (${signals.detectedSkills.length}). Ensure core tools, methodologies, and frameworks are named clearly.`,
    experienceRelevanceSummary:
      hasExpSection
        ? `~${signals.totalExperienceYears} yrs dated experience across ${signals.experienceCount} role(s). ${signals.dateIssues.length ? "Date inconsistencies need verification." : "Timeline format parses cleanly."}`
        : isEntry
          ? `Entry-level / graduate context: ${signals.projectCount} project(s) evaluated as primary applied evidence.`
          : "Formal work experience section not recognized — add dated employment history if applicable.",
    achievementQualitySummary:
      signals.quantifiedBullets.length >= 3
        ? `Strong measurable-impact signal (${signals.quantifiedBullets.length} quantified statements).`
        : signals.quantifiedBullets.length >= 1
          ? `Emerging impact evidence (${signals.quantifiedBullets.length} quantified statement(s)); expand carefully using real outcomes.`
          : "Duty-oriented phrasing dominates; measurable achievements are currently absent.",
    jobSuitabilitySummary: jdAnalysis
      ? `${jdAnalysis.matchScore}/100 JD Match — ${jdAnalysis.suitabilityAssessment}`
      : "No Job Description supplied — paste a target JD for requirement-by-requirement suitability scoring.",
    competitiveAdvantages: strengths.slice(0, 3),
    criticalImprovementAreas: weaknesses.slice(0, 3),
    recommendation:
      shortlistStatus === "Strongly competitive"
        ? "Ready for targeted submission after a final factual proofread and tailoring 1–2 headline phrases to the specific employer."
        : shortlistStatus === "Potentially suitable"
          ? "Invest 30–60 minutes addressing the High-priority rewrites and adding verified outcome metrics before submitting."
          : "Hold submission briefly: restructure missing core sections, substantiate key skills inside bullets, and tighten passive phrasing before applying.",
    disclaimer:
      "Evidence-based evaluation generated by Chozhix-Craft's deterministic recruitment assessment engine (no external API keys exposed). Scores are strictly diagnostic — they never guarantee ATS selection or interview calls, never evaluate protected attributes, and never fabricate qualifications or metrics.",
  };

  return {
    id: uuidv4(),
    evaluatedAt: new Date().toISOString(),
    mode: "local-expert",
    resumeTitle: signals.fileName,
    candidateName: signals.candidateName,
    sourceType: signals.fileType,
    targetRole: effectiveRole,
    experienceLevel: experienceLevel || "Not specified",
    hasJobDescription: Boolean(jdAnalysis),
    wordCount: signals.wordCount,
    pageCount: signals.pageCount,
    overallScore,
    presentationScore,
    jobMatchScore: jdAnalysis ? jdAnalysis.matchScore : null,
    shortlistStatus,
    categories,
    recruiterReview: {
      firstImpression,
      strengths,
      weaknesses,
      verificationPoints,
      shortlistStatus,
      shortlistRationale,
    },
    jobAnalysis: jdAnalysis,
    improvementStrategy,
    finalVerdict,
    extractedSignals: {
      emailFound: Boolean(signals.contacts.email),
      phoneFound: Boolean(signals.contacts.phone),
      hasLinkedIn: signals.contacts.hasLinkedIn,
      hasGitHub: signals.contacts.hasGitHub,
      sectionsRecognized: signals.sectionOrder.map((s) => s.label),
      totalExperienceYears: signals.totalExperienceYears,
      detectedSkillCount: signals.detectedSkills.length,
      quantifiedBulletCount: signals.quantifiedBullets.length,
      weakPhraseCount: signals.weakPhraseHits.length,
      timelineGapCount: signals.timelineGaps.length,
    },
  };
}

export const atsEvaluatorService = {
  async evaluateResume({
    rawText,
    structuredResume = null,
    meta = {},
    targetRole = "",
    experienceLevel = "",
    jobDescription = "",
    endpoint = "",
  }) {
    const cleanText = (rawText || "").trim();
    if (cleanText.length < 30) {
      throw new Error("Resume text is too short to evaluate meaningfully (minimum 30 characters).");
    }

    const signals = parseResumeSignals(cleanText, structuredResume, meta);

    // Build deterministic evidence-based report first (always grounded in real verbatim text)
    const localReport = runLocalExpertEvaluation({
      signals,
      targetRole,
      experienceLevel,
      jobDescription,
    });

    // If a secure backend AI proxy is configured, enrich the report via backend without exposing keys
    if (isBackendConfigured()) {
      const targetEndpoint = (endpoint || import.meta.env.VITE_ATS_API_ENDPOINT || "/ai/ats-evaluate").trim();
      try {
        const { data } = await axiosInstance.post(targetEndpoint, {
          systemRubric: RECRUITER_SYSTEM_RUBRIC,
          resumeText: cleanText.slice(0, 24000),
          targetRole,
          experienceLevel,
          jobDescription: jobDescription.slice(0, 12000),
          baselineEvidence: localReport.extractedSignals,
          constraints: {
            preserveFacts: true,
            noInflatedScores: true,
            noFabrication: true,
            neutralGapEvaluation: true,
            noProtectedAttributes: true,
          },
        });
        if (data && typeof data === "object" && Array.isArray(data.categories)) {
          return {
            ...localReport,
            ...data,
            id: localReport.id,
            evaluatedAt: localReport.evaluatedAt,
            mode: "ai-backend",
          };
        }
      } catch {
        // Gracefully fall back to local evidence-based expert evaluation
        return {
          ...localReport,
          backendFallbackNote:
            "Configured backend AI endpoint could not be reached — displaying Chozhix-Craft's deterministic evidence-based evaluation instead.",
        };
      }
    }

    await new Promise((resolve) => setTimeout(resolve, 450));
    return localReport;
  },
};
