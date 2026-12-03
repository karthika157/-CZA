import 'dotenv/config';
import crypto from 'node:crypto';
import path from 'node:path';
import express from 'express';
import { createServer as createViteServer } from 'vite';
import {
  hashPassword,
  requireAuth,
  signSessionToken,
  verifyPassword,
  type AuthenticatedRequest,
} from './server/auth';
import {
  createUserAccount,
  findUserByEmail,
  getDemoWorkspace,
  getWorkspaceByUserId,
  saveWorkspace,
} from './server/store';
import { syncWorkspaceToGoal } from './server/ecosystem';
import {
  askCareerAgent,
  evaluateInterviewAnswer,
  generateCareerDiscovery,
  generateCustomRoadmap,
  generateIdentityAssets,
  generateInterviewPrep,
  generateProjectCopy,
  generateProjectIdeas,
  solveLearningDoubt,
} from './server/ai';
import { COURSE_CATALOG, findCareerTrack } from './src/data/careerCatalog';
import type {
  ApplicationStatus,
  PortfolioProject,
  SkillLevel,
} from './src/types/career';

function cleanStr(val: unknown, maxLen = 500): string {
  if (typeof val !== 'string') return '';
  return val.trim().slice(0, maxLen);
}

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) && email.length <= 160;
}

function sanitizeHttpUrl(val: unknown): string {
  const raw = cleanStr(val, 400);
  if (!raw) return '';
  try {
    const parsed = new URL(raw);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return '';
  } catch {
    return '';
  }
}

