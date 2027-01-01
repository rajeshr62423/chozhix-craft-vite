import { ATSProfessionalConfig } from "./ATSProfessional";
import { MinimalCleanConfig } from "./MinimalClean";
import { ModernTwoColumnConfig } from "./ModernTwoColumn";
import { ExecutiveConfig } from "./Executive";
import { DeveloperPortfolioConfig } from "./DeveloperPortfolio";
import { CorporateProfessionalConfig } from "./CorporateProfessional";
import { SimpleATSConfig } from "./SimpleATS";
import { ElegantMinimalConfig } from "./ElegantMinimal";
import { TimelineModernConfig } from "./TimelineModern";
import { ModernDarkSidebarConfig } from "./ModernDarkSidebar";
import { ProfessionalGridConfig } from "./ProfessionalGrid";
import { SeniorLeadershipConfig } from "./SeniorLeadership";
import { BusinessConsultantConfig } from "./BusinessConsultant";
import { SoftwareEngineerConfig } from "./SoftwareEngineer";
import { DataScientistConfig } from "./DataScientist";
import { CloudDevOpsConfig } from "./CloudDevOps";
import { GraduateStarterConfig } from "./GraduateStarter";
import { CampusPlacementConfig } from "./CampusPlacement";
import { EditorialCreativeConfig } from "./EditorialCreative";
import { UIUXDesignerConfig } from "./UIUXDesigner";
import { AcademicCVConfig } from "./AcademicCV";
import { FinanceBankingConfig } from "./FinanceBanking";
import { ClassicCorporateConfig } from "./ClassicCorporate";
import { ModernMinimalConfig } from "./ModernMinimal";
import { DirectorProfileConfig } from "./DirectorProfile";
import { FullStackDeveloperConfig } from "./FullStackDeveloper";
import { CybersecurityProConfig } from "./CybersecurityPro";
import { InternshipResumeConfig } from "./InternshipResume";
import { GraphicDesignerConfig } from "./GraphicDesigner";
import { ResearchScientistConfig } from "./ResearchScientist";
import { ProjectManagerConfig } from "./ProjectManager";
import { HealthcareClinicalConfig } from "./HealthcareClinical";

export const TEMPLATE_CONFIG_MAP = {
  "ats-professional": ATSProfessionalConfig,
  "simple-ats": SimpleATSConfig,
  "classic-corporate": ClassicCorporateConfig,
  "minimal-clean": MinimalCleanConfig,
  "modern-minimal": ModernMinimalConfig,
  "elegant-minimal": ElegantMinimalConfig,
  "modern-two-column": ModernTwoColumnConfig,
  "timeline-modern": TimelineModernConfig,
  "modern-sidebar-dark": ModernDarkSidebarConfig,
  "professional-grid": ProfessionalGridConfig,
  executive: ExecutiveConfig,
  "senior-leadership": SeniorLeadershipConfig,
  "director-profile": DirectorProfileConfig,
  "strategy-consultant": BusinessConsultantConfig,
  "developer-portfolio": DeveloperPortfolioConfig,
  "software-engineer": SoftwareEngineerConfig,
  "fullstack-developer": FullStackDeveloperConfig,
  "data-scientist": DataScientistConfig,
  "cloud-devops": CloudDevOpsConfig,
  "cybersecurity-pro": CybersecurityProConfig,
  "graduate-starter": GraduateStarterConfig,
  "campus-placement": CampusPlacementConfig,
  "internship-resume": InternshipResumeConfig,
  "editorial-creative": EditorialCreativeConfig,
  "graphic-designer": GraphicDesignerConfig,
  "uiux-designer": UIUXDesignerConfig,
  "academic-cv": AcademicCVConfig,
  "research-scientist": ResearchScientistConfig,
  "corporate-professional": CorporateProfessionalConfig,
  "finance-banking": FinanceBankingConfig,
  "project-manager": ProjectManagerConfig,
  "healthcare-clinical": HealthcareClinicalConfig,
};

export function getTemplateConfig(templateId) {
  return TEMPLATE_CONFIG_MAP[templateId] || ATSProfessionalConfig;
}
