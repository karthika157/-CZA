import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import { hashPassword } from './auth';
import {
  cloneStagesForGoal,
  refreshWorkspaceMetrics,
  syncWorkspaceToGoal,
} from './ecosystem';
import { PROJECT_IDEA_CATALOG } from '../src/data/careerCatalog';
import type { StudentWorkspace, UserAccount } from '../src/types/career';

interface StoredUserRecord {
  account: UserAccount;
  passwordHash: string;
}

interface DatabaseSchema {
  users: Record<string, StoredUserRecord>;
  workspaces: Record<string, StudentWorkspace>;
}

const DATA_DIR = path.resolve(process.cwd(), '.data');
const DB_FILE = path.join(DATA_DIR, 'careeros-db.json');

let memoryDb: DatabaseSchema | null = null;
let writeQueue: Promise<void> = Promise.resolve();

async function ensureSeeded(): Promise<DatabaseSchema> {
  if (memoryDb) return memoryDb;

  await fs.mkdir(DATA_DIR, { recursive: true });
  try {
    const raw = await fs.readFile(DB_FILE, 'utf8');
    const parsed = JSON.parse(raw) as DatabaseSchema;
    if (parsed && parsed.users && parsed.workspaces) {
      memoryDb = parsed;
      return memoryDb;
    }
  } catch {
    // Initialize fresh DB below
  }

  const demoUserId = 'demo-student-alex';
  const demoAccount: UserAccount = {
    id: demoUserId,
    name: 'Alex Rivera',
    email: 'alex.rivera@careeros.edu',
    isDemo: true,
    createdAt: '2026-09-01T10:00:00.000Z',
  };
  const demoPasswordHash = await hashPassword('CareerOSDemo!2026');

  const baseDemoWorkspace: StudentWorkspace = {
    user: demoAccount,
    onboardingCompleted: true,
    education: {
      degree: 'B.S. in Computer Science',
      major: 'Computer Science & Applied Math',
      university: 'Pacific State University',
      graduationYear: '2027',
      gpa: '3.78',
    },
    careerGoal: 'Artificial Intelligence Engineer',
    skillLevel: 'Intermediate',
    interests: ['Large Language Models', 'Retrieval Systems', 'Backend APIs', 'Open Source'],
    weeklyHoursGoal: 12,
    skills: [
      { name: 'Python', level: 82, category: 'Programming', requiredForGoal: true },
      { name: 'PyTorch', level: 55, category: 'Deep Learning', requiredForGoal: true },
      { name: 'Linear Algebra & Probability', level: 68, category: 'Foundations', requiredForGoal: true },
      { name: 'LLM Prompting & RAG', level: 74, category: 'Applied AI', requiredForGoal: true },
      { name: 'Scikit-Learn', level: 70, category: 'Machine Learning', requiredForGoal: true },
      { name: 'FastAPI & Model Serving', level: 48, category: 'Deployment', requiredForGoal: true },
      { name: 'SQL & Vector Databases', level: 62, category: 'Data', requiredForGoal: true },
      { name: 'Git & Docker', level: 52, category: 'Engineering', requiredForGoal: true },
    ],
    weeklyLogs: [
      { weekLabel: 'Wk 1', hours: 8, modulesCompleted: 2 },
      { weekLabel: 'Wk 2', hours: 11, modulesCompleted: 3 },
      { weekLabel: 'Wk 3', hours: 9, modulesCompleted: 2 },
      { weekLabel: 'Wk 4', hours: 13, modulesCompleted: 4 },
      { weekLabel: 'Wk 5', hours: 10, modulesCompleted: 3 },
      { weekLabel: 'Current', hours: 7, modulesCompleted: 2 },
    ],
    assessmentResult: {
      completedAt: '2026-10-12T14:20:00.000Z',
      answers: {
        enjoyment: 'Building intelligent systems and experimenting with models',
        problemStyle: 'Analytical debugging and empirical evaluation',
        workFocus: 'Applied AI pipelines & backend APIs',
      },
      summary:
        'Strong affinity for Python systems, quantitative modeling, and building practical AI products that ship to real users.',
      recommendedPaths: [
        {
          title: 'Artificial Intelligence Engineer',
          matchPercent: 94,
          summary: 'Combine Python, PyTorch, and retrieval architectures to ship reliable AI applications.',
          requiredSkills: ['Python', 'PyTorch', 'LLM Prompting & RAG', 'FastAPI & Model Serving'],
          futureOutlook: 'Rapid internship and new-grad hiring across AI labs and product engineering teams.',
          firstStep: 'Complete your PyTorch neural network project and containerize the inference endpoint.',
        },
        {
          title: 'Data Scientist',
          matchPercent: 84,
          summary: 'Apply statistical experimentation, SQL analytics, and predictive modeling to product metrics.',
          requiredSkills: ['Python', 'SQL Analytics', 'Statistics & A/B Testing', 'Scikit-Learn'],
          futureOutlook: 'Steady demand in marketplace, fintech, and product analytics teams.',
          firstStep: 'Practice cohort SQL analysis and A/B test evaluation.',
        },
        {
          title: 'Full-Stack Software Engineer',
          matchPercent: 78,
          summary: 'Build end-to-end web products with TypeScript, React, APIs, and relational databases.',
          requiredSkills: ['TypeScript', 'React & State Architecture', 'Node.js & Express', 'PostgreSQL & Schema Design'],
          futureOutlook: 'High baseline demand across software companies of every stage.',
          firstStep: 'Ship a full-stack TypeScript web project with automated tests.',
        },
      ],
    },
    roadmap: {
      goal: 'Artificial Intelligence Engineer',
      generatedAt: '2026-10-12T14:25:00.000Z',
      nextRecommendedAction: '',
      stages: cloneStagesForGoal('Artificial Intelligence Engineer').map((stage) => {
        if (stage.stage === 'Beginner') {
          return {
            ...stage,
            milestones: stage.milestones.map((m) => ({ ...m, completed: true })),
          };
        }
        if (stage.stage === 'Intermediate') {
          return {
            ...stage,
            milestones: stage.milestones.map((m, idx) =>
              idx === 0 ? { ...m, completed: true } : m
            ),
          };
        }
        return stage;
      }),
    },
    completedCourseIds: ['course-cs50p', 'course-ml-spec', 'course-dlai-rag'],
    projects: [
      {
        id: 'demo-proj-1',
        title: 'Syllabus & Lecture Note RAG Assistant',
        description:
          'Built a semantic search and citation-grounded Q&A assistant over university CS lecture PDFs using chunked embeddings and FastAPI.',
        difficulty: 'Intermediate',
        techStack: ['Python', 'FastAPI', 'Vector DB', 'Scikit-Learn'],
        repoUrl: 'https://github.com/example/lecture-rag',
        completedAt: '2026-10-28',
        status: 'Completed',
        resumeBullets: [
          'Engineered a retrieval-augmented Q&A service indexing 420+ pages of CS course PDFs with sub-900ms median response latency.',
          'Implemented source-citation verification and chunk overlap tuning, improving answer grounding accuracy across 60 evaluation queries.',
        ],
        linkedinSummary:
          'Designed and shipped a citation-grounded Lecture Note RAG Assistant in Python & FastAPI to help students query technical course material quickly.',
      },
      {
        id: 'demo-proj-2',
        title: 'Student Course Load & GPA Predictor',
        description:
          'Trained gradient-boosted regression models on anonymized academic scheduling features with interactive SHAP explanations.',
        difficulty: 'Beginner',
        techStack: ['Python', 'Pandas', 'Scikit-Learn'],
        completedAt: '2026-09-19',
        status: 'Completed',
        resumeBullets: [
          'Trained and cross-validated Scikit-Learn ensemble models on 2,400+ historical course enrollment records (R² = 0.84).',
        ],
        linkedinSummary:
          'Built an interpretable Scikit-Learn workload estimation tool to help undergraduates balance technical semester schedules.',
      },
    ],
    aiSuggestedProjects: PROJECT_IDEA_CATALOG.filter((p) =>
      p.relevantGoals.includes('Artificial Intelligence Engineer')
    ),
    savedOpportunityIds: ['opp-gsoc', 'opp-mlh', 'opp-demo-ai-intern'],
    applications: [
      {
        id: 'app-demo-1',
        jobId: 'job-ai-intern',
        title: 'AI Engineering Intern — Applied LLM Systems',
        company: 'Northstar AI (Demo)',
        status: 'Interviewing',
        appliedAt: '2026-11-18',
        notes: 'Completed initial screening; preparing RAG evaluation and FastAPI system design examples.',
      },
      {
        id: 'app-demo-2',
        jobId: 'job-ml-grad',
        title: 'Junior Machine Learning Engineer (New Grad)',
        company: 'SignalPath Analytics (Demo)',
        status: 'Saved',
        appliedAt: '2026-11-26',
        notes: 'Need to strengthen Docker & PyTorch production deployment bullet points before applying.',
      },
    ],
    identity: {
      headline: 'CS Junior · Aspiring AI Engineer | Python, PyTorch & RAG Systems',
      bio: 'Computer Science undergraduate passionate about building reliable, evaluation-driven AI systems. Experienced in Python, Scikit-Learn, FastAPI, and retrieval-augmented generation workflows.',
      resumeSummary:
        'Junior Computer Science student targeting Applied AI Engineering internships. Built citation-grounded RAG pipelines and reproducible Scikit-Learn evaluation workflows.',
      linkedinUrl: 'https://www.linkedin.com',
      githubUrl: 'https://github.com',
      portfolioSlug: 'alex-rivera-ai',
      achievements: [
        'Dean’s Honors List (Fall 2025 & Spring 2026)',
        'Top 10 Finalist — Campus Applied AI Hackathon',
        'Completed Machine Learning Specialization (DeepLearning.AI)',
      ],
      linkedinSuggestions: [
        'Pin your Syllabus RAG Assistant repository with architecture diagram and evaluation metrics in the Featured section.',
        'Include FastAPI and Docker keywords in your Experience section to improve recruiter search visibility.',
      ],
      experiences: [
        {
          id: 'exp-1',
          role: 'Undergraduate Research Assistant — Applied NLP Lab',
          organization: 'Pacific State University',
          period: 'May 2026 – Present',
          highlights: [
            'Curated a 1,200-sample benchmark dataset for evaluating domain-specific retrieval precision.',
            'Automated Python preprocessing scripts reducing data cleaning runtime by 45%.',
          ],
        },
      ],
    },
    agentHistory: [
      {
        id: 'msg-welcome',
        role: 'assistant',
        content:
          'Welcome back, Alex. Your AI Engineering readiness is climbing steadily—your Python and RAG fundamentals are strong, and your main leverage points right now are FastAPI & Model Serving (48%) and Git & Docker (52%). Completing your Intermediate RAG milestone and practicing technical system design for Northstar AI will give you the fastest boost.',
        timestamp: '2026-12-02T09:00:00.000Z',
        linkedActions: [
          { label: 'Continue Intermediate Roadmap', targetPage: 'roadmap' },
          { label: 'Practice AI Mock Interview', targetPage: 'jobs' },
        ],
      },
    ],
    readiness: {
      overall: 0,
      skillsScore: 0,
      roadmapScore: 0,
      projectsScore: 0,
      learningScore: 0,
      profileScore: 0,
      missingSkills: [],
    },
  };

  const finalizedDemo = refreshWorkspaceMetrics(baseDemoWorkspace);

  memoryDb = {
    users: {
      [demoUserId]: {
        account: demoAccount,
        passwordHash: demoPasswordHash,
      },
    },
    workspaces: {
      [demoUserId]: finalizedDemo,
    },
  };

  await persistDb(memoryDb);
  return memoryDb;
}

