import {
  CAREER_TRACKS,
  COURSE_CATALOG,
  PROJECT_IDEA_CATALOG,
  findCareerTrack,
} from '../src/data/careerCatalog';
import type {
  CareerRoadmap,
  ReadinessBreakdown,
  RoadmapStage,
  StudentSkill,
  StudentWorkspace,
} from '../src/types/career';

export function computeNextAction(roadmap: CareerRoadmap, missingSkills: string[]): string {
  for (const stage of roadmap.stages) {
    const next = stage.milestones.find((m) => !m.completed);
    if (next) {
      return `${stage.stage} Stage · ${next.title}`;
    }
  }
  if (missingSkills.length > 0) {
    return `Strengthen ${missingSkills[0]} with a hands-on project or course`;
  }
  return 'Apply to matched internships and practice mock interviews in Job Preparation';
}

export function computeReadiness(workspace: StudentWorkspace): ReadinessBreakdown {
  const track = findCareerTrack(workspace.careerGoal);
  const requiredNames = track.coreSkills.map((s) => s.name);

  const skillMap = new Map<string, number>();
  for (const s of workspace.skills) {
    skillMap.set(s.name.toLowerCase(), s.level);
  }

  let skillSum = 0;
  const missingSkills: string[] = [];
  for (const req of requiredNames) {
    const lvl = skillMap.get(req.toLowerCase()) ?? 0;
    skillSum += Math.min(100, lvl);
    if (lvl < 60) {
      missingSkills.push(req);
    }
  }
  const skillsScore = requiredNames.length > 0 ? Math.round(skillSum / requiredNames.length) : 50;

  const allMilestones = workspace.roadmap.stages.flatMap((s) => s.milestones);
  const completedMilestones = allMilestones.filter((m) => m.completed).length;
  const roadmapScore =
    allMilestones.length > 0 ? Math.round((completedMilestones / allMilestones.length) * 100) : 0;

  const completedProjects = workspace.projects.filter((p) => p.status === 'Completed').length;
  const inProgressProjects = workspace.projects.filter((p) => p.status === 'In Progress').length;
  const projectsScore = Math.min(100, completedProjects * 40 + inProgressProjects * 15);

  const learningScore = Math.min(100, workspace.completedCourseIds.length * 25);

  let profilePoints = 0;
  if (workspace.identity.headline.trim().length > 8) profilePoints += 25;
  if (workspace.identity.bio.trim().length > 25) profilePoints += 25;
  if (workspace.identity.resumeSummary.trim().length > 25) profilePoints += 20;
  if (workspace.identity.achievements.length > 0) profilePoints += 15;
  if (workspace.identity.githubUrl.trim() || workspace.identity.linkedinUrl.trim()) profilePoints += 15;
  const profileScore = Math.min(100, profilePoints);

  const overall = Math.round(
    skillsScore * 0.3 +
      roadmapScore * 0.25 +
      projectsScore * 0.2 +
      learningScore * 0.15 +
      profileScore * 0.1
  );

  return {
    overall,
    skillsScore,
    roadmapScore,
    projectsScore,
    learningScore,
    profileScore,
    missingSkills,
  };
}

export function cloneStagesForGoal(goal: string): RoadmapStage[] {
  const track = findCareerTrack(goal);
  return track.defaultStages.map((stage) => ({
    stage: stage.stage,
    focus: stage.focus,
    milestones: stage.milestones.map((m) => ({
      ...m,
      skills: [...m.skills],
      completed: false,
    })),
  }));
}

export function syncWorkspaceToGoal(
  workspace: StudentWorkspace,
  newGoal: string,
  preserveRoadmapIfSameGoal = true
): StudentWorkspace {
  const track = findCareerTrack(newGoal);
  const goalChanged = workspace.careerGoal.trim().toLowerCase() !== newGoal.trim().toLowerCase();

  const existingByName = new Map<string, StudentSkill>();
  for (const s of workspace.skills) {
    existingByName.set(s.name.toLowerCase(), { ...s, requiredForGoal: false });
  }

  const syncedSkills: StudentSkill[] = [];
  for (const req of track.coreSkills) {
    const found = existingByName.get(req.name.toLowerCase());
    if (found) {
      syncedSkills.push({ ...found, category: req.category, requiredForGoal: true });
      existingByName.delete(req.name.toLowerCase());
    } else {
      syncedSkills.push({
        name: req.name,
        level: 20,
        category: req.category,
        requiredForGoal: true,
      });
    }
  }
  for (const leftover of existingByName.values()) {
    syncedSkills.push(leftover);
  }

  const roadmap: CareerRoadmap =
    !goalChanged && preserveRoadmapIfSameGoal && workspace.roadmap?.stages?.length
      ? workspace.roadmap
      : {
          goal: newGoal,
          generatedAt: new Date().toISOString(),
          stages: cloneStagesForGoal(newGoal),
          nextRecommendedAction: '',
        };

  const matchedIdeas = PROJECT_IDEA_CATALOG.filter((idea) =>
    idea.relevantGoals.some(
      (g) =>
        g.toLowerCase() === track.goal.toLowerCase() ||
        newGoal.toLowerCase().includes(g.toLowerCase())
    )
  );

  const updated: StudentWorkspace = {
    ...workspace,
    careerGoal: newGoal,
    skills: syncedSkills,
    roadmap,
    aiSuggestedProjects:
      matchedIdeas.length > 0 ? matchedIdeas : PROJECT_IDEA_CATALOG.slice(0, 3),
  };

  const readiness = computeReadiness(updated);
  updated.roadmap.nextRecommendedAction = computeNextAction(
    updated.roadmap,
    readiness.missingSkills
  );
  updated.readiness = readiness;
  return updated;
}

export function refreshWorkspaceMetrics(workspace: StudentWorkspace): StudentWorkspace {
  const readiness = computeReadiness(workspace);
  const nextRecommendedAction = computeNextAction(workspace.roadmap, readiness.missingSkills);
  return {
    ...workspace,
    roadmap: {
      ...workspace.roadmap,
      nextRecommendedAction,
    },
    readiness,
  };
}

export function getRecommendedCoursesForGoal(goal: string) {
  const track = findCareerTrack(goal);
  const matched = COURSE_CATALOG.filter((c) =>
    c.relevantGoals.some((g) => g.toLowerCase() === track.goal.toLowerCase())
  );
  return matched.length > 0 ? matched : COURSE_CATALOG.slice(0, 4);
}

export function getAllTrackNames(): string[] {
  return CAREER_TRACKS.map((t) => t.goal);
}
