import { v4 as uuidv4 } from "uuid";
import { DEFAULT_CUSTOMIZATION } from "../constants";

export function createEmptyResume(overrides = {}) {
  const now = new Date().toISOString();
  const id = uuidv4();
  return {
    id,
    title: overrides.title || "Untitled Resume",
    templateId: overrides.templateId || "ats-professional",
    status: "draft",
    createdAt: now,
    updatedAt: now,
    targetRole: overrides.targetRole || "",
    personal: {
      fullName: "",
      title: "",
      email: "",
      phone: "",
      location: "",
      website: "",
      linkedin: "",
      github: "",
      portfolio: "",
      photoUrl: "",
      ...(overrides.personal || {}),
    },
    summary: overrides.summary || "",
    sectionOrder: overrides.sectionOrder || [
      { id: uuidv4(), type: "summary", title: "Professional Summary", visible: true },
      { id: uuidv4(), type: "experience", title: "Work Experience", visible: true },
      { id: uuidv4(), type: "projects", title: "Projects", visible: true },
      { id: uuidv4(), type: "skills", title: "Technical Skills", visible: true },
      { id: uuidv4(), type: "education", title: "Education", visible: true },
      { id: uuidv4(), type: "certifications", title: "Certifications", visible: true },
      { id: uuidv4(), type: "achievements", title: "Achievements", visible: true },
      { id: uuidv4(), type: "languages", title: "Languages", visible: true },
    ],
    experience: overrides.experience || [],
    education: overrides.education || [],
    skills: overrides.skills || [],
    projects: overrides.projects || [],
    certifications: overrides.certifications || [],
    achievements: overrides.achievements || [],
    languages: overrides.languages || [],
    interests: overrides.interests || [],
    publications: overrides.publications || [],
    volunteer: overrides.volunteer || [],
    customSections: overrides.customSections || {}, // keyed by section.id -> array of items
    customization: {
      ...DEFAULT_CUSTOMIZATION,
      ...(overrides.customization || {}),
    },
  };
}

