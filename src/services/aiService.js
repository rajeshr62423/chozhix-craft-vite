import axiosInstance, { isBackendConfigured } from "./axiosInstance";

const WEAK_OPENERS = [
  { pattern: /\bresponsible for\b/gi, replacement: "Managed", label: "Replace passive 'responsible for' with a direct action verb" },
  { pattern: /\bhelped to\b/gi, replacement: "Contributed to", label: "Tighten 'helped to' into stronger phrasing" },
  { pattern: /\bworked on\b/gi, replacement: "Developed", label: "Replace vague 'worked on' with a concrete verb" },
  { pattern: /\btasked with\b/gi, replacement: "Executed", label: "Replace 'tasked with' with an ownership verb" },
  { pattern: /\bduties included\b/gi, replacement: "Delivered", label: "Replace 'duties included' with active delivery language" },
  { pattern: /\bin charge of\b/gi, replacement: "Led", label: "Replace 'in charge of' with 'Led'" },
  { pattern: /\bassisted in\b/gi, replacement: "Supported", label: "Tighten 'assisted in' to 'Supported'" },
  { pattern: /\bvery\s+/gi, replacement: "", label: "Remove filler adverb 'very' for tighter prose" },
  { pattern: /\breally\s+/gi, replacement: "", label: "Remove filler adverb 'really'" },
  { pattern: /\bbasically\s+/gi, replacement: "", label: "Remove filler word 'basically'" },
  { pattern: /\bactually\s+/gi, replacement: "", label: "Remove filler word 'actually'" },
  { pattern: /\bi am\b/gi, replacement: "", label: "Avoid first-person 'I am' in resume prose" },
  { pattern: /\bi have\b/gi, replacement: "", label: "Avoid first-person 'I have' in resume prose" },
];

const ACTION_VERBS = {
  engineering: ["Architected", "Engineered", "Optimized", "Automated", "Deployed", "Refactored", "Scaled", "Diagnosed", "Streamlined", "Standardized"],
  leadership: ["Led", "Directed", "Mentored", "Aligned", "Coordinated", "Championed", "Facilitated", "Prioritized", "Established", "Guided"],
  product: ["Launched", "Defined", "Validated", "Designed", "Delivered", "Iterated", "Mapped", "Measured", "Simplified", "Shipped"],
  general: ["Delivered", "Executed", "Improved", "Resolved", "Implemented", "Maintained", "Built", "Collaborated", "Analyzed", "Documented"],
};

const SKILL_SUGGESTIONS_BY_KEYWORD = [
  { trigger: /react|frontend|ui|css/i, suggestions: ["Accessibility (WCAG)", "State Management", "Performance Profiling", "Responsive Design", "Component Testing"] },
  { trigger: /node|backend|api|express/i, suggestions: ["API Security", "Caching Strategies", "Error Monitoring", "Database Indexing", "Queue Processing"] },
  { trigger: /sql|postgres|mysql|data/i, suggestions: ["Query Optimization", "Schema Design", "Data Modeling", "ETL Workflows", "Backup & Recovery"] },
  { trigger: /cloud|aws|docker|ci/i, suggestions: ["Infrastructure as Code", "Observability", "CI/CD Pipelines", "Container Security", "Incident Response"] },
  { trigger: /lead|manage|mentor|team/i, suggestions: ["Technical Mentoring", "Cross-Functional Planning", "Code Review Standards", "Stakeholder Communication"] },
];