function handleAiError(res: express.Response, err: unknown): void {
  const message = err instanceof Error ? err.message : 'AI service error';
  console.error('AI Endpoint Error:', message);
  if (message.includes('GEMINI_API_KEY')) {
    res.status(503).json({ error: message });
    return;
  }
  if (message.includes('PERMISSION_DENIED') || message.includes('API_KEY_INVALID')) {
    res.status(403).json({
      error: 'Gemini API key was rejected. Please verify your key in Settings > Secrets.',
    });
    return;
  }
  if (message.includes('RESOURCE_EXHAUSTED') || message.includes('429')) {
    res.status(429).json({
      error: 'AI quota reached temporarily. Please wait a moment and try again.',
    });
    return;
  }
  res.status(502).json({ error: `Unable to reach AI service: ${message}` });
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  // Auth routes
  app.post('/api/auth/signup', async (req, res) => {
    try {
      const name = cleanStr(req.body?.name, 80);
      const email = cleanStr(req.body?.email, 160).toLowerCase();
      const password = typeof req.body?.password === 'string' ? req.body.password : '';

      if (name.length < 2) {
        res.status(400).json({ error: 'Please enter your full name (at least 2 characters).' });
        return;
      }
      if (!isValidEmail(email)) {
        res.status(400).json({ error: 'Please enter a valid email address.' });
        return;
      }
      if (password.length < 8 || password.length > 128) {
        res.status(400).json({ error: 'Password must be between 8 and 128 characters.' });
        return;
      }

      const existing = await findUserByEmail(email);
      if (existing) {
        res.status(409).json({ error: 'An account with this email already exists.' });
        return;
      }

      const passwordHash = await hashPassword(password);
      const workspace = await createUserAccount(name, email, passwordHash);
      const token = signSessionToken(workspace.user.id);
      res.status(201).json({ token, workspace });
    } catch (err) {
      console.error('Signup error:', err);
      res.status(500).json({ error: 'Failed to create student account.' });
    }
  });

  app.post('/api/auth/login', async (req, res) => {
    try {
      const email = cleanStr(req.body?.email, 160).toLowerCase();
      const password = typeof req.body?.password === 'string' ? req.body.password : '';

      if (!isValidEmail(email) || !password) {
        res.status(400).json({ error: 'Email and password are required.' });
        return;
      }

      const record = await findUserByEmail(email);
      if (!record) {
        res.status(401).json({ error: 'Invalid email or password.' });
        return;
      }

      const ok = await verifyPassword(password, record.passwordHash);
      if (!ok) {
        res.status(401).json({ error: 'Invalid email or password.' });
        return;
      }

      const workspace = await getWorkspaceByUserId(record.account.id);
      if (!workspace) {
        res.status(404).json({ error: 'Student workspace not found.' });
        return;
      }

      const token = signSessionToken(record.account.id);
      res.json({ token, workspace });
    } catch (err) {
      console.error('Login error:', err);
      res.status(500).json({ error: 'Unable to sign in right now.' });
    }
  });

  app.post('/api/auth/demo', async (_req, res) => {
    try {
      const workspace = await getDemoWorkspace();
      const token = signSessionToken(workspace.user.id);
      res.json({ token, workspace });
    } catch (err) {
      console.error('Demo login error:', err);
      res.status(500).json({ error: 'Unable to launch demo student workspace.' });
    }
  });

  // Workspace state
  app.get('/api/workspace', requireAuth, async (req: AuthenticatedRequest, res) => {
    const ws = await getWorkspaceByUserId(req.userId!);
    if (!ws) {
      res.status(404).json({ error: 'Workspace not found.' });
      return;
    }
    res.json({ workspace: ws });
  });

  // Onboarding
  app.post('/api/onboarding', requireAuth, async (req: AuthenticatedRequest, res) => {
    try {
      const ws = await getWorkspaceByUserId(req.userId!);
      if (!ws) {
        res.status(404).json({ error: 'Workspace not found.' });
        return;
      }

      const degree = cleanStr(req.body?.education?.degree, 80) || 'B.S.';
      const major = cleanStr(req.body?.education?.major, 80);
      const university = cleanStr(req.body?.education?.university, 100);
      const graduationYear = cleanStr(req.body?.education?.graduationYear, 10) || '2027';
      const gpa = cleanStr(req.body?.education?.gpa, 12);

      const careerGoal = cleanStr(req.body?.careerGoal, 100) || 'Artificial Intelligence Engineer';
      const rawLevel = cleanStr(req.body?.skillLevel, 20);
      const skillLevel: SkillLevel =
        rawLevel === 'Intermediate' || rawLevel === 'Advanced' ? rawLevel : 'Beginner';

      const interests = Array.isArray(req.body?.interests)
        ? req.body.interests.map((i: unknown) => cleanStr(i, 60)).filter(Boolean).slice(0, 12)
        : [];

      const initialSkillNames: string[] = Array.isArray(req.body?.skills)
        ? req.body.skills.map((s: unknown) => cleanStr(s, 60)).filter(Boolean).slice(0, 20)
        : [];

      const weeklyHoursGoal = Math.min(
        50,
        Math.max(2, Number(req.body?.weeklyHoursGoal) || 10)
      );

      const baseLevel = skillLevel === 'Advanced' ? 72 : skillLevel === 'Intermediate' ? 54 : 38;
      const track = findCareerTrack(careerGoal);

      const mergedSkills = track.coreSkills.map((core) => {
        const studentHas = initialSkillNames.some(
          (n) => n.toLowerCase() === core.name.toLowerCase()
        );
        return {
          name: core.name,
          category: core.category,
          level: studentHas ? Math.max(baseLevel, 62) : 20,
          requiredForGoal: true,
        };
      });

      for (const extra of initialSkillNames) {
        if (!mergedSkills.some((s) => s.name.toLowerCase() === extra.toLowerCase())) {
          mergedSkills.push({
            name: extra,
            category: 'Additional',
            level: baseLevel,
            requiredForGoal: false,
          });
        }
      }

      ws.onboardingCompleted = true;
      ws.education = { degree, major, university, graduationYear, gpa };
      ws.skillLevel = skillLevel;
      ws.interests = interests;
      ws.weeklyHoursGoal = weeklyHoursGoal;
      ws.skills = mergedSkills;
      ws.identity = {
        ...ws.identity,
        headline: `${ws.user.name} · Aspiring ${careerGoal}`,
        bio: `${degree}${major ? ` in ${major}` : ''} student${university ? ` at ${university}` : ''} focused on ${careerGoal}. Exploring ${interests.slice(0, 3).join(', ') || 'applied software systems'}.`,
      };

      const synced = syncWorkspaceToGoal(ws, careerGoal, false);
      synced.agentHistory = [
        {
          id: crypto.randomUUID(),
          role: 'assistant',
          content: `Your CareerOS ecosystem is now synced to ${careerGoal}. I mapped ${synced.readiness.missingSkills.length} priority skill gaps, prepared a 3-stage roadmap, and matched courses, projects, and opportunities to your ${skillLevel.toLowerCase()} level.`,
          timestamp: new Date().toISOString(),
          linkedActions: [
            { label: 'Explore My Roadmap', targetPage: 'roadmap' },
            { label: 'Browse Matched Courses', targetPage: 'learning' },
          ],
        },
      ];

      const saved = await saveWorkspace(synced);
      res.json({ workspace: saved });
    } catch (err) {
      console.error('Onboarding error:', err);
      res.status(500).json({ error: 'Failed to save onboarding profile.' });
    }
  });

  // Update Career Goal (triggers full ecosystem sync)
  app.post('/api/profile/goal', requireAuth, async (req: AuthenticatedRequest, res) => {
    const ws = await getWorkspaceByUserId(req.userId!);
    if (!ws) {
      res.status(404).json({ error: 'Workspace not found.' });
      return;
    }
    const careerGoal = cleanStr(req.body?.careerGoal, 100);
    if (!careerGoal) {
      res.status(400).json({ error: 'Career goal is required.' });
      return;
    }
    const synced = syncWorkspaceToGoal(ws, careerGoal, false);
    synced.agentHistory.push({
      id: crypto.randomUUID(),
      role: 'assistant',
      content: `I updated your active CareerOS goal to ${careerGoal} and synchronized your required skills, roadmap stages, project ideas, and opportunity matches.`,
      timestamp: new Date().toISOString(),
      linkedActions: [
        { label: 'View Updated Roadmap', targetPage: 'roadmap' },
        { label: 'Check Skill Matches', targetPage: 'jobs' },
      ],
    });
    const saved = await saveWorkspace(synced);
    res.json({ workspace: saved });
  });

  // Update or add a skill proficiency
  app.post('/api/profile/skills', requireAuth, async (req: AuthenticatedRequest, res) => {
    const ws = await getWorkspaceByUserId(req.userId!);
    if (!ws) {
      res.status(404).json({ error: 'Workspace not found.' });
      return;
    }
    const name = cleanStr(req.body?.name, 60);
    const category = cleanStr(req.body?.category, 40) || 'Technical';
    const level = Math.min(100, Math.max(0, Math.round(Number(req.body?.level) || 50)));
    if (!name) {
      res.status(400).json({ error: 'Skill name is required.' });
      return;
    }

    const idx = ws.skills.findIndex((s) => s.name.toLowerCase() === name.toLowerCase());
    if (idx >= 0) {
      ws.skills[idx].level = level;
    } else {
      ws.skills.push({ name, level, category, requiredForGoal: false });
    }

    const saved = await saveWorkspace(ws);
    res.json({ workspace: saved });
  });

  // Log weekly learning hours
  app.post('/api/logs/weekly', requireAuth, async (req: AuthenticatedRequest, res) => {
    const ws = await getWorkspaceByUserId(req.userId!);
    if (!ws) {
      res.status(404).json({ error: 'Workspace not found.' });
      return;
    }
    const hours = Math.min(40, Math.max(0.5, Number(req.body?.hours) || 1));
    const modulesCompleted = Math.min(20, Math.max(0, Math.round(Number(req.body?.modulesCompleted) || 0)));

    const lastIdx = ws.weeklyLogs.length - 1;
    if (lastIdx >= 0) {
      ws.weeklyLogs[lastIdx].hours = Math.round((ws.weeklyLogs[lastIdx].hours + hours) * 10) / 10;
      ws.weeklyLogs[lastIdx].modulesCompleted += modulesCompleted;
    } else {
      ws.weeklyLogs.push({ weekLabel: 'Current', hours, modulesCompleted });
    }
    const saved = await saveWorkspace(ws);
    res.json({ workspace: saved });
  });

  // Toggle roadmap milestone
  app.post('/api/roadmap/toggle', requireAuth, async (req: AuthenticatedRequest, res) => {
    const ws = await getWorkspaceByUserId(req.userId!);
    if (!ws) {
      res.status(404).json({ error: 'Workspace not found.' });
      return;
    }
    const milestoneId = cleanStr(req.body?.milestoneId, 100);
    let toggledSkills: string[] = [];
    let nowCompleted = false;

    for (const stage of ws.roadmap.stages) {
      const m = stage.milestones.find((item) => item.id === milestoneId);
      if (m) {
        m.completed = !m.completed;
        nowCompleted = m.completed;
        toggledSkills = m.skills;
        break;
      }
    }

    if (nowCompleted && toggledSkills.length > 0) {
      for (const skillName of toggledSkills) {
        const s = ws.skills.find((item) => item.name.toLowerCase() === skillName.toLowerCase());
        if (s) {
          s.level = Math.min(100, s.level + 8);
        }
      }
      const last = ws.weeklyLogs[ws.weeklyLogs.length - 1];
      if (last) last.modulesCompleted += 1;
    }

    const saved = await saveWorkspace(ws);
    res.json({ workspace: saved });
  });

  // Toggle course completion
  app.post('/api/courses/toggle', requireAuth, async (req: AuthenticatedRequest, res) => {
    const ws = await getWorkspaceByUserId(req.userId!);
    if (!ws) {
      res.status(404).json({ error: 'Workspace not found.' });
      return;
    }
    const courseId = cleanStr(req.body?.courseId, 80);
    const course = COURSE_CATALOG.find((c) => c.id === courseId);
    if (!course) {
      res.status(404).json({ error: 'Course not found.' });
      return;
    }

    const exists = ws.completedCourseIds.includes(courseId);
    if (exists) {
      ws.completedCourseIds = ws.completedCourseIds.filter((id) => id !== courseId);
    } else {
      ws.completedCourseIds.push(courseId);
      const skill = ws.skills.find((s) => s.name.toLowerCase() === course.skill.toLowerCase());
      if (skill) {
        skill.level = Math.min(100, skill.level + 15);
      } else {
        ws.skills.push({
          name: course.skill,
          level: 65,
          category: 'Learned Course',
          requiredForGoal: false,
        });
      }
    }

    const saved = await saveWorkspace(ws);
    res.json({ workspace: saved });
  });

  // Portfolio projects CRUD
  app.post('/api/projects', requireAuth, async (req: AuthenticatedRequest, res) => {
    const ws = await getWorkspaceByUserId(req.userId!);
    if (!ws) {
      res.status(404).json({ error: 'Workspace not found.' });
      return;
    }

    const title = cleanStr(req.body?.title, 120);
    const description = cleanStr(req.body?.description, 800);
    const rawDifficulty = cleanStr(req.body?.difficulty, 20);
    const difficulty: SkillLevel =
      rawDifficulty === 'Intermediate' || rawDifficulty === 'Advanced' ? rawDifficulty : 'Beginner';
    const techStack = Array.isArray(req.body?.techStack)
      ? req.body.techStack.map((t: unknown) => cleanStr(t, 40)).filter(Boolean).slice(0, 10)
      : [];
    const repoUrl = sanitizeHttpUrl(req.body?.repoUrl);
    const liveUrl = sanitizeHttpUrl(req.body?.liveUrl);
    const status = req.body?.status === 'In Progress' ? 'In Progress' : 'Completed';

    if (!title || !description) {
      res.status(400).json({ error: 'Project title and description are required.' });
      return;
    }

    const project: PortfolioProject = {
      id: `proj-${crypto.randomUUID()}`,
      title,
      description,
      difficulty,
      techStack,
      repoUrl: repoUrl || undefined,
      liveUrl: liveUrl || undefined,
      completedAt: new Date().toISOString().slice(0, 10),
      resumeBullets: Array.isArray(req.body?.resumeBullets)
        ? req.body.resumeBullets.map((b: unknown) => cleanStr(b, 300)).filter(Boolean).slice(0, 5)
        : [`Designed and implemented ${title} using ${techStack.join(', ') || 'modern tooling'}.`],
      linkedinSummary: cleanStr(req.body?.linkedinSummary, 400) || description,
      status,
    };

    ws.projects.unshift(project);
    const saved = await saveWorkspace(ws);
    res.status(201).json({ workspace: saved, project });
  });

  app.patch('/api/projects/:id', requireAuth, async (req: AuthenticatedRequest, res) => {
    const ws = await getWorkspaceByUserId(req.userId!);
    if (!ws) {
      res.status(404).json({ error: 'Workspace not found.' });
      return;
    }
    const project = ws.projects.find((p) => p.id === req.params.id);
    if (!project) {
      res.status(404).json({ error: 'Project not found.' });
      return;
    }

    if (req.body?.status === 'Completed' || req.body?.status === 'In Progress') {
      project.status = req.body.status;
    }
    if (Array.isArray(req.body?.resumeBullets)) {
      project.resumeBullets = req.body.resumeBullets
        .map((b: unknown) => cleanStr(b, 300))
        .filter(Boolean)
        .slice(0, 5);
    }
    if (typeof req.body?.linkedinSummary === 'string') {
      project.linkedinSummary = cleanStr(req.body.linkedinSummary, 450);
    }

    const saved = await saveWorkspace(ws);
    res.json({ workspace: saved });
  });

  app.delete('/api/projects/:id', requireAuth, async (req: AuthenticatedRequest, res) => {
    const ws = await getWorkspaceByUserId(req.userId!);
    if (!ws) {
      res.status(404).json({ error: 'Workspace not found.' });
      return;
    }
    ws.projects = ws.projects.filter((p) => p.id !== req.params.id);
    const saved = await saveWorkspace(ws);
    res.json({ workspace: saved });
  });

  // Opportunities save toggle
  app.post('/api/opportunities/toggle', requireAuth, async (req: AuthenticatedRequest, res) => {
    const ws = await getWorkspaceByUserId(req.userId!);
    if (!ws) {
      res.status(404).json({ error: 'Workspace not found.' });
      return;
    }
    const oppId = cleanStr(req.body?.opportunityId, 80);
    if (!oppId) {
      res.status(400).json({ error: 'Opportunity ID is required.' });
      return;
    }
    if (ws.savedOpportunityIds.includes(oppId)) {
      ws.savedOpportunityIds = ws.savedOpportunityIds.filter((id) => id !== oppId);
    } else {
      ws.savedOpportunityIds.push(oppId);
    }
    const saved = await saveWorkspace(ws);
    res.json({ workspace: saved });
  });

  // Job application tracker
  app.post('/api/jobs/apply', requireAuth, async (req: AuthenticatedRequest, res) => {
    const ws = await getWorkspaceByUserId(req.userId!);
    if (!ws) {
      res.status(404).json({ error: 'Workspace not found.' });
      return;
    }

    const jobId = cleanStr(req.body?.jobId, 80);
    const title = cleanStr(req.body?.title, 120);
    const company = cleanStr(req.body?.company, 100);
    const notes = cleanStr(req.body?.notes, 500);
    const rawStatus = cleanStr(req.body?.status, 20);
    const validStatuses: ApplicationStatus[] = ['Saved', 'Applied', 'Interviewing', 'Offer', 'Rejected'];
    const status: ApplicationStatus = validStatuses.includes(rawStatus as ApplicationStatus)
      ? (rawStatus as ApplicationStatus)
      : 'Applied';

    if (!jobId || !title || !company) {
      res.status(400).json({ error: 'Job details are required.' });
      return;
    }

    const existing = ws.applications.find((a) => a.jobId === jobId);
    if (existing) {
      existing.status = status;
      if (notes) existing.notes = notes;
    } else {
      ws.applications.unshift({
        id: `app-${crypto.randomUUID()}`,
        jobId,
        title,
        company,
        status,
        appliedAt: new Date().toISOString().slice(0, 10),
        notes: notes || '',
      });
    }

    const saved = await saveWorkspace(ws);
    res.json({ workspace: saved });
  });

  app.delete('/api/jobs/apply/:id', requireAuth, async (req: AuthenticatedRequest, res) => {
    const ws = await getWorkspaceByUserId(req.userId!);
    if (!ws) {
      res.status(404).json({ error: 'Workspace not found.' });
      return;
    }
    ws.applications = ws.applications.filter((a) => a.id !== req.params.id);
    const saved = await saveWorkspace(ws);
    res.json({ workspace: saved });
  });

  // Professional identity updates
  app.put('/api/identity', requireAuth, async (req: AuthenticatedRequest, res) => {
    const ws = await getWorkspaceByUserId(req.userId!);
    if (!ws) {
      res.status(404).json({ error: 'Workspace not found.' });
      return;
    }

    const body = req.body ?? {};
    ws.identity = {
      headline: cleanStr(body.headline, 160) || ws.identity.headline,
      bio: cleanStr(body.bio, 1200),
      resumeSummary: cleanStr(body.resumeSummary, 900),
      linkedinUrl: sanitizeHttpUrl(body.linkedinUrl),
      githubUrl: sanitizeHttpUrl(body.githubUrl),
      portfolioSlug:
        cleanStr(body.portfolioSlug, 60).replace(/[^a-zA-Z0-9-]/g, '-').toLowerCase() ||
        ws.identity.portfolioSlug,
      achievements: Array.isArray(body.achievements)
        ? body.achievements.map((a: unknown) => cleanStr(a, 180)).filter(Boolean).slice(0, 12)
        : ws.identity.achievements,
      linkedinSuggestions: Array.isArray(body.linkedinSuggestions)
        ? body.linkedinSuggestions.map((s: unknown) => cleanStr(s, 300)).filter(Boolean).slice(0, 6)
        : ws.identity.linkedinSuggestions,
      experiences: Array.isArray(body.experiences)
        ? body.experiences.slice(0, 8).map((e: Record<string, unknown>) => ({
            id: cleanStr(e?.id, 60) || crypto.randomUUID(),
            role: cleanStr(e?.role, 120),
            organization: cleanStr(e?.organization, 120),
            period: cleanStr(e?.period, 60),
            highlights: Array.isArray(e?.highlights)
              ? e.highlights.map((h: unknown) => cleanStr(h, 250)).filter(Boolean).slice(0, 5)
              : [],
          }))
        : ws.identity.experiences,
    };

    const saved = await saveWorkspace(ws);
    res.json({ workspace: saved });
  });

  // AI Endpoints (Gemini)
  app.post('/api/ai/discover', requireAuth, async (req: AuthenticatedRequest, res) => {
    try {
      const ws = await getWorkspaceByUserId(req.userId!);
      if (!ws) {
        res.status(404).json({ error: 'Workspace not found.' });
        return;
      }
      const rawAnswers = req.body?.answers;
      if (!rawAnswers || typeof rawAnswers !== 'object') {
        res.status(400).json({ error: 'Quiz answers are required.' });
        return;
      }
      const answers: Record<string, string> = {};
      for (const [k, v] of Object.entries(rawAnswers)) {
        answers[cleanStr(k, 50)] = cleanStr(v, 300);
      }

      const result = await generateCareerDiscovery(ws, answers);
      ws.assessmentResult = {
        completedAt: new Date().toISOString(),
        answers,
        summary: result.summary,
        recommendedPaths: result.recommendedPaths,
      };
      const saved = await saveWorkspace(ws);
      res.json({ workspace: saved, result: ws.assessmentResult });
    } catch (err) {
      handleAiError(res, err);
    }
  });

  app.post('/api/ai/roadmap', requireAuth, async (req: AuthenticatedRequest, res) => {
    try {
      const ws = await getWorkspaceByUserId(req.userId!);
      if (!ws) {
        res.status(404).json({ error: 'Workspace not found.' });
        return;
      }
      const focusNotes = cleanStr(req.body?.focusNotes, 300);
      const generated = await generateCustomRoadmap(ws, focusNotes);
      ws.roadmap = {
        goal: ws.careerGoal,
        generatedAt: new Date().toISOString(),
        stages: generated.stages,
        nextRecommendedAction: generated.nextRecommendedAction,
      };
      const saved = await saveWorkspace(ws);
      res.json({ workspace: saved });
    } catch (err) {
      handleAiError(res, err);
    }
  });

  app.post('/api/ai/doubt-solver', requireAuth, async (req: AuthenticatedRequest, res) => {
    try {
      const ws = await getWorkspaceByUserId(req.userId!);
      if (!ws) {
        res.status(404).json({ error: 'Workspace not found.' });
        return;
      }
      const topic = cleanStr(req.body?.topic, 100) || ws.careerGoal;
      const question = cleanStr(req.body?.question, 800);
      if (!question) {
        res.status(400).json({ error: 'Please enter a question to solve.' });
        return;
      }
      const answer = await solveLearningDoubt(ws, topic, question);
      res.json({ answer });
    } catch (err) {
      handleAiError(res, err);
    }
  });

  app.post('/api/ai/project-copy', requireAuth, async (req: AuthenticatedRequest, res) => {
    try {
      const ws = await getWorkspaceByUserId(req.userId!);
      if (!ws) {
        res.status(404).json({ error: 'Workspace not found.' });
        return;
      }
      const title = cleanStr(req.body?.title, 120);
      const description = cleanStr(req.body?.description, 800);
      const techStack = Array.isArray(req.body?.techStack)
        ? req.body.techStack.map((t: unknown) => cleanStr(t, 40)).filter(Boolean).slice(0, 10)
        : [];
      if (!title || !description) {
        res.status(400).json({ error: 'Project title and description are required.' });
        return;
      }
      const copy = await generateProjectCopy(ws, title, description, techStack);

      const projectId = cleanStr(req.body?.projectId, 80);
      if (projectId) {
        const p = ws.projects.find((item) => item.id === projectId);
        if (p) {
          p.resumeBullets = copy.resumeBullets;
          p.linkedinSummary = copy.linkedinSummary;
          const saved = await saveWorkspace(ws);
          res.json({ copy, workspace: saved });
          return;
        }
      }
      res.json({ copy });
    } catch (err) {
      handleAiError(res, err);
    }
  });

  app.post('/api/ai/project-ideas', requireAuth, async (req: AuthenticatedRequest, res) => {
    try {
      const ws = await getWorkspaceByUserId(req.userId!);
      if (!ws) {
        res.status(404).json({ error: 'Workspace not found.' });
        return;
      }
      const ideas = await generateProjectIdeas(ws);
      ws.aiSuggestedProjects = ideas;
      const saved = await saveWorkspace(ws);
      res.json({ workspace: saved, ideas });
    } catch (err) {
      handleAiError(res, err);
    }
  });

  app.post('/api/ai/identity', requireAuth, async (req: AuthenticatedRequest, res) => {
    try {
      const ws = await getWorkspaceByUserId(req.userId!);
      if (!ws) {
        res.status(404).json({ error: 'Workspace not found.' });
        return;
      }
      const generated = await generateIdentityAssets(ws);
      ws.identity = {
        ...ws.identity,
        headline: generated.headline,
        bio: generated.bio,
        resumeSummary: generated.resumeSummary,
        linkedinSuggestions: generated.linkedinSuggestions,
      };
      const saved = await saveWorkspace(ws);
      res.json({ workspace: saved });
    } catch (err) {
      handleAiError(res, err);
    }
  });

  app.post('/api/ai/interview-prep', requireAuth, async (req: AuthenticatedRequest, res) => {
    try {
      const ws = await getWorkspaceByUserId(req.userId!);
      if (!ws) {
        res.status(404).json({ error: 'Workspace not found.' });
        return;
      }
      const roleTitle = cleanStr(req.body?.roleTitle, 120) || ws.careerGoal;
      const companyName = cleanStr(req.body?.companyName, 100) || 'Target Tech Team';
      const requiredSkills = Array.isArray(req.body?.requiredSkills)
        ? req.body.requiredSkills.map((s: unknown) => cleanStr(s, 50)).filter(Boolean).slice(0, 10)
        : ws.skills.slice(0, 5).map((s) => s.name);

      const prep = await generateInterviewPrep(ws, roleTitle, companyName, requiredSkills);
      res.json({ prep });
    } catch (err) {
      handleAiError(res, err);
    }
  });

  app.post('/api/ai/interview-evaluate', requireAuth, async (req: AuthenticatedRequest, res) => {
    try {
      const ws = await getWorkspaceByUserId(req.userId!);
      if (!ws) {
        res.status(404).json({ error: 'Workspace not found.' });
        return;
      }
      const question = cleanStr(req.body?.question, 400);
      const answer = cleanStr(req.body?.answer, 2000);
      if (!question || !answer) {
        res.status(400).json({ error: 'Both the question and your practice answer are required.' });
        return;
      }
      const evaluation = await evaluateInterviewAnswer(ws, question, answer);
      res.json({ evaluation });
    } catch (err) {
      handleAiError(res, err);
    }
  });

  app.post('/api/ai/agent', requireAuth, async (req: AuthenticatedRequest, res) => {
    try {
      const ws = await getWorkspaceByUserId(req.userId!);
      if (!ws) {
        res.status(404).json({ error: 'Workspace not found.' });
        return;
      }
      const message = cleanStr(req.body?.message, 1200);
      if (!message) {
        res.status(400).json({ error: 'Message is required.' });
        return;
      }

      const aiResponse = await askCareerAgent(ws, message);
      ws.agentHistory.push({
        id: crypto.randomUUID(),
        role: 'user',
        content: message,
        timestamp: new Date().toISOString(),
      });
      ws.agentHistory.push({
        id: crypto.randomUUID(),
        role: 'assistant',
        content: aiResponse.reply,
        timestamp: new Date().toISOString(),
        linkedActions: aiResponse.linkedActions,
      });

      if (ws.agentHistory.length > 40) {
        ws.agentHistory = ws.agentHistory.slice(-40);
      }

      const saved = await saveWorkspace(ws);
      res.json({ workspace: saved });
    } catch (err) {
      handleAiError(res, err);
    }
  });

  app.delete('/api/ai/agent/history', requireAuth, async (req: AuthenticatedRequest, res) => {
    const ws = await getWorkspaceByUserId(req.userId!);
    if (!ws) {
      res.status(404).json({ error: 'Workspace not found.' });
      return;
    }
    ws.agentHistory = [
      {
        id: crypto.randomUUID(),
        role: 'assistant',
        content: `Context reset. I still know your ${ws.careerGoal} goal, ${ws.readiness.overall}% readiness, and active roadmap. What would you like to work on next?`,
        timestamp: new Date().toISOString(),
        linkedActions: [{ label: 'View Dashboard', targetPage: 'dashboard' }],
      },
    ];
    const saved = await saveWorkspace(ws);
    res.json({ workspace: saved });
  });

  // Vite dev middleware or static production serving
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  const PORT = Number(process.env.PORT) || 3000;
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`CareerOS server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start CareerOS server:', err);
  process.exit(1);
});