export function createSampleResume() {
  const now = new Date().toISOString();
  const customSectionId = uuidv4();
  return {
    id: uuidv4(),
    title: "Senior Full-Stack Engineer",
    templateId: "modern-two-column",
    status: "active",
    createdAt: new Date(Date.now() - 86400000 * 5).toISOString(),
    updatedAt: now,
    targetRole: "Staff Software Engineer",
    personal: {
      fullName: "Sample Candidate",
      title: "Senior Full-Stack Software Engineer",
      email: "candidate@example.com",
      phone: "+1 (415) 555-0194",
      location: "San Francisco, CA",
      website: "https://example.com",
      linkedin: "linkedin.com/in/sample-candidate",
      github: "github.com/sample-candidate",
      portfolio: "example.com/work",
      photoUrl: "",
    },
    summary:
      "Senior Full-Stack Engineer with 7+ years of experience designing, building, and scaling high-throughput web applications and distributed cloud services. Proven track record of leading cross-functional product teams, reducing API latencies by up to 62%, and shipping accessible React interfaces used by over 1.2M monthly active users. Strong advocate for automated testing, clean architecture, and pragmatic engineering trade-offs.",
    sectionOrder: [
      { id: uuidv4(), type: "summary", title: "Professional Summary", visible: true },
      { id: uuidv4(), type: "experience", title: "Work Experience", visible: true },
      { id: uuidv4(), type: "projects", title: "Projects", visible: true },
      { id: uuidv4(), type: "skills", title: "Technical Skills", visible: true },
      { id: uuidv4(), type: "education", title: "Education", visible: true },
      { id: uuidv4(), type: "certifications", title: "Certifications", visible: true },
      { id: uuidv4(), type: "achievements", title: "Achievements", visible: true },
      { id: uuidv4(), type: "languages", title: "Languages", visible: true },
      { id: uuidv4(), type: "publications", title: "Publications", visible: true },
      { id: uuidv4(), type: "volunteer", title: "Volunteer Experience", visible: false },
      { id: uuidv4(), type: "interests", title: "Interests", visible: false },
      { id: customSectionId, type: "custom", title: "Open Source Contributions", visible: false },
    ],
    experience: [
      {
        id: uuidv4(),
        company: "Northstar Cloud Systems",
        jobTitle: "Senior Software Engineer",
        employmentType: "Full-time",
        location: "San Francisco, CA",
        startDate: "2022-03",
        endDate: "",
        currentlyWorking: true,
        responsibilities:
          "Architect and maintain the real-time analytics dashboard serving 450+ enterprise customers using React, Redux Toolkit, Node.js, and PostgreSQL.\nLead a squad of 5 engineers on end-to-end feature delivery, technical RFC reviews, and production reliability sprints.\nCollaborate closely with product designers to establish an internal component library with WCAG 2.1 AA accessibility compliance.",
        achievements:
          "Reduced p95 dashboard API latency from 1.8s to 680ms by introducing materialized views, Redis query caching, and paginated batch endpoints.\nCut CI/CD build and test turnaround times by 44% through parallelized test shards and incremental bundle caching.\nMentored 4 mid-level engineers; two earned promotions to senior engineer within 14 months.",
      },
      {
        id: uuidv4(),
        company: "Harborline Financial Technologies",
        jobTitle: "Full-Stack Developer",
        employmentType: "Full-time",
        location: "Seattle, WA",
        startDate: "2019-06",
        endDate: "2022-02",
        currentlyWorking: false,
        responsibilities:
          "Built core invoicing, reconciliation, and ledger export modules supporting $140M+ in annual transaction volume.\nDesigned RESTful microservices in Express and Python FastAPI with strict schema validation and idempotent retry queues.\nImplemented role-based access control, audit logging, and automated integration tests across billing workflows.",
        achievements:
          "Eliminated 92% of manual CSV reconciliation tickets by launching a self-service bank feed import workflow.\nImproved frontend Core Web Vitals (LCP from 3.9s to 1.7s) via route-based code splitting and memoized virtual tables.\nAuthored onboarding documentation adopted across 3 engineering teams, reducing new-hire ramp-up time by 30%.",
      },
    ],
    education: [
      {
        id: uuidv4(),
        institution: "University of Washington",
        degree: "Bachelor of Science",
        fieldOfStudy: "Computer Science",
        startDate: "2015-09",
        endDate: "2019-05",
        grade: "3.84 / 4.00 GPA",
        description: "Relevant coursework: Distributed Systems, Database Internals, Algorithms, Operating Systems, Human-Computer Interaction.",
      },
    ],
    skills: [
      { id: uuidv4(), name: "JavaScript (ES2023)", category: "Languages", proficiency: "Expert" },
      { id: uuidv4(), name: "Python", category: "Languages", proficiency: "Advanced" },
      { id: uuidv4(), name: "SQL", category: "Languages", proficiency: "Advanced" },
      { id: uuidv4(), name: "HTML5 & CSS3", category: "Frontend", proficiency: "Expert" },
      { id: uuidv4(), name: "React.js", category: "Frontend", proficiency: "Expert" },
      { id: uuidv4(), name: "Redux Toolkit", category: "Frontend", proficiency: "Expert" },
      { id: uuidv4(), name: "Tailwind CSS", category: "Frontend", proficiency: "Advanced" },
      { id: uuidv4(), name: "Vite", category: "Frontend", proficiency: "Advanced" },
      { id: uuidv4(), name: "Node.js", category: "Backend", proficiency: "Expert" },
      { id: uuidv4(), name: "Express.js", category: "Backend", proficiency: "Advanced" },
      { id: uuidv4(), name: "REST API Design", category: "Backend", proficiency: "Expert" },
      { id: uuidv4(), name: "PostgreSQL", category: "Databases", proficiency: "Advanced" },
      { id: uuidv4(), name: "Redis", category: "Databases", proficiency: "Intermediate" },
      { id: uuidv4(), name: "Docker", category: "Cloud & DevOps", proficiency: "Advanced" },
      { id: uuidv4(), name: "AWS (EC2, S3, RDS)", category: "Cloud & DevOps", proficiency: "Advanced" },
      { id: uuidv4(), name: "GitHub Actions", category: "Cloud & DevOps", proficiency: "Advanced" },
      { id: uuidv4(), name: "Playwright", category: "Testing", proficiency: "Intermediate" },
      { id: uuidv4(), name: "Jest / Vitest", category: "Testing", proficiency: "Advanced" },
    ],
    projects: [
      {
        id: uuidv4(),
        name: "QueryPulse — SQL Performance Analyzer",
        description:
          "Built a browser-based PostgreSQL execution plan visualizer that highlights sequential scans, missing indexes, and costly nested loops. Supports sharing annotated plans with teams and tracks query regression metrics over time.",
        technologies: "React, Node.js, PostgreSQL, D3, Docker",
        projectUrl: "https://querypulse.example.com",
        githubUrl: "https://github.com/sample-candidate/querypulse",
        startDate: "2024-01",
        endDate: "2024-06",
      },
      {
        id: uuidv4(),
        name: "ClearSheet — Collaborative Financial Planner",
        description:
          "Designed a local-first web application for small business cash-flow forecasting with offline IndexedDB sync, CSV bank statement parsing, and multi-scenario revenue modeling with instant chart updates.",
        technologies: "React, Redux Toolkit, Tailwind CSS, IndexedDB, Vitest",
        projectUrl: "https://clearsheet.example.com",
        githubUrl: "https://github.com/sample-candidate/clearsheet",
        startDate: "2023-04",
        endDate: "2023-10",
      },
      {
        id: uuidv4(),
        name: "DocForge — Automated Release Notes CLI",
        description:
          "Developed a Node.js command-line tool that parses Conventional Commits, groups breaking changes, links pull requests, and publishes formatted changelogs to GitHub Releases and Slack webhooks.",
        technologies: "Node.js, Commander, GitHub API, Jest",
        projectUrl: "",
        githubUrl: "https://github.com/sample-candidate/docforge",
        startDate: "2022-09",
        endDate: "2022-12",
      },
      {
        id: uuidv4(),
        name: "TransitTrack — Live Commuter Board",
        description:
          "Engineered a responsive PWA displaying real-time arrival predictions, service alerts, and route delay heatmaps across regional rail stations using GTFS-RT protobuf feeds cached via Redis.",
        technologies: "React, Express, Redis, GTFS-RT, Workbox",
        projectUrl: "https://transittrack.example.com",
        githubUrl: "https://github.com/sample-candidate/transittrack",
        startDate: "2021-11",
        endDate: "2022-03",
      },
    ],
    certifications: [
      {
        id: uuidv4(),
        name: "AWS Certified Solutions Architect – Associate",
        issuer: "Amazon Web Services",
        date: "2023-08",
        credentialId: "AWS-SAA-482910",
        url: "https://aws.amazon.com/verification",
      },
      {
        id: uuidv4(),
        name: "Meta Front-End Developer Professional Certificate",
        issuer: "Coursera / Meta",
        date: "2022-04",
        credentialId: "META-FE-99301",
        url: "",
      },
    ],
    achievements: [
      {
        id: uuidv4(),
        title: "Engineering Excellence Award — Q4 2023",
        issuer: "Northstar Cloud Systems",
        date: "2023-12",
        description: "Recognized for leading the zero-downtime multi-tenant database migration affecting 180M rows.",
      },
      {
        id: uuidv4(),
        title: "1st Place — FinTech Open Hackathon",
        issuer: "Bay Area Developers Collective",
        date: "2021-09",
        description: "Built an automated invoice anomaly detector in 24 hours out of 64 competing teams.",
      },
    ],
    languages: [
      { id: uuidv4(), name: "English", proficiency: "Native / Bilingual" },
      { id: uuidv4(), name: "Hindi", proficiency: "Native / Bilingual" },
      { id: uuidv4(), name: "Spanish", proficiency: "Limited Working" },
    ],
    interests: [
      { id: uuidv4(), name: "Distributed Systems" },
      { id: uuidv4(), name: "Developer Ergonomics" },
      { id: uuidv4(), name: "Trail Running" },
    ],
    publications: [
      {
        id: uuidv4(),
        title: "Practical Pagination Strategies for Document Editors in React",
        publisher: "Engineering Blog — Northstar Cloud",
        date: "2024-05",
        url: "https://example.com/blog/react-pagination",
        description: "A deep dive into DOM measurement, atomic block splitting, and accurate print CSS export.",
      },
    ],
    volunteer: [
      {
        id: uuidv4(),
        organization: "CodeForGood Bay Area",
        role: "Mentor & Workshop Instructor",
        startDate: "2022-01",
        endDate: "",
        currentlyWorking: true,
        description: "Host bi-weekly React and Git fundamentals workshops for career switchers and first-generation CS students.",
      },
    ],
    customSections: {
      [customSectionId]: [
        {
          id: uuidv4(),
          title: "dnd-kit accessibility patch",
          subtitle: "Contributor",
          date: "2024-02",
          description: "Submitted keyboard announcement improvements for nested sortable lists.",
        },
      ],
    },
    customization: {
      ...DEFAULT_CUSTOMIZATION,
      fontFamily: "Segoe UI",
      accentColor: "#1d4ed8",
      headingColor: "#0f172a",
      dividerColor: "#cbd5e1",
    },
  };
}

