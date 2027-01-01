/**
 * Genuine client-side resume extraction & factual signal parsing engine.
 * Supports: Saved Chozhix-Craft resumes, PDF (via lazy-loaded pdfjs-dist),
 * DOCX (pure browser ZIP/XML reader), TXT/MD, JSON, and raw pasted text.
 *
 * Security: caps file size at 10 MB, strips control chars, never executes HTML/JS.
 */

export const MAX_RESUME_FILE_BYTES = 10 * 1024 * 1024;

export const COMPETENCY_TAXONOMY = [
  // Frontend & Web
  "JavaScript", "TypeScript", "React", "Next.js", "Vue", "Angular", "Redux", "Redux Toolkit",
  "HTML", "HTML5", "CSS", "CSS3", "Tailwind CSS", "Sass", "Webpack", "Vite", "GraphQL",
  "REST API", "WebSockets", "Accessibility", "WCAG", "Responsive Design", "SSR", "SEO",
  "Web Performance", "Testing Library", "Jest", "Cypress", "Playwright", "Storybook",
  // Backend & Systems
  "Node.js", "Express", "Python", "Django", "Flask", "FastAPI", "Java", "Spring Boot",
  "Go", "Golang", "Rust", "C++", "C#", ".NET", "PHP", "Laravel", "Ruby on Rails", "Kotlin",
  "Swift", "Microservices", "Distributed Systems", "Message Queues", "Kafka", "RabbitMQ",
  "gRPC", "API Security", "OAuth", "JWT", "Authentication", "RBAC", "Rate Limiting", "Caching",
  "Redis", "Nginx", "Linux",
  // Data & AI
  "SQL", "PostgreSQL", "MySQL", "MongoDB", "Firestore", "DynamoDB", "Snowflake", "BigQuery",
  "Data Modeling", "Database Indexing", "ETL", "ELT", "Apache Spark", "Airflow", "dbt",
  "Power BI", "Tableau", "Excel", "Pandas", "NumPy", "Scikit-learn", "TensorFlow", "PyTorch",
  "Machine Learning", "Deep Learning", "NLP", "LLM", "RAG", "Generative AI", "Statistics",
  "A/B Testing", "Data Visualization", "Prompt Engineering",
  // Cloud & DevOps
  "AWS", "Azure", "GCP", "Google Cloud", "Firebase", "Docker", "Kubernetes", "Terraform",
  "Infrastructure as Code", "CI/CD", "GitHub Actions", "Jenkins", "GitLab CI", "Ansible",
  "Prometheus", "Grafana", "Datadog", "OpenTelemetry", "Observability", "SRE",
  "Incident Response", "Serverless", "Lambda", "CloudFormation", "Helm", "Git",
  // Security
  "Cybersecurity", "SIEM", "SOC", "OWASP", "Penetration Testing", "IAM", "Zero Trust",
  "Encryption", "Vulnerability Management", "ISO 27001", "SOC 2", "GDPR", "HIPAA", "PCI-DSS",
  // Product, Design & Management
  "Product Management", "Product Strategy", "Roadmapping", "User Research", "Wireframing",
  "Prototyping", "Figma", "Sketch", "Adobe XD", "UI/UX", "Design Systems", "Usability Testing",
  "Jira", "Confluence", "Linear", "Agile", "Scrum", "Kanban", "OKRs", "KPIs",
  "Stakeholder Management", "Cross-Functional Leadership", "Program Management",
  "Project Management", "Risk Management", "Budgeting", "Forecasting", "Vendor Management",
  "Change Management", "Business Analysis", "Requirements Gathering", "Process Improvement",
  "Six Sigma", "Lean", "SLA", "Capacity Planning", "Team Leadership", "Mentoring",
  "Code Review", "Technical Architecture", "System Design", "Documentation",
  // Business, Finance, HR, Marketing, Sales & Operations
  "Financial Modeling", "FP&A", "Accounting", "GAAP", "IFRS", "Audit", "Reconciliation",
  "Taxation", "Compliance", "Corporate Finance", "Valuations", "Excel Modeling",
  "Talent Acquisition", "Recruiting", "Employer Branding", "HRIS", "Onboarding",
  "Performance Management", "Compensation & Benefits", "Employee Relations", "L&D",
  "Digital Marketing", "Content Marketing", "Performance Marketing", "Google Analytics",
  "HubSpot", "Salesforce", "CRM", "B2B Sales", "Enterprise Sales", "SaaS",
  "Account Management", "Customer Success", "Lead Generation", "Pipeline Management",
  "Negotiation", "Copywriting", "Social Media", "Email Marketing", "Paid Search",
  "Supply Chain", "Procurement", "Logistics", "Inventory Management", "Operations",
  "ERP", "SAP", "Oracle", "Quality Assurance", "QA", "Clinical Research", "Patient Care",
  "Healthcare Operations", "Regulatory Affairs", "Technical Writing", "Public Speaking",
  "Executive Communication", "Strategic Planning", "P&L", "Unit Economics", "Retention",
  "Churn Reduction", "Revenue Growth", "Client Relations", "Conflict Resolution",
  // Soft / Cross-role operational skills
  "Problem Solving", "Analytical Thinking", "Data Analysis", "Collaboration",
  "Communication", "Time Management", "Attention to Detail", "Automation",
];

