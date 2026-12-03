import type {
  ApplicationStatus,
  AssessmentResult,
  CareerRoadmap,
  PortfolioProject,
  ProfessionalIdentity,
  ProjectIdea,
  SkillLevel,
  StudentWorkspace,
} from '../types/career';

let inMemoryToken: string | null = null;

export function setAuthToken(token: string | null): void {
  inMemoryToken = token;
}

export function getAuthToken(): string | null {
  return inMemoryToken;
}

export function safeHref(url?: string): string | undefined {
  if (!url) return undefined;
  try {
    const parsed = new URL(url);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return undefined;
  } catch {
    return undefined;
  }
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const headers = new Headers(options.headers || {});
  if (!headers.has('Content-Type') && options.body) {
    headers.set('Content-Type', 'application/json');
  }
  if (inMemoryToken) {
    headers.set('Authorization', `Bearer ${inMemoryToken}`);
  }

  const res = await fetch(path, {
    ...options,
    headers,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const msg =
      typeof data?.error === 'string' && data.error
        ? data.error
        : `Request failed (${res.status})`;
    throw new Error(msg);
  }
  return data as T;
}

export const api = {
  signup(name: string, email: string, password: string) {
    return request<{ token: string; workspace: StudentWorkspace }>('/api/auth/signup', {
      method: 'POST',
      body: JSON.stringify({ name, email, password }),
    });
  },

  login(email: string, password: string) {
    return request<{ token: string; workspace: StudentWorkspace }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
  },

  demoLogin() {
    return request<{ token: string; workspace: StudentWorkspace }>('/api/auth/demo', {
      method: 'POST',
    });
  },

  getWorkspace() {
    return request<{ workspace: StudentWorkspace }>('/api/workspace');
  },

  completeOnboarding(payload: {
    education: {
      degree: string;
      major: string;
      university: string;
      graduationYear: string;
      gpa: string;
    };
    careerGoal: string;
    skillLevel: SkillLevel;
    interests: string[];
    skills: string[];
    weeklyHoursGoal: number;
  }) {
    return request<{ workspace: StudentWorkspace }>('/api/onboarding', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  setCareerGoal(careerGoal: string) {
    return request<{ workspace: StudentWorkspace }>('/api/profile/goal', {
      method: 'POST',
      body: JSON.stringify({ careerGoal }),
    });
  },

  updateSkill(name: string, level: number, category = 'Technical') {
    return request<{ workspace: StudentWorkspace }>('/api/profile/skills', {
      method: 'POST',
      body: JSON.stringify({ name, level, category }),
    });
  },

  logWeeklyHours(hours: number, modulesCompleted = 0) {
    return request<{ workspace: StudentWorkspace }>('/api/logs/weekly', {
      method: 'POST',
      body: JSON.stringify({ hours, modulesCompleted }),
    });
  },

  toggleMilestone(milestoneId: string) {
    return request<{ workspace: StudentWorkspace }>('/api/roadmap/toggle', {
      method: 'POST',
      body: JSON.stringify({ milestoneId }),
    });
  },

  toggleCourse(courseId: string) {
    return request<{ workspace: StudentWorkspace }>('/api/courses/toggle', {
      method: 'POST',
      body: JSON.stringify({ courseId }),
    });
  },

  addProject(payload: {
    title: string;
    description: string;
    difficulty: SkillLevel;
    techStack: string[];
    repoUrl?: string;
    liveUrl?: string;
    status: 'Completed' | 'In Progress';
    resumeBullets?: string[];
    linkedinSummary?: string;
  }) {
    return request<{ workspace: StudentWorkspace; project: PortfolioProject }>('/api/projects', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  updateProject(
    id: string,
    payload: Partial<Pick<PortfolioProject, 'status' | 'resumeBullets' | 'linkedinSummary'>>
  ) {
    return request<{ workspace: StudentWorkspace }>(`/api/projects/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  },

  deleteProject(id: string) {
    return request<{ workspace: StudentWorkspace }>(`/api/projects/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
  },

  toggleOpportunity(opportunityId: string) {
    return request<{ workspace: StudentWorkspace }>('/api/opportunities/toggle', {
      method: 'POST',
      body: JSON.stringify({ opportunityId }),
    });
  },

  upsertApplication(payload: {
    jobId: string;
    title: string;
    company: string;
    status: ApplicationStatus;
    notes?: string;
  }) {
    return request<{ workspace: StudentWorkspace }>('/api/jobs/apply', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  deleteApplication(id: string) {
    return request<{ workspace: StudentWorkspace }>(`/api/jobs/apply/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
  },

  saveIdentity(identity: ProfessionalIdentity) {
    return request<{ workspace: StudentWorkspace }>('/api/identity', {
      method: 'PUT',
      body: JSON.stringify(identity),
    });
  },

  runDiscoveryQuiz(answers: Record<string, string>) {
    return request<{ workspace: StudentWorkspace; result: AssessmentResult }>('/api/ai/discover', {
      method: 'POST',
      body: JSON.stringify({ answers }),
    });
  },

  regenerateRoadmap(focusNotes?: string) {
    return request<{ workspace: StudentWorkspace; roadmap?: CareerRoadmap }>('/api/ai/roadmap', {
      method: 'POST',
      body: JSON.stringify({ focusNotes }),
    });
  },

  solveDoubt(topic: string, question: string) {
    return request<{ answer: string }>('/api/ai/doubt-solver', {
      method: 'POST',
      body: JSON.stringify({ topic, question }),
    });
  },

  generateProjectCopy(payload: {
    projectId?: string;
    title: string;
    description: string;
    techStack: string[];
  }) {
    return request<{
      copy: { resumeBullets: string[]; linkedinSummary: string };
      workspace?: StudentWorkspace;
    }>('/api/ai/project-copy', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  generateProjectIdeas() {
    return request<{ workspace: StudentWorkspace; ideas: ProjectIdea[] }>(
      '/api/ai/project-ideas',
      {
        method: 'POST',
      }
    );
  },

  generateIdentityCopy() {
    return request<{ workspace: StudentWorkspace }>('/api/ai/identity', {
      method: 'POST',
    });
  },

  generateInterviewPrep(payload: {
    roleTitle: string;
    companyName: string;
    requiredSkills: string[];
  }) {
    return request<{
      prep: {
        technicalQuestions: { question: string; focusArea: string; hint: string }[];
        hrQuestions: { question: string; whatInterviewersLookFor: string }[];
        resumeFeedback: string[];
      };
    }>('/api/ai/interview-prep', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  evaluateInterviewAnswer(question: string, answer: string) {
    return request<{
      evaluation: { strengths: string; improvements: string; revisedSample: string };
    }>('/api/ai/interview-evaluate', {
      method: 'POST',
      body: JSON.stringify({ question, answer }),
    });
  },

  sendAgentMessage(message: string) {
    return request<{ workspace: StudentWorkspace }>('/api/ai/agent', {
      method: 'POST',
      body: JSON.stringify({ message }),
    });
  },

  resetAgentHistory() {
    return request<{ workspace: StudentWorkspace }>('/api/ai/agent/history', {
      method: 'DELETE',
    });
  },
};
