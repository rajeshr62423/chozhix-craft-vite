import * as Yup from "yup";

const optionalUrl = Yup.string()
  .trim()
  .test("is-valid-url", "Enter a valid URL (e.g. https://example.com)", (val) => {
    if (!val) return true;
    const candidate = /^https?:\/\//i.test(val) ? val : `https://${val}`;
    try {
      const parsed = new URL(candidate);
      return Boolean(parsed.hostname && parsed.hostname.includes("."));
    } catch {
      return false;
    }
  });

export const createResumeSchema = Yup.object({
  title: Yup.string().trim().min(2, "Title must be at least 2 characters").max(80, "Title is too long").required("Resume title is required"),
  targetRole: Yup.string().trim().max(80, "Target role is too long"),
  templateId: Yup.string().required("Select a template"),
  startWithSample: Yup.boolean(),
});

export const renameResumeSchema = Yup.object({
  title: Yup.string().trim().min(2, "Title must be at least 2 characters").max(80, "Title is too long").required("Title is required"),
});

export const personalInfoSchema = Yup.object({
  fullName: Yup.string().trim().min(2, "Enter your full name").max(80, "Name is too long").required("Full name is required"),
  title: Yup.string().trim().max(100, "Professional title is too long"),
  email: Yup.string().trim().email("Enter a valid email address").required("Email is required"),
  phone: Yup.string().trim().max(32, "Phone number is too long"),
  location: Yup.string().trim().max(80, "Location is too long"),
  website: optionalUrl,
  linkedin: Yup.string().trim().max(140, "Link is too long"),
  github: Yup.string().trim().max(140, "Link is too long"),
  portfolio: Yup.string().trim().max(140, "Link is too long"),
  photoUrl: Yup.string().trim(),
});

export const summarySchema = Yup.object({
  summary: Yup.string().max(1200, "Keep summary under 1200 characters for readability"),
});

export const experienceListSchema = Yup.object({
  items: Yup.array().of(
    Yup.object({
      company: Yup.string().trim().required("Company name is required"),
      jobTitle: Yup.string().trim().required("Job title is required"),
      employmentType: Yup.string().trim(),
      location: Yup.string().trim(),
      startDate: Yup.string().required("Start date is required"),
      endDate: Yup.string().when("currentlyWorking", {
        is: false,
        then: (schema) => schema,
        otherwise: (schema) => schema.notRequired(),
      }),
      currentlyWorking: Yup.boolean(),
      responsibilities: Yup.string().max(3000, "Description is too long"),
      achievements: Yup.string().max(2500, "Description is too long"),
    })
  ),
});

export const educationListSchema = Yup.object({
  items: Yup.array().of(
    Yup.object({
      institution: Yup.string().trim().required("Institution is required"),
      degree: Yup.string().trim().required("Degree is required"),
      fieldOfStudy: Yup.string().trim(),
      startDate: Yup.string(),
      endDate: Yup.string(),
      grade: Yup.string().trim(),
      description: Yup.string().max(1000, "Description is too long"),
    })
  ),
});

export const skillsListSchema = Yup.object({
  items: Yup.array().of(
    Yup.object({
      name: Yup.string().trim().required("Skill name is required"),
      category: Yup.string().trim().max(40, "Category too long"),
      proficiency: Yup.string(),
    })
  ),
});

export const projectsListSchema = Yup.object({
  items: Yup.array().of(
    Yup.object({
      name: Yup.string().trim().required("Project name is required"),
      description: Yup.string().max(1500, "Description is too long"),
      technologies: Yup.string().trim(),
      projectUrl: optionalUrl,
      githubUrl: optionalUrl,
      startDate: Yup.string(),
      endDate: Yup.string(),
    })
  ),
});

export const certificationsListSchema = Yup.object({
  items: Yup.array().of(
    Yup.object({
      name: Yup.string().trim().required("Certification name is required"),
      issuer: Yup.string().trim(),
      date: Yup.string(),
      credentialId: Yup.string().trim(),
      url: optionalUrl,
    })
  ),
});

export const achievementsListSchema = Yup.object({
  items: Yup.array().of(
    Yup.object({
      title: Yup.string().trim().required("Achievement title is required"),
      issuer: Yup.string().trim(),
      date: Yup.string(),
      description: Yup.string().max(800, "Description is too long"),
    })
  ),
});