export const STRONG_ACTION_VERBS = [
  "accelerated", "achieved", "administered", "aligned", "analyzed", "architected", "automated",
  "built", "championed", "coached", "collaborated", "consolidated", "coordinated", "created",
  "decreased", "defined", "delivered", "deployed", "designed", "developed", "diagnosed",
  "directed", "documented", "drove", "eliminated", "enabled", "engineered", "established",
  "evaluated", "executed", "expanded", "facilitated", "forecasted", "founded", "generated",
  "grew", "guided", "implemented", "improved", "increased", "initiated", "integrated",
  "introduced", "investigated", "launched", "led", "maintained", "managed", "mapped",
  "measured", "mentored", "migrated", "modeled", "modernized", "negotiated", "optimized",
  "orchestrated", "overhauled", "partnered", "pioneered", "planned", "prioritized",
  "produced", "programmed", "published", "rebuilt", "recommended", "recruited", "redesigned",
  "reduced", "refactored", "remediated", "reorganized", "resolved", "restructured",
  "revamped", "scaled", "secured", "shipped", "simplified", "spearheaded", "standardized",
  "streamlined", "strengthened", "supervised", "surpassed", "trained", "transformed",
  "unified", "upgraded", "validated", "won",
];

export const WEAK_PHRASES = [
  { regex: /\bresponsible for\b/gi, label: "responsible for", replacement: "Led / Managed / Delivered" },
  { regex: /\bduties included\b/gi, label: "duties included", replacement: "Delivered / Executed" },
  { regex: /\btasked with\b/gi, label: "tasked with", replacement: "Executed / Owned" },
  { regex: /\bworked on\b/gi, label: "worked on", replacement: "Developed / Built / Implemented" },
  { regex: /\bhelped (?:to |with )?\b/gi, label: "helped to/with", replacement: "Supported / Contributed to" },
  { regex: /\bassisted (?:in|with)\b/gi, label: "assisted in/with", replacement: "Supported / Co-delivered" },
  { regex: /\bin charge of\b/gi, label: "in charge of", replacement: "Directed / Managed" },
  { regex: /\bparticipated in\b/gi, label: "participated in", replacement: "Contributed to / Collaborated on" },
  { regex: /\bhandled\b/gi, label: "handled", replacement: "Resolved / Managed / Administered" },
  { regex: /\bdealt with\b/gi, label: "dealt with", replacement: "Resolved / Addressed" },
];

export const GENERIC_BUZZWORDS = [
  "hardworking", "hard-working", "team player", "self-starter", "go-getter",
  "results-driven", "results oriented", "detail-oriented", "detail oriented",
  "dynamic", "synergy", "think outside the box", "motivated individual",
  "fast learner", "passionate professional", "proven track record", "wear many hats",
  "guru", "ninja", "rockstar", "visionary", "strategic thinker", "proactive",
  "highly motivated", "excellent communication skills",
];

const SECTION_PATTERNS = [
  { key: "summary", label: "Professional Summary", regex: /^(professional\s+)?(summary|profile|objective|about(\s+me)?|executive\s+summary|career\s+summary)\s*:?$/i },
  { key: "experience", label: "Work Experience", regex: /^(work\s+|professional\s+|relevant\s+)?(experience|employment(\s+history)?|career\s+history|work\s+history)\s*:?$/i },
  { key: "education", label: "Education", regex: /^(education|academic(\s+background|\s+qualifications)?|qualifications)\s*:?$/i },
  { key: "skills", label: "Skills", regex: /^(technical\s+|core\s+|key\s+)?(skills|competencies|expertise|technologies|tools\s*(&|and)\s*technologies|skill\s+set)\s*:?$/i },
  { key: "projects", label: "Projects", regex: /^(key\s+|selected\s+|personal\s+|academic\s+)?projects\s*:?$/i },
  { key: "certifications", label: "Certifications", regex: /^(certifications?|licenses?\s*(&|and)\s*certifications?|credentials|professional\s+development|training)\s*:?$/i },
  { key: "achievements", label: "Achievements", regex: /^(achievements?|awards?|honors?|accomplishments?|recognition)\s*:?$/i },
  { key: "languages", label: "Languages", regex: /^languages?\s*:?$/i },
  { key: "publications", label: "Publications", regex: /^(publications?|research(\s+papers)?)\s*:?$/i },
  { key: "volunteer", label: "Volunteer Experience", regex: /^(volunteer(\s+experience|\s+work)?|community(\s+involvement)?)\s*:?$/i },
  { key: "interests", label: "Interests", regex: /^(interests?|hobbies)\s*:?$/i },
];

const NON_STANDARD_HEADERS = [
  { regex: /^(my\s+story|who\s+i\s+am|superpowers|what\s+i\s+do|toolbox|my\s+journey|life\s+story)\s*:?$/i, reason: "Creative heading may not be recognized reliably by ATS section parsers." },
];