async function persistDb(db: DatabaseSchema): Promise<void> {
  writeQueue = writeQueue.then(async () => {
    await fs.mkdir(DATA_DIR, { recursive: true });
    const tmpPath = `${DB_FILE}.tmp`;
    await fs.writeFile(tmpPath, JSON.stringify(db, null, 2), 'utf8');
    await fs.rename(tmpPath, DB_FILE);
  });
  await writeQueue;
}

export function createInitialWorkspace(user: UserAccount): StudentWorkspace {
  const initialGoal = 'Artificial Intelligence Engineer';
  const base: StudentWorkspace = {
    user,
    onboardingCompleted: false,
    education: {
      degree: 'B.S. in Computer Science',
      major: '',
      university: '',
      graduationYear: '2027',
      gpa: '',
    },
    careerGoal: initialGoal,
    skillLevel: 'Beginner',
    interests: [],
    weeklyHoursGoal: 8,
    skills: [],
    weeklyLogs: [
      { weekLabel: 'Wk 1', hours: 0, modulesCompleted: 0 },
      { weekLabel: 'Wk 2', hours: 0, modulesCompleted: 0 },
      { weekLabel: 'Wk 3', hours: 0, modulesCompleted: 0 },
      { weekLabel: 'Wk 4', hours: 0, modulesCompleted: 0 },
      { weekLabel: 'Current', hours: 0, modulesCompleted: 0 },
    ],
    assessmentResult: null,
    roadmap: {
      goal: initialGoal,
      generatedAt: new Date().toISOString(),
      nextRecommendedAction: '',
      stages: cloneStagesForGoal(initialGoal),
    },
    completedCourseIds: [],
    projects: [],
    aiSuggestedProjects: [],
    savedOpportunityIds: [],
    applications: [],
    identity: {
      headline: `${user.name} · Aspiring ${initialGoal}`,
      bio: '',
      resumeSummary: '',
      linkedinUrl: '',
      githubUrl: '',
      portfolioSlug: user.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'student',
      achievements: [],
      linkedinSuggestions: [],
      experiences: [],
    },
    agentHistory: [
      {
        id: crypto.randomUUID(),
        role: 'assistant',
        content: `Hi ${user.name}! Once you finish onboarding, I will tailor your skill gaps, learning roadmap, projects, opportunities, and interview prep around your exact career goal.`,
        timestamp: new Date().toISOString(),
        linkedActions: [{ label: 'Open Career Discovery', targetPage: 'discover' }],
      },
    ],
    readiness: {
      overall: 0,
      skillsScore: 0,
      roadmapScore: 0,
      projectsScore: 0,
      learningScore: 0,
      profileScore: 0,
      missingSkills: [],
    },
  };
  return syncWorkspaceToGoal(base, initialGoal, false);
}

