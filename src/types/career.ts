export type AppPage =
  | 'landing'
  | 'auth'
  | 'onboarding'
  | 'dashboard'
  | 'discover'
  | 'roadmap'
  | 'learning'
  | 'projects'
  | 'opportunities'
  | 'profile'
  | 'jobs'
  | 'agent';

export type SkillLevel = 'Beginner' | 'Intermediate' | 'Advanced';

export type ApplicationStatus = 'Saved' | 'Applied' | 'Interviewing' | 'Offer' | 'Rejected';

export interface UserAccount {
  id: string;
  name: string;
  email: string;
  isDemo?: boolean;
  createdAt: string;
}

export interface EducationInfo {
  degree: string;
  major: string;
  university: string;
  graduationYear: string;
  gpa: string;
}

export interface StudentSkill {
  name: string;
  level: number; // 0 to 100
  category: string;
  requiredForGoal?: boolean;
}

export interface WeeklyLog {
  weekLabel: string;
  hours: number;
  modulesCompleted: number;
}

export interface CareerPathRecommendation {
  title: string;
  matchPercent: number;
  summary: string;
  requiredSkills: string[];
  futureOutlook: string;
  firstStep: string;
}

export interface AssessmentResult {
  completedAt: string;
  answers: Record<string, string>;
  summary: string;
  recommendedPaths: CareerPathRecommendation[];
}

export interface RoadmapMilestone {
  id: string;
  title: string;
  description: string;
  cadence: 'Weekly' | 'Monthly';
  timeframe: string;
  skills: string[];
  completed: boolean;
}

export interface RoadmapStage {
  stage: 'Beginner' | 'Intermediate' | 'Advanced';
  focus: string;
  milestones: RoadmapMilestone[];
}

export interface CareerRoadmap {
  goal: string;
  generatedAt: string;
  nextRecommendedAction: string;
  stages: RoadmapStage[];
}

export interface CourseResource {
  id: string;
  title: string;
  provider: string;
  url: string;
  skill: string;
  difficulty: SkillLevel;
  duration: string;
  format: 'Course' | 'Tutorial' | 'Certification' | 'Documentation';
  description: string;
  relevantGoals: string[];
  completed?: boolean;
}

export interface ProjectIdea {
  id: string;
  title: string;
  description: string;
  difficulty: SkillLevel;
  techStack: string[];
  estimatedTime: string;
  relevantGoals: string[];
}

export interface PortfolioProject {
  id: string;
  title: string;
  description: string;
  difficulty: SkillLevel;
  techStack: string[];
  repoUrl?: string;
  liveUrl?: string;
  completedAt: string;
  resumeBullets: string[];
  linkedinSummary: string;
  status: 'In Progress' | 'Completed';
}

export interface OpportunityItem {
  id: string;
  title: string;
  organization: string;
  category: 'Internship' | 'Hackathon' | 'Competition' | 'Workshop';
  deadline: string;
  eligibility: string;
  requiredSkills: string[];
  applyUrl: string;
  location: string;
  relevantGoals: string[];
  isDemoListing?: boolean;
  description: string;
}

export interface JobListing {
  id: string;
  title: string;
  company: string;
  type: 'Internship' | 'Entry-Level';
  location: string;
  compensation: string;
  deadline: string;
  requiredSkills: string[];
  applyUrl: string;
  isDemoListing: boolean;
  description: string;
  relevantGoals: string[];
}

export interface JobApplication {
  id: string;
  jobId: string;
  title: string;
  company: string;
  status: ApplicationStatus;
  appliedAt: string;
  notes: string;
}

export interface ResumeExperience {
  id: string;
  role: string;
  organization: string;
  period: string;
  highlights: string[];
}

export interface ProfessionalIdentity {
  headline: string;
  bio: string;
  resumeSummary: string;
  linkedinUrl: string;
  githubUrl: string;
  portfolioSlug: string;
  achievements: string[];
  linkedinSuggestions: string[];
  experiences: ResumeExperience[];
}

export interface AgentActionLink {
  label: string;
  targetPage: AppPage;
}

export interface AgentMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  linkedActions?: AgentActionLink[];
}

export interface ReadinessBreakdown {
  overall: number;
  skillsScore: number;
  roadmapScore: number;
  projectsScore: number;
  learningScore: number;
  profileScore: number;
  missingSkills: string[];
}

export interface StudentWorkspace {
  user: UserAccount;
  onboardingCompleted: boolean;
  education: EducationInfo;
  careerGoal: string;
  skillLevel: SkillLevel;
  interests: string[];
  weeklyHoursGoal: number;
  skills: StudentSkill[];
  weeklyLogs: WeeklyLog[];
  assessmentResult: AssessmentResult | null;
  roadmap: CareerRoadmap;
  completedCourseIds: string[];
  projects: PortfolioProject[];
  aiSuggestedProjects: ProjectIdea[];
  savedOpportunityIds: string[];
  applications: JobApplication[];
  identity: ProfessionalIdentity;
  agentHistory: AgentMessage[];
  readiness: ReadinessBreakdown;
}