function cleanControlChars(text = "") {
  return String(text || "")
    .replace(/\u0000/g, "")
    .replace(/[\u0001-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, " ")
    .replace(/\r\n/g, "\n")
    .replace(/\r/g, "\n")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function escapeRegex(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function decodeXmlEntities(str) {
  return str
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex) => String.fromCharCode(parseInt(hex, 16)))
    .replace(/&#(\d+);/g, (_, dec) => String.fromCharCode(parseInt(dec, 10)));
}

/**
 * Extract readable text from a DOCX ZIP archive purely in the browser.
 * Supports compression methods 0 (STORE) and 8 (DEFLATE via DecompressionStream).
 */
async function extractTextFromDocx(file) {
  const buffer = await file.arrayBuffer();
  const bytes = new Uint8Array(buffer);
  const view = new DataView(buffer);

  // Locate End of Central Directory (EOCD) signature 0x06054b50
  let eocdOffset = -1;
  for (let i = bytes.length - 22; i >= Math.max(0, bytes.length - 65557); i -= 1) {
    if (view.getUint32(i, true) === 0x06054b50) {
      eocdOffset = i;
      break;
    }
  }
  if (eocdOffset === -1) {
    throw new Error("This DOCX file appears invalid or corrupted. Please export it again or paste the text directly.");
  }

  const cdCount = view.getUint16(eocdOffset + 10, true);
  let cdOffset = view.getUint32(eocdOffset + 16, true);
  const decoder = new TextDecoder("utf-8");

  let documentXml = "";
  const extraXml = [];

  for (let idx = 0; idx < cdCount; idx += 1) {
    if (cdOffset + 46 > bytes.length || view.getUint32(cdOffset, true) !== 0x02014b50) break;
    const method = view.getUint16(cdOffset + 10, true);
    const compressedSize = view.getUint32(cdOffset + 20, true);
    const nameLen = view.getUint16(cdOffset + 28, true);
    const extraLen = view.getUint16(cdOffset + 30, true);
    const commentLen = view.getUint16(cdOffset + 32, true);
    const localHeaderOffset = view.getUint32(cdOffset + 42, true);
    const fileName = decoder.decode(bytes.subarray(cdOffset + 46, cdOffset + 46 + nameLen));
    cdOffset += 46 + nameLen + extraLen + commentLen;

    const isMain = fileName === "word/document.xml";
    const isHeaderFooter = /^word\/(header|footer)\d*\.xml$/i.test(fileName);
    if (!isMain && !isHeaderFooter) continue;

    if (localHeaderOffset + 30 > bytes.length || view.getUint32(localHeaderOffset, true) !== 0x04034b50) continue;
    const localNameLen = view.getUint16(localHeaderOffset + 26, true);
    const localExtraLen = view.getUint16(localHeaderOffset + 28, true);
    const dataStart = localHeaderOffset + 30 + localNameLen + localExtraLen;
    const compressedData = bytes.subarray(dataStart, dataStart + compressedSize);

    let xmlBytes;
    if (method === 0) {
      xmlBytes = compressedData;
    } else if (method === 8) {
      if (typeof DecompressionStream === "undefined") {
        throw new Error("Your browser does not support DOCX decompression. Please upload a PDF/TXT file or paste the text.");
      }
      const ds = new DecompressionStream("deflate-raw");
      const stream = new Blob([compressedData]).stream().pipeThrough(ds);
      const ab = await new Response(stream).arrayBuffer();
      xmlBytes = new Uint8Array(ab);
    } else {
      throw new Error("This DOCX uses an unsupported compression format. Please export as PDF or TXT.");
    }

    const xml = decoder.decode(xmlBytes);
    if (isMain) documentXml = xml;
    else extraXml.push(xml);
  }

  if (!documentXml) {
    throw new Error("Could not locate document body inside this DOCX file.");
  }

  const xmlToText = (xml) =>
    xml
      .replace(/<w:tab[^>]*\/>/gi, "\t")
      .replace(/<w:br[^>]*\/>/gi, "\n")
      .replace(/<\/w:p>/gi, "\n")
      .replace(/<\/w:tr>/gi, "\n")
      .replace(/<\/w:tc>/gi, "  ")
      .replace(/<[^>]+>/g, "");

  const combined = [...extraXml.map(xmlToText), xmlToText(documentXml)].join("\n");
  return cleanControlChars(decodeXmlEntities(combined));
}

/**
 * Extract selectable text from PDF using lazy-loaded pdfjs-dist.
 * Reconstructs lines by Y-coordinate to preserve section headings & bullet order.
 */
async function extractTextFromPdf(file) {
  const [pdfjsLib, workerModule] = await Promise.all([
    import("pdfjs-dist"),
    import("pdfjs-dist/build/pdf.worker.min.mjs?url"),
  ]);
  pdfjsLib.GlobalWorkerOptions.workerSrc = workerModule.default;

  const buffer = await file.arrayBuffer();
  let pdfDoc;
  try {
    pdfDoc = await pdfjsLib.getDocument({ data: new Uint8Array(buffer) }).promise;
  } catch (err) {
    if (err?.name === "PasswordException") {
      throw new Error("This PDF is password-protected. Please remove the password and re-upload.");
    }
    throw new Error("Unable to read this PDF file. Please verify it is a valid, uncorrupted PDF.");
  }

  const pages = [];
  for (let p = 1; p <= pdfDoc.numPages; p += 1) {
    const page = await pdfDoc.getPage(p);
    const content = await page.getTextContent();
    const lines = [];
    let currentLine = [];
    let lastY = null;

    for (const item of content.items) {
      if (!("str" in item)) continue;
      const str = item.str;
      if (!str && !item.hasEOL) continue;
      const y = Math.round((item.transform?.[5] ?? 0) / 3) * 3;
      if (lastY !== null && Math.abs(y - lastY) > 4) {
        const lineText = currentLine.join("").replace(/[ \t]{2,}/g, " ").trim();
        if (lineText) lines.push(lineText);
        currentLine = [];
      }
      if (currentLine.length > 0 && str && !currentLine[currentLine.length - 1].endsWith(" ") && !str.startsWith(" ")) {
        currentLine.push(" ");
      }
      currentLine.push(str);
      lastY = y;
      if (item.hasEOL) {
        const lineText = currentLine.join("").replace(/[ \t]{2,}/g, " ").trim();
        if (lineText) lines.push(lineText);
        currentLine = [];
        lastY = null;
      }
    }
    if (currentLine.length > 0) {
      const lineText = currentLine.join("").replace(/[ \t]{2,}/g, " ").trim();
      if (lineText) lines.push(lineText);
    }
    pages.push(lines.join("\n"));
  }

  const fullText = cleanControlChars(pages.join("\n\n"));
  if (fullText.length < 30) {
    throw new Error(
      "Very little selectable text was found in this PDF (it may be scanned or image-based). ATS systems struggle with image PDFs — please upload a text-based PDF, DOCX, or paste the text directly."
    );
  }
  return { text: fullText, pageCount: pdfDoc.numPages };
}

/**
 * Convert a standardized Chozhix-Craft resume object into clean reading-order text.
 */
export function extractTextFromSavedResume(resume) {
  if (!resume) return "";
  const parts = [];
  const p = resume.personal || {};
  if (p.fullName) parts.push(p.fullName);
  if (p.title) parts.push(p.title);
  const contacts = [p.email, p.phone, p.location, p.linkedin, p.github, p.portfolio, p.website]
    .filter(Boolean)
    .join(" | ");
  if (contacts) parts.push(contacts);

  if (resume.summary?.trim()) {
    parts.push("\nPROFESSIONAL SUMMARY\n" + resume.summary.trim());
  }

  if (resume.experience?.length) {
    parts.push("\nWORK EXPERIENCE");
    resume.experience.forEach((exp) => {
      const dateStr = [exp.startDate, exp.current ? "Present" : exp.endDate].filter(Boolean).join(" - ");
      const header = [exp.role || exp.jobTitle, exp.company, exp.location, dateStr].filter(Boolean).join(" | ");
      if (header) parts.push(header);
      if (exp.responsibilities) parts.push(exp.responsibilities);
      if (exp.achievements) parts.push(exp.achievements);
    });
  }

  if (resume.skills?.length) {
    parts.push("\nSKILLS");
    const grouped = resume.skills.map((s) => (typeof s === "string" ? s : s?.name)).filter(Boolean);
    parts.push(grouped.join(", "));
  }

  if (resume.projects?.length) {
    parts.push("\nPROJECTS");
    resume.projects.forEach((proj) => {
      const dateStr = [proj.startDate, proj.endDate].filter(Boolean).join(" - ");
      const header = [proj.name, proj.technologies, dateStr].filter(Boolean).join(" | ");
      if (header) parts.push(header);
      if (proj.description) parts.push(proj.description);
    });
  }

  if (resume.education?.length) {
    parts.push("\nEDUCATION");
    resume.education.forEach((edu) => {
      const dateStr = [edu.startDate, edu.endDate].filter(Boolean).join(" - ");
      parts.push([edu.degree, edu.field, edu.institution, edu.grade, dateStr].filter(Boolean).join(" | "));
      if (edu.description) parts.push(edu.description);
    });
  }

  if (resume.certifications?.length) {
    parts.push("\nCERTIFICATIONS");
    resume.certifications.forEach((c) => {
      parts.push([c.name, c.issuer, c.date].filter(Boolean).join(" | "));
    });
  }

  if (resume.achievements?.length) {
    parts.push("\nACHIEVEMENTS");
    resume.achievements.forEach((a) => {
      parts.push([a.title, a.description, a.date].filter(Boolean).join(" — "));
    });
  }

  if (resume.publications?.length) {
    parts.push("\nPUBLICATIONS");
    resume.publications.forEach((pub) => {
      parts.push([pub.title, pub.publisher, pub.date].filter(Boolean).join(" | "));
    });
  }

  if (resume.volunteer?.length) {
    parts.push("\nVOLUNTEER EXPERIENCE");
    resume.volunteer.forEach((v) => {
      parts.push([v.role, v.organization, v.description].filter(Boolean).join(" | "));
    });
  }

  if (resume.languages?.length) {
    parts.push("\nLANGUAGES");
    parts.push(
      resume.languages
        .map((l) => [l.name || l.language, l.proficiency].filter(Boolean).join(" - "))
        .filter(Boolean)
        .join(", ")
    );
  }

  return cleanControlChars(parts.join("\n"));
}

/**
 * Extract text & metadata from an uploaded File object (.pdf, .docx, .txt, .md, .json).
 */
export async function extractTextFromFile(file) {
  if (!file) throw new Error("No file selected.");
  if (file.size > MAX_RESUME_FILE_BYTES) {
    throw new Error("File exceeds the 10 MB limit. Please upload a smaller resume file.");
  }
  const lower = (file.name || "").toLowerCase();

  if (lower.endsWith(".doc") && !lower.endsWith(".docx")) {
    throw new Error("Legacy binary .doc files are not supported in the browser. Please save as .docx or .pdf, or paste your resume text.");
  }

  if (lower.endsWith(".pdf")) {
    const { text, pageCount } = await extractTextFromPdf(file);
    return {
      text,
      pageCount,
      fileName: file.name,
      fileType: "pdf",
      structuredResume: null,
    };
  }

  if (lower.endsWith(".docx")) {
    const text = await extractTextFromDocx(file);
    if (text.length < 25) {
      throw new Error("Could not extract sufficient readable text from this DOCX file.");
    }
    return {
      text,
      pageCount: Math.max(1, Math.ceil(text.split(/\s+/).length / 450)),
      fileName: file.name,
      fileType: "docx",
      structuredResume: null,
    };
  }

  if (lower.endsWith(".json")) {
    const raw = await file.text();
    const parsed = JSON.parse(raw);
    const resumeObj = Array.isArray(parsed?.resumes) ? parsed.resumes[0] : Array.isArray(parsed) ? parsed[0] : parsed;
    if (!resumeObj || typeof resumeObj !== "object") {
      throw new Error("Invalid resume JSON format.");
    }
    const text = extractTextFromSavedResume(resumeObj);
    if (!text) throw new Error("No readable resume content found inside this JSON file.");
    return {
      text,
      pageCount: Math.max(1, Math.ceil(text.split(/\s+/).length / 450)),
      fileName: file.name,
      fileType: "json",
      structuredResume: resumeObj,
    };
  }

  if (lower.endsWith(".txt") || lower.endsWith(".md")) {
    const text = cleanControlChars(await file.text());
    if (text.length < 25) {
      throw new Error("The uploaded text file is too short to evaluate meaningfully.");
    }
    return {
      text,
      pageCount: Math.max(1, Math.ceil(text.split(/\s+/).length / 450)),
      fileName: file.name,
      fileType: "txt",
      structuredResume: null,
    };
  }

  throw new Error("Unsupported file format. Please upload a PDF, DOCX, TXT, MD, or Chozhix-Craft JSON resume.");
}

const MONTH_MAP = {
  jan: 0, january: 0, feb: 1, february: 1, mar: 2, march: 2, apr: 3, april: 3,
  may: 4, jun: 5, june: 5, jul: 6, july: 6, aug: 7, august: 7,
  sep: 8, sept: 8, september: 8, oct: 9, october: 9, nov: 10, november: 10,
  dec: 11, december: 11,
};

function parseYearMonth(token, fallbackEnd = false) {
  if (!token) return null;
  const clean = token.trim().toLowerCase();
  if (/^(present|current|now|ongoing|till\s*date|to\s*date)$/.test(clean)) {
    const now = new Date();
    return { year: now.getFullYear(), month: now.getMonth(), isCurrent: true };
  }
  const ym = clean.match(/^([a-z]{3,9})[\s.,'-]*(\d{4})$/);
  if (ym && MONTH_MAP[ym[1]] !== undefined) {
    return { year: parseInt(ym[2], 10), month: MONTH_MAP[ym[1]], isCurrent: false };
  }
  const slash = clean.match(/^(\d{1,2})[/-](\d{4})$/);
  if (slash) {
    const m = Math.max(1, Math.min(12, parseInt(slash[1], 10))) - 1;
    return { year: parseInt(slash[2], 10), month: m, isCurrent: false };
  }
  const iso = clean.match(/^(\d{4})[/-](\d{1,2})$/);
  if (iso) {
    const m = Math.max(1, Math.min(12, parseInt(iso[2], 10))) - 1;
    return { year: parseInt(iso[1], 10), month: m, isCurrent: false };
  }
  const yr = clean.match(/^(\d{4})$/);
  if (yr) {
    return { year: parseInt(yr[1], 10), month: fallbackEnd ? 11 : 0, isCurrent: false };
  }
  return null;
}

function toMonthIndex(ym) {
  return ym.year * 12 + ym.month;
}

/**
 * Parse factual, evidence-backed signals directly from resume text + optional structured object.
 */
export function parseResumeSignals(rawText, structuredResume = null, meta = {}) {
  const text = cleanControlChars(rawText);
  const lines = text.split("\n").map((l) => l.trim()).filter(Boolean);
  const words = text.split(/\s+/).filter(Boolean);
  const lowerText = text.toLowerCase();

  // Contact signals
  const emailMatch = text.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/);
  const phoneMatch = text.match(/(?:\+?\d{1,3}[\s.-]?)?(?:\(?\d{2,4}\)?[\s.-]?)?\d{3,4}[\s.-]?\d{3,4}/);
  const hasLinkedIn = /linkedin\.com\/in\/|linkedin/i.test(text);
  const hasGitHub = /github\.com\/|github/i.test(text);
  const hasPortfolio = /portfolio|https?:\/\/(?!(?:www\.)?(?:linkedin|github)\.com)/i.test(text);
  const hasLocation = Boolean(
    structuredResume?.personal?.location ||
    /\b(india|usa|uk|canada|germany|singapore|australia|remote|bangalore|bengaluru|chennai|mumbai|delhi|hyderabad|pune|london|new york|san francisco|seattle|austin|toronto|berlin)\b/i.test(lines.slice(0, 8).join(" "))
  );

  // Detect sections & slice text per section
  const sections = {};
  const sectionOrder = [];
  const nonStandardHeaders = [];
  let activeKey = "header";
  sections.header = [];

  for (const line of lines) {
    const cleanHeader = line.replace(/[•\-–—=_]+/g, "").trim();
    const isShortHeading = cleanHeader.length >= 3 && cleanHeader.length <= 42;
    let matchedSection = null;
    if (isShortHeading) {
      matchedSection = SECTION_PATTERNS.find((s) => s.regex.test(cleanHeader));
      if (!matchedSection) {
        const weird = NON_STANDARD_HEADERS.find((h) => h.regex.test(cleanHeader));
        if (weird) nonStandardHeaders.push({ text: cleanHeader, reason: weird.reason });
      }
    }
    if (matchedSection) {
      activeKey = matchedSection.key;
      if (!sections[activeKey]) {
        sections[activeKey] = [];
        sectionOrder.push({ key: activeKey, label: matchedSection.label, rawHeading: line });
      }
      continue;
    }
    if (!sections[activeKey]) sections[activeKey] = [];
    sections[activeKey].push(line);
  }

  // Merge structured resume sections if present so nothing is missed
  if (structuredResume) {
    const ensure = (key, label) => {
      if (!sections[key]) sections[key] = [];
      if (!sectionOrder.some((s) => s.key === key)) sectionOrder.push({ key, label, rawHeading: label });
    };
    if (structuredResume.summary?.trim()) ensure("summary", "Professional Summary");
    if (structuredResume.experience?.length) ensure("experience", "Work Experience");
    if (structuredResume.education?.length) ensure("education", "Education");
    if (structuredResume.skills?.length) ensure("skills", "Skills");
    if (structuredResume.projects?.length) ensure("projects", "Projects");
    if (structuredResume.certifications?.length) ensure("certifications", "Certifications");
    if (structuredResume.achievements?.length) ensure("achievements", "Achievements");
  }

  // Extract date ranges inside experience (and structured experience if available)
  const expText = (sections.experience || []).join("\n");
  const dateRanges = [];
  const dateIssues = [];

  if (structuredResume?.experience?.length) {
    structuredResume.experience.forEach((exp) => {
      const start = parseYearMonth(exp.startDate || "", false);
      const end = exp.current ? parseYearMonth("Present", true) : parseYearMonth(exp.endDate || "", true);
      if (start && end) {
        const sIdx = toMonthIndex(start);
        const eIdx = toMonthIndex(end);
        if (eIdx < sIdx) {
          dateIssues.push(`Entry "${exp.role || exp.company || "Role"}" lists an end date earlier than its start date (${exp.startDate} to ${exp.endDate}).`);
        } else {
          dateRanges.push({
            label: [exp.role || exp.jobTitle, exp.company].filter(Boolean).join(" at ") || "Role",
            start,
            end,
            startIdx: sIdx,
            endIdx: eIdx,
            months: Math.max(1, eIdx - sIdx + 1),
          });
        }
      } else {
        dateIssues.push(`Role "${exp.role || exp.company || "Experience entry"}" is missing a complete start or end date.`);
      }
    });
  } else {
    const rangeRegex = /\b((?:jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]*\.?\s*\d{4}|\d{1,2}[/-]\d{4}|\d{4}[/-]\d{1,2}|\d{4})\s*(?:[-–—]|to)\s*(present|current|now|ongoing|till\s*date|to\s*date|(?:jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]*\.?\s*\d{4}|\d{1,2}[/-]\d{4}|\d{4}[/-]\d{1,2}|\d{4})\b/gi;
    let m;
    while ((m = rangeRegex.exec(expText)) !== null) {
      const start = parseYearMonth(m[1], false);
      const end = parseYearMonth(m[2], true);
      if (!start || !end || start.year < 1970 || end.year > new Date().getFullYear() + 1) continue;
      const sIdx = toMonthIndex(start);
      const eIdx = toMonthIndex(end);
      if (eIdx < sIdx) {
        dateIssues.push(`Found inverted date range "${m[0]}" in work experience.`);
      } else {
        dateRanges.push({
          label: m[0],
          start,
          end,
          startIdx: sIdx,
          endIdx: eIdx,
          months: Math.max(1, eIdx - sIdx + 1),
        });
      }
    }
  }

  // Merge overlapping ranges to compute true distinct months of experience
  const sortedRanges = [...dateRanges].sort((a, b) => a.startIdx - b.startIdx);
  const mergedRanges = [];
  for (const r of sortedRanges) {
    if (!mergedRanges.length || r.startIdx > mergedRanges[mergedRanges.length - 1].endIdx + 1) {
      mergedRanges.push({ startIdx: r.startIdx, endIdx: r.endIdx });
    } else {
      mergedRanges[mergedRanges.length - 1].endIdx = Math.max(mergedRanges[mergedRanges.length - 1].endIdx, r.endIdx);
    }
  }
  const totalExperienceMonths = mergedRanges.reduce((acc, r) => acc + (r.endIdx - r.startIdx + 1), 0);
  const totalExperienceYears = Number((totalExperienceMonths / 12).toFixed(1));

  // Detect chronological gaps >= 6 months (framed strictly as neutral contextual verification notes!)
  const timelineGaps = [];
  for (let i = 1; i < mergedRanges.length; i += 1) {
    const gapMonths = mergedRanges[i].startIdx - mergedRanges[i - 1].endIdx - 1;
    if (gapMonths >= 6) {
      const prevYear = Math.floor(mergedRanges[i - 1].endIdx / 12);
      const nextYear = Math.floor(mergedRanges[i].startIdx / 12);
      timelineGaps.push({
        gapMonths,
        period: `${prevYear}–${nextYear}`,
        note: `Approx. ${gapMonths}-month transition between roles (${prevYear}–${nextYear}). Evaluate in context; a brief factual note (study, caregiving, sabbatical, consulting, or project work) can clarify this if desired.`,
      });
    }
  }

  // Detect competencies verbatim from taxonomy + structured skills
  const detectedSkills = [];
  const seenSkills = new Set();
  const addSkill = (skill) => {
    const norm = (skill || "").trim();
    if (!norm || norm.length > 60) return;
    const key = norm.toLowerCase();
    if (!seenSkills.has(key)) {
      seenSkills.add(key);
      detectedSkills.push(norm);
    }
  };

  if (structuredResume?.skills?.length) {
    structuredResume.skills.forEach((s) => addSkill(typeof s === "string" ? s : s?.name));
  }

  for (const term of COMPETENCY_TAXONOMY) {
    const pattern = new RegExp(`(^|[^a-zA-Z0-9+#.])${escapeRegex(term)}(?=$|[^a-zA-Z0-9+#.])`, "i");
    if (pattern.test(text)) {
      addSkill(term);
    }
  }

  // Bullet / achievement / weak phrasing extraction
  const bulletLines = lines.filter((l) => /^([-•*▪▸●◦]|\d+[.)])\s+/.test(l) || (l.length >= 35 && l.length <= 260 && /^[A-Z][a-z]+(?:ed|ing|s)\b/.test(l)));
  const cleanedBullets = bulletLines.map((l) => l.replace(/^([-•*▪▸●◦]|\d+[.)])\s+/, "").trim());

  const metricRegex = /(\b\d+(?:\.\d+)?\s*%|\$\s*\d[\d,.]*[kKmMbB]?|\₹\s*\d[\d,.]*\s*(?:cr|crore|lakh|lpa|k|m)?|€\s*\d[\d,.]*[kKmMbB]?|£\s*\d[\d,.]*[kKmMbB]?|\b\d+(?:\.\d+)?\s*x\b|\b\d[\d,]*\+?\s*(?:users?|customers?|clients?|requests?|req\/s|ms|seconds?|hours?|days?|weeks?|months?|engineers?|developers?|members?|people|team|projects?|pipelines?|services?|endpoints?|revenue|arr|mrr|deals?|tickets?|leads?|subscribers?|downloads?|stars?)\b)/i;

  const quantifiedBullets = [];
  const unquantifiedBullets = [];
  const strongVerbHits = new Set();
  const weakPhraseHits = [];

  const scanLines = cleanedBullets.length > 0 ? cleanedBullets : lines.filter((l) => l.length > 30);
  const seenWeak = new Set();
  for (const line of scanLines) {
    const firstWord = (line.split(/\s+/)[0] || "").toLowerCase().replace(/[^a-z]/g, "");
    if (STRONG_ACTION_VERBS.includes(firstWord)) {
      strongVerbHits.add(firstWord);
    }
    if (metricRegex.test(line)) {
      if (quantifiedBullets.length < 18) quantifiedBullets.push(line);
    } else if (line.length >= 40 && unquantifiedBullets.length < 12) {
      unquantifiedBullets.push(line);
    }
    for (const wp of WEAK_PHRASES) {
      wp.regex.lastIndex = 0;
      if (wp.regex.test(line) && !seenWeak.has(`${wp.label}:${line.slice(0, 40)}`)) {
        seenWeak.add(`${wp.label}:${line.slice(0, 40)}`);
        weakPhraseHits.push({
          phrase: wp.label,
          replacement: wp.replacement,
          excerpt: line,
        });
      }
    }
  }

  // Repeated buzzwords
  const buzzwordHits = GENERIC_BUZZWORDS.filter((bw) =>
    new RegExp(`(^|[^a-zA-Z])${escapeRegex(bw)}(?=$|[^a-zA-Z])`, "i").test(lowerText)
  );

  // Repeated bullet openings (3+ lines starting with same verb)
  const openingCounts = {};
  for (const b of cleanedBullets) {
    const first = (b.split(/\s+/)[0] || "").toLowerCase().replace(/[^a-z]/g, "");
    if (first.length >= 3) openingCounts[first] = (openingCounts[first] || 0) + 1;
  }
  const repeatedOpenings = Object.entries(openingCounts)
    .filter(([, c]) => c >= 3)
    .sort((a, b) => b[1] - a[1])
    .map(([word, count]) => ({ word, count }));

  // First-person pronoun check
  const firstPersonCount = (text.match(/\b(I|me|my|myself)\b/g) || []).length;

  // Readability checks
  const sentences = text.split(/(?<=[.!?])\s+|\n+/).map((s) => s.trim()).filter((s) => s.split(/\s+/).length >= 5);
  const longSentences = sentences.filter((s) => s.split(/\s+/).length > 32);
  const avgBulletWords = cleanedBullets.length
    ? Math.round(cleanedBullets.reduce((acc, b) => acc + b.split(/\s+/).length, 0) / cleanedBullets.length)
    : 0;

  // Degree & certification evidence
  const degreeMatches = text.match(/\b(B\.?Tech|B\.?E\.?|B\.?S\.?|B\.?Sc\.?|B\.?A\.?|B\.?Com|BCA|BBA|M\.?Tech|M\.?E\.?|M\.?S\.?|M\.?Sc\.?|MBA|MCA|Ph\.?D\.?|Bachelor(?:'s)?|Master(?:'s)?|Doctorate|Associate(?:'s)?\s+(?:Degree|of|in)|Diploma)\b/gi) || [];
  const certMatches = text.match(/\b(AWS Certified|Azure|GCP|Google Cloud|CKA|CKAD|PMP|CSM|PSPO|CISSP|CEH|Security\+|CompTIA|CFA|CPA|Six Sigma|ITIL|Salesforce Certified|Scrum Master|ISTQB|RHCSA|OCJP|Oracle Certified|TensorFlow Developer|Certified\s+[A-Z][a-zA-Z0-9\s-]{2,28})/g) || [];
  const uniqueDegrees = [...new Set(degreeMatches.map((d) => d.trim()))];
  const uniqueCerts = [...new Set([
    ...certMatches.map((c) => c.trim()),
    ...(structuredResume?.certifications || []).map((c) => c.name).filter(Boolean),
  ])];

  // Check for experience vs skills evidence alignment (are skills only listed in Skills section without context?)
  const bodyWithoutSkills = Object.entries(sections)
    .filter(([k]) => k !== "skills" && k !== "header")
    .flatMap(([, arr]) => arr)
    .join(" ")
    .toLowerCase();
  const skillsWithContext = [];
  const skillsWithoutContext = [];
  for (const sk of detectedSkills.slice(0, 40)) {
    const p = new RegExp(`(^|[^a-zA-Z0-9+#.])${escapeRegex(sk)}(?=$|[^a-zA-Z0-9+#.])`, "i");
    if (p.test(bodyWithoutSkills)) skillsWithContext.push(sk);
    else skillsWithoutContext.push(sk);
  }

  // Education & employment leadership cues
  const leadershipHits = text.match(/\b(led|managed|mentored|directed|headed|supervised|architected|spearheaded|owned|championed|cross-functional|stakeholder|team of \d+)\b/gi) || [];

  // Formatting / ATS hazard checks
  const formattingIssues = [];
  if (nonStandardHeaders.length > 0) {
    nonStandardHeaders.forEach((h) => formattingIssues.push(`Non-standard heading "${h.text}": ${h.reason}`));
  }
  const weirdSymbols = text.match(/[★☆✓✔✦◆■►▪♦❖✓✗✘]/g) || [];
  if (weirdSymbols.length >= 6) {
    formattingIssues.push(`Contains ${weirdSymbols.length} decorative glyph symbols that some legacy ATS parsers drop or garble.`);
  }
  if (words.length < 180) {
    formattingIssues.push(`Very sparse content (${words.length} words) — insufficient detail for recruiters or ATS keyword indexing.`);
  } else if (words.length > 1350) {
    formattingIssues.push(`Dense length (${words.length} words) — consider tightening older or lower-relevance bullets for executive scannability.`);
  }
  if (firstPersonCount >= 3) {
    formattingIssues.push(`Uses first-person pronouns (${firstPersonCount} occurrences of I/me/my). Standard resumes use implied subject phrasing.`);
  }
  if (avgBulletWords > 30) {
    formattingIssues.push(`Average bullet length is ${avgBulletWords} words; aim for 12–24 words per bullet for faster 6-second scanning.`);
  }

  // Candidate headline guess (for report identification)
  const candidateName =
    structuredResume?.personal?.fullName?.trim() ||
    (lines[0] && lines[0].length <= 50 && !/@|\|/.test(lines[0]) ? lines[0] : "Candidate");

  return {
    text,
    wordCount: words.length,
    lineCount: lines.length,
    pageCount: meta.pageCount || Math.max(1, Math.ceil(words.length / 450)),
    fileName: meta.fileName || structuredResume?.title || "Resume",
    fileType: meta.fileType || (structuredResume ? "saved" : "paste"),
    candidateName,
    contacts: {
      email: structuredResume?.personal?.email || emailMatch?.[0] || "",
      phone: structuredResume?.personal?.phone || phoneMatch?.[0]?.trim() || "",
      hasLinkedIn,
      hasGitHub,
      hasPortfolio,
      hasLocation,
    },
    sections,
    sectionOrder,
    summaryText: (structuredResume?.summary || (sections.summary || []).join(" ")).trim(),
    experienceCount: structuredResume?.experience?.length || Math.max(dateRanges.length, (sections.experience || []).length >= 3 ? 1 : 0),
    projectCount: structuredResume?.projects?.length || (sections.projects?.length ? Math.max(1, Math.floor(sections.projects.length / 3)) : 0),
    dateRanges,
    totalExperienceYears,
    totalExperienceMonths,
    timelineGaps,
    dateIssues,
    detectedSkills,
    skillsWithContext,
    skillsWithoutContext,
    cleanedBullets,
    quantifiedBullets,
    unquantifiedBullets,
    strongVerbHits: [...strongVerbHits],
    weakPhraseHits,
    buzzwordHits,
    repeatedOpenings,
    longSentenceCount: longSentences.length,
    avgBulletWords,
    firstPersonCount,
    uniqueDegrees,
    uniqueCerts,
    leadershipCount: leadershipHits.length,
    formattingIssues,
    nonStandardHeaders,
  };
}