export async function findUserByEmail(email: string): Promise<StoredUserRecord | null> {
  const db = await ensureSeeded();
  const normalized = email.trim().toLowerCase();
  for (const record of Object.values(db.users)) {
    if (record.account.email.toLowerCase() === normalized) {
      return record;
    }
  }
  return null;
}

export async function createUserAccount(
  name: string,
  email: string,
  passwordHash: string
): Promise<StudentWorkspace> {
  const db = await ensureSeeded();
  const id = `stu-${crypto.randomUUID()}`;
  const account: UserAccount = {
    id,
    name: name.trim(),
    email: email.trim().toLowerCase(),
    isDemo: false,
    createdAt: new Date().toISOString(),
  };
  const workspace = createInitialWorkspace(account);
  db.users[id] = { account, passwordHash };
  db.workspaces[id] = workspace;
  await persistDb(db);
  return workspace;
}

export async function getWorkspaceByUserId(userId: string): Promise<StudentWorkspace | null> {
  const db = await ensureSeeded();
  const ws = db.workspaces[userId];
  return ws ? structuredClone(ws) : null;
}

export async function getDemoWorkspace(): Promise<StudentWorkspace> {
  const db = await ensureSeeded();
  const ws = db.workspaces['demo-student-alex'];
  return structuredClone(ws);
}

export async function saveWorkspace(workspace: StudentWorkspace): Promise<StudentWorkspace> {
  const db = await ensureSeeded();
  const finalized = refreshWorkspaceMetrics(workspace);
  db.workspaces[finalized.user.id] = finalized;
  await persistDb(db);
  return structuredClone(finalized);
}