function analyzeAndRefineLocally({ task, content, targetRole, tone }) {
  const original = (content || "").trim();
  let refined = original;
  const notes = [];

  // Normalize extra whitespace and punctuation
  refined = refined.replace(/[ \t]{2,}/g, " ");
  refined = refined.replace(/\s+([,.;:])/g, "$1");

  if (task === "improve-summary" || task === "professional-tone" || task === "grammar") {
    WEAK_OPENERS.forEach(({ pattern, replacement, label }) => {
      if (pattern.test(refined)) {
        refined = refined.replace(pattern, replacement);
        notes.push(label);
      }
    });
    // Clean up leading punctuation/spaces per line
    refined = refined
      .split(/\r?\n/)
      .map((line) => {
        let l = line.trim().replace(/^\s+/, "");
        if (l.length > 0 && !/^[A-Z]/.test(l) && /^[a-z]/.test(l)) {
          l = l.charAt(0).toUpperCase() + l.slice(1);
        }
        if (l.length > 12 && !/[.!?]$/.test(l)) {
          l = `${l}.`;
        }
        return l;
      })
      .join("\n");
  } else if (task === "rewrite-experience" || task === "improve-project") {
    const lines = original
      .split(/\r?\n/)
      .map((l) => l.replace(/^[-•*]\s*/, "").trim())
      .filter(Boolean);

    refined = lines
      .map((line) => {
        let updated = line;
        WEAK_OPENERS.forEach(({ pattern, replacement, label }) => {
          if (pattern.test(updated)) {
            updated = updated.replace(pattern, replacement);
            if (!notes.includes(label)) notes.push(label);
          }
        });
        updated = updated.replace(/\s{2,}/g, " ").trim();
        if (updated.length > 0) {
          updated = updated.charAt(0).toUpperCase() + updated.slice(1);
        }
        if (updated.length > 10 && !/[.!?]$/.test(updated)) {
          updated = `${updated}.`;
        }
        return updated;
      })
      .join("\n");

    if (lines.length === 1 && original.length > 150) {
      notes.push("Consider splitting this long paragraph into 2–3 concise bullet lines for faster scanning.");
    }
  } else if (task === "action-verbs") {
    WEAK_OPENERS.forEach(({ pattern, replacement, label }) => {
      if (pattern.test(refined)) {
        refined = refined.replace(pattern, replacement);
        notes.push(label);
      }
    });
  } else if (task === "readability") {
    refined = refined
      .split(/\r?\n/)
      .map((l) => l.trim().replace(/\s{2,}/g, " "))
      .filter(Boolean)
      .join("\n");
    const sentences = original.split(/[.!?]+/).filter((s) => s.trim().length > 0);
    const longSentences = sentences.filter((s) => s.trim().split(/\s+/).length > 28);
    if (longSentences.length > 0) {
      notes.push(`Found ${longSentences.length} sentence(s) over 28 words. Breaking them up improves recruiter scannability.`);
    }
    const wordCount = original.split(/\s+/).filter(Boolean).length;
    notes.push(`Word count: ${wordCount} words.`);
  }

  // Pick role-relevant action verbs
  const combinedContext = `${targetRole || ""} ${original}`.toLowerCase();
  const verbGroup = /engineer|develop|software|code|api|cloud|data/.test(combinedContext)
    ? ACTION_VERBS.engineering
    : /manager|director|lead|head|vp/.test(combinedContext)
      ? ACTION_VERBS.leadership
      : /product|design|ux/.test(combinedContext)
        ? ACTION_VERBS.product
        : ACTION_VERBS.general;

  // Suggest reviewable competency areas ONLY as prompts (never auto-inserted into user resume)
  const skillHints = [];
  if (task === "suggest-skills") {
    SKILL_SUGGESTIONS_BY_KEYWORD.forEach(({ trigger, suggestions }) => {
      if (trigger.test(combinedContext)) {
        suggestions.forEach((s) => {
          if (!original.toLowerCase().includes(s.toLowerCase()) && !skillHints.includes(s)) {
            skillHints.push(s);
          }
        });
      }
    });
    if (skillHints.length === 0) {
      skillHints.push("Stakeholder Communication", "Documentation", "Process Improvement", "Quality Assurance");
    }
    notes.push("Review these optional competency keywords and add only those you genuinely possess.");
  }

  if (notes.length === 0) {
    notes.push("Your phrasing is already direct and active. No passive openers or filler words were detected.");
  }

  if (tone === "concise") {
    notes.push("Tone check: Keep each bullet to 1–2 lines and lead with the concrete outcome you already wrote.");
  } else if (tone === "executive") {
    notes.push("Tone check: Group tactical tasks under strategic scope (teams, systems, or business outcomes you verified).");
  }

  const wordCount = original.split(/\s+/).filter(Boolean).length;
  const refinedWordCount = refined.split(/\s+/).filter(Boolean).length;

  return {
    source: "local",
    originalText: original,
    suggestedText: refined.trim(),
    actionVerbs: verbGroup,
    skillSuggestions: skillHints,
    notes,
    metrics: {
      originalWords: wordCount,
      suggestedWords: refinedWordCount,
      changesMade: original !== refined.trim(),
    },
    disclaimer:
      "Generated using built-in local writing rules (no backend AI endpoint configured). Original facts, dates, metrics, and skills are strictly preserved without inventing new claims.",
  };
}

export const aiService = {
  async generateSuggestion({ task, content, targetRole, tone, endpoint }) {
    const aiEndpoint = (endpoint || import.meta.env.VITE_AI_API_ENDPOINT || "/ai/assist").trim();

    if (isBackendConfigured()) {
      const { data } = await axiosInstance.post(aiEndpoint, {
        task,
        content,
        targetRole,
        tone,
        constraints: {
          preserveFacts: true,
          doNotInventExperience: true,
        },
      });
      return {
        source: "api",
        originalText: content,
        suggestedText: data.suggestedText || data.result || content,
        actionVerbs: data.actionVerbs || [],
        skillSuggestions: data.skillSuggestions || [],
        notes: data.notes || [],
        metrics: {
          originalWords: content.split(/\s+/).filter(Boolean).length,
          suggestedWords: (data.suggestedText || content).split(/\s+/).filter(Boolean).length,
          changesMade: content.trim() !== (data.suggestedText || content).trim(),
        },
        disclaimer: "Generated by your configured backend AI service. Always review before applying.",
      };
    }

    // Small realistic delay so loading feedback works cleanly
    await new Promise((resolve) => setTimeout(resolve, 420));
    return analyzeAndRefineLocally({ task, content, targetRole, tone });
  },
};