export const languagesListSchema = Yup.object({
  items: Yup.array().of(
    Yup.object({
      name: Yup.string().trim().required("Language is required"),
      proficiency: Yup.string(),
    })
  ),
});

export const interestsListSchema = Yup.object({
  items: Yup.array().of(
    Yup.object({
      name: Yup.string().trim().required("Interest is required"),
    })
  ),
});

export const publicationsListSchema = Yup.object({
  items: Yup.array().of(
    Yup.object({
      title: Yup.string().trim().required("Publication title is required"),
      publisher: Yup.string().trim(),
      date: Yup.string(),
      url: optionalUrl,
      description: Yup.string().max(800, "Description is too long"),
    })
  ),
});

export const volunteerListSchema = Yup.object({
  items: Yup.array().of(
    Yup.object({
      organization: Yup.string().trim().required("Organization is required"),
      role: Yup.string().trim().required("Role is required"),
      startDate: Yup.string(),
      endDate: Yup.string(),
      currentlyWorking: Yup.boolean(),
      description: Yup.string().max(1000, "Description is too long"),
    })
  ),
});

export const customSectionListSchema = Yup.object({
  title: Yup.string().trim().required("Section title is required"),
  items: Yup.array().of(
    Yup.object({
      title: Yup.string().trim().required("Entry title is required"),
      subtitle: Yup.string().trim(),
      date: Yup.string(),
      description: Yup.string().max(1200, "Description is too long"),
    })
  ),
});

export const coverLetterSchema = Yup.object({
  title: Yup.string().trim().required("Title is required"),
  senderName: Yup.string().trim().required("Your name is required"),
  senderTitle: Yup.string().trim(),
  senderEmail: Yup.string().trim().email("Enter a valid email").required("Your email is required"),
  senderPhone: Yup.string().trim(),
  senderLocation: Yup.string().trim(),
  date: Yup.string().required("Date is required"),
  recipientName: Yup.string().trim(),
  recipientTitle: Yup.string().trim(),
  companyName: Yup.string().trim().required("Company name is required"),
  companyAddress: Yup.string().trim(),
  jobTitle: Yup.string().trim().required("Job title is required"),
  salutation: Yup.string().trim(),
  body: Yup.string().trim().min(20, "Write at least a brief paragraph").required("Letter content is required"),
  closing: Yup.string().trim(),
});

export const settingsSchema = Yup.object({
  userName: Yup.string().trim().min(2, "Enter your name").required("Display name is required"),
  userEmail: Yup.string().trim().email("Enter a valid email").required("Email is required"),
  defaultPageSize: Yup.string().oneOf(["A4", "LETTER"]).required(),
  defaultTemplateId: Yup.string().required(),
  autoSaveEnabled: Yup.boolean(),
  autoSaveIntervalSec: Yup.number().min(2).max(60),
  apiBaseUrl: Yup.string().trim(),
  aiEndpoint: Yup.string().trim(),
});

export const aiPromptSchema = Yup.object({
  task: Yup.string().required("Select an improvement goal"),
  content: Yup.string().trim().min(10, "Enter at least 10 characters of text to review").required("Content is required"),
  targetRole: Yup.string().trim(),
  tone: Yup.string().required("Select a tone"),
});

export const atsEvaluationSchema = Yup.object({
  sourceMode: Yup.string().oneOf(["saved", "file", "paste"]).required(),
  selectedResumeId: Yup.string().when("sourceMode", {
    is: "saved",
    then: (s) => s.required("Select a resume to evaluate"),
    otherwise: (s) => s.notRequired(),
  }),
  pastedText: Yup.string().when("sourceMode", {
    is: "paste",
    then: (s) => s.trim().min(40, "Paste at least 40 characters of resume content").required("Resume text is required"),
    otherwise: (s) => s.notRequired(),
  }),
  targetRole: Yup.string().trim().max(160, "Keep target role under 160 characters"),
  experienceLevel: Yup.string().trim(),
  jobDescription: Yup.string().trim().max(15000, "Job description is too long (max 15,000 chars)"),
});