export function createCompactSampleResume() {
  const base = createSampleResume();
  return {
    ...base,
    id: uuidv4(),
    title: "Product Engineer — One Page",
    templateId: "ats-professional",
    createdAt: new Date(Date.now() - 86400000 * 12).toISOString(),
    updatedAt: new Date(Date.now() - 86400000 * 2).toISOString(),
    targetRole: "Product Engineer",
    summary:
      "Full-stack Product Engineer with 7+ years delivering responsive React applications and low-latency Node.js APIs. Focused on measurable UX outcomes, accessibility, and clean maintainable architecture.",
    projects: base.projects.slice(0, 2),
    publications: [],
    sectionOrder: base.sectionOrder.filter((s) => !["publications", "volunteer", "interests", "custom"].includes(s.type)),
    customization: {
      ...DEFAULT_CUSTOMIZATION,
      fontFamily: "Georgia",
      accentColor: "#0f172a",
      headingColor: "#0f172a",
      dividerColor: "#1e293b",
      compactMode: true,
      pageMargin: 36,
      sectionSpacing: 12,
      contentSpacing: 8,
    },
  };
}

export function createSampleCoverLetter(resume) {
  const now = new Date().toISOString();
  return {
    id: uuidv4(),
    title: "Staff Engineer — Acme Analytics",
    templateId: "modern",
    linkedResumeId: resume?.id || "",
    senderName: resume?.personal?.fullName || "Sample Candidate",
    senderTitle: resume?.personal?.title || "Senior Full-Stack Engineer",
    senderEmail: resume?.personal?.email || "candidate@example.com",
    senderPhone: resume?.personal?.phone || "+1 (415) 555-0194",
    senderLocation: resume?.personal?.location || "San Francisco, CA",
    date: now.slice(0, 10),
    recipientName: "Maya Lin",
    recipientTitle: "VP of Engineering",
    companyName: "Acme Analytics",
    companyAddress: "500 Market Street, San Francisco, CA",
    jobTitle: "Staff Frontend Platform Engineer",
    salutation: "Dear Maya Lin,",
    body: "I am writing to express my interest in the Staff Frontend Platform Engineer role at Acme Analytics. Over the past seven years, I have focused on building fast, accessible React applications and the shared platform architecture that helps product teams move reliably at scale.\n\nAt Northstar Cloud Systems, I led the redesign of our real-time analytics interface serving over 450 enterprise customers. By pairing incremental caching with strict API contracts and a reusable accessible component system, we cut p95 query latency by 62% and reduced CI turnaround times by 44%.\n\nWhat excites me most about Acme Analytics is your commitment to making complex operational data approachable for everyday teams. I would welcome the opportunity to discuss how my experience in frontend architecture, design systems, and developer tooling can support your roadmap.",
    closing: "Sincerely,",
    accentColor: "#1d4ed8",
    createdAt: new Date(Date.now() - 86400000 * 3).toISOString(),
    updatedAt: now,
  };
}
