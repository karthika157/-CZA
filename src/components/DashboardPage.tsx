import { useState, type FormEvent } from 'react';
import {
  ArrowRight,
  BookOpen,
  Bot,
  Briefcase,
  CalendarClock,
  FolderGit2,
  Plus,
  Send,
} from 'lucide-react';
import {
  COURSE_CATALOG,
  JOB_CATALOG,
  OPPORTUNITY_CATALOG,
  findCareerTrack,
} from '../data/careerCatalog';
import { api } from '../lib/api';
import type { AppPage, StudentWorkspace } from '../types/career';

interface DashboardPageProps {
  workspace: StudentWorkspace;
  onWorkspaceUpdate: (ws: StudentWorkspace) => void;
  onNavigate: (page: AppPage) => void;
}

export default function DashboardPage({
  workspace,
  onWorkspaceUpdate,
  onNavigate,
}: DashboardPageProps) {
  const [hoursInput, setHoursInput] = useState('2');
  const [loggingHours, setLoggingHours] = useState(false);
  const [quickPrompt, setQuickPrompt] = useState('');
  const [askingAgent, setAskingAgent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const track = findCareerTrack(workspace.careerGoal);

  const recommendedCourses = COURSE_CATALOG.filter(
    (c) =>
      !workspace.completedCourseIds.includes(c.id) &&
      c.relevantGoals.some((g) => g.toLowerCase() === track.goal.toLowerCase())
  ).slice(0, 3);

  const suggestedProjects = workspace.aiSuggestedProjects.slice(0, 2);

  const relevantInternships = JOB_CATALOG.filter((j) =>
    j.relevantGoals.some((g) => g.toLowerCase() === track.goal.toLowerCase())
  ).slice(0, 3);

  const upcomingDeadlines = [
    ...OPPORTUNITY_CATALOG.filter(
      (o) =>
        workspace.savedOpportunityIds.includes(o.id) ||
        o.relevantGoals.some((g) => g.toLowerCase() === track.goal.toLowerCase())
    ).map((o) => ({
      id: o.id,
      title: o.title,
      subtitle: `${o.organization} · ${o.category}`,
      deadline: o.deadline,
      page: 'opportunities' as AppPage,
    })),
    ...relevantInternships.map((j) => ({
      id: j.id,
      title: j.title,
      subtitle: `${j.company} · ${j.type}`,
      deadline: j.deadline,
      page: 'jobs' as AppPage,
    })),
  ]
    .sort((a, b) => a.deadline.localeCompare(b.deadline))
    .slice(0, 4);

  const maxWeeklyHours = Math.max(
    workspace.weeklyHoursGoal,
    ...workspace.weeklyLogs.map((l) => l.hours),
    1
  );
  const currentWeekHours =
    workspace.weeklyLogs[workspace.weeklyLogs.length - 1]?.hours ?? 0;

  async function handleLogHours(e: FormEvent) {
    e.preventDefault();
    const hrs = Number(hoursInput);
    if (!Number.isFinite(hrs) || hrs <= 0) return;
    setError(null);
    setLoggingHours(true);
    try {
      const res = await api.logWeeklyHours(hrs, 0);
      onWorkspaceUpdate(res.workspace);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to log study hours.');
    } finally {
      setLoggingHours(false);
    }
  }

  async function handleQuickAgent(e: FormEvent) {
    e.preventDefault();
    if (!quickPrompt.trim()) return;
    setError(null);
    setAskingAgent(true);
    try {
      const res = await api.sendAgentMessage(quickPrompt.trim());
      onWorkspaceUpdate(res.workspace);
      setQuickPrompt('');
      onNavigate('agent');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'AI Career Agent could not respond.');
    } finally {
      setAskingAgent(false);
    }
  }

  const readinessItems = [
    { label: 'Required Skills', value: workspace.readiness.skillsScore },
    { label: 'Roadmap Progress', value: workspace.readiness.roadmapScore },
    { label: 'Portfolio Projects', value: workspace.readiness.projectsScore },
    { label: 'Courses & Learning', value: workspace.readiness.learningScore },
    { label: 'Profile & Brand', value: workspace.readiness.profileScore },
  ];

  return (
    <div className="space-y-8">
      {error && (
        <div
          role="alert"
          className="rounded-xl border border-rose-500/40 bg-rose-950/40 px-4 py-3 text-sm text-rose-200"
        >
          {error}
        </div>
      )}

      {/* Welcome & Top KPI Strip */}
      <section className="rounded-2xl border border-slate-800 bg-[#0D1322] p-6 lg:p-8">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div>
            <p className="text-sm text-blue-400 font-medium">
              Welcome back, {workspace.user.name}
            </p>
            <h1 className="mt-1 font-display text-2xl sm:text-3xl font-bold tracking-tight text-white">
              {workspace.careerGoal}
            </h1>
            <p className="mt-2 text-sm text-slate-400">
              {workspace.education.degree}
              {workspace.education.major ? ` · ${workspace.education.major}` : ''}
              {workspace.education.university ? ` · ${workspace.education.university}` : ''}
              {' · '}Current Level: <span className="text-slate-200">{workspace.skillLevel}</span>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate('discover')}
              className="rounded-lg border border-slate-700 bg-[#070B14] px-4 py-2 text-sm font-medium text-slate-200 hover:border-blue-500 hover:text-white transition-colors cursor-pointer whitespace-nowrap"
            >
              Change Career Goal
            </button>
            <button
              type="button"
              onClick={() => onNavigate('roadmap')}
              className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-500 transition-colors cursor-pointer whitespace-nowrap"
            >
              <span>Next Roadmap Step</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="mt-6 grid grid-cols-2 lg:grid-cols-4 gap-4 border-t border-slate-800/80 pt-6">
          <div>
            <div className="text-xs text-slate-400">Career Readiness</div>
            <div className="mt-1 font-mono text-2xl font-bold text-white tabular-nums">
              {workspace.readiness.overall}%
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-400">Priority Skill Gaps</div>
            <div className="mt-1 font-mono text-2xl font-bold text-white tabular-nums">
              {workspace.readiness.missingSkills.length}
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-400">Portfolio Projects</div>
            <div className="mt-1 font-mono text-2xl font-bold text-white tabular-nums">
              {workspace.projects.length}
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-400">Study Hours This Week</div>
            <div className="mt-1 font-mono text-2xl font-bold text-white tabular-nums">
              {currentWeekHours} / {workspace.weeklyHoursGoal}h
            </div>
          </div>
        </div>
      </section>

      {/* Career Readiness Breakdown + Weekly Learning Progress */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section className="lg:col-span-6 rounded-2xl border border-slate-800 bg-[#0D1322] p-6">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h2 className="font-display text-lg font-semibold text-white">
                Career Readiness Breakdown
              </h2>
              <p className="mt-0.5 text-xs text-slate-400">
                Calculated directly from your skills, roadmap milestones, projects, courses, and
                profile.
              </p>
            </div>
            <span className="font-mono text-xl font-bold text-blue-400 tabular-nums">
              {workspace.readiness.overall}%
            </span>
          </div>

          <div className="mt-6 space-y-4">
            {readinessItems.map((item) => (
              <div key={item.label}>
                <div className="flex items-center justify-between text-xs mb-1.5">
                  <span className="text-slate-300">{item.label}</span>
                  <span className="font-mono text-slate-300 tabular-nums">{item.value}%</span>
                </div>
                <div className="h-2 w-full rounded-full bg-slate-800 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-blue-600 to-violet-500 transition-all duration-300"
                    style={{ width: `${item.value}%` }}
                  />
                </div>
              </div>
            ))}
          </div>

          <div className="mt-6 border-t border-slate-800 pt-4">
            <div className="text-xs font-medium text-slate-300">Next Recommended Action</div>
            <p className="mt-1 text-sm text-blue-300">
              {workspace.roadmap.nextRecommendedAction}
            </p>
          </div>
        </section>

        <section className="lg:col-span-6 rounded-2xl border border-slate-800 bg-[#0D1322] p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-4">
              <div>
                <h2 className="font-display text-lg font-semibold text-white">
                  Weekly Learning Progress
                </h2>
                <p className="mt-0.5 text-xs text-slate-400">
                  Target: {workspace.weeklyHoursGoal} hours/week · Logged study cadence
                </p>
              </div>
            </div>

            {/* Clean Responsive SVG Bar Chart */}
            <div className="mt-6 flex items-end justify-between gap-3 h-40 pt-4">
              {workspace.weeklyLogs.map((log) => {
                const heightPct = Math.max(8, Math.round((log.hours / maxWeeklyHours) * 100));
                const metGoal = log.hours >= workspace.weeklyHoursGoal;
                return (
                  <div key={log.weekLabel} className="flex-1 flex flex-col items-center gap-2 h-full justify-end">
                    <span className="font-mono text-xs text-slate-400 tabular-nums">
                      {log.hours}h
                    </span>
                    <div className="w-full max-w-[44px] flex-1 flex items-end">
                      <div
                        className={`w-full rounded-t-md transition-all duration-300 ${
                          metGoal ? 'bg-blue-500' : 'bg-blue-600/60'
                        }`}
                        style={{ height: `${heightPct}%` }}
                      />
                    </div>
                    <span className="text-xs text-slate-400 whitespace-nowrap">
                      {log.weekLabel}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          <form
            onSubmit={handleLogHours}
            className="mt-6 flex flex-wrap items-center gap-3 border-t border-slate-800 pt-4"
          >
            <label className="text-xs font-medium text-slate-300">Log study session:</label>
            <input
              type="number"
              min="0.5"
              max="20"
              step="0.5"
              value={hoursInput}
              onChange={(e) => setHoursInput(e.target.value)}
              className="w-20 rounded-lg border border-slate-700 bg-[#070B14] px-3 py-1.5 font-mono text-sm text-white focus:border-blue-500 focus:outline-none tabular-nums"
            />
            <span className="text-xs text-slate-400">hours</span>
            <button
              type="submit"
              disabled={loggingHours}
              className="ml-auto inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-[#070B14] px-3.5 py-1.5 text-xs font-medium text-slate-200 hover:border-blue-500 hover:text-white cursor-pointer disabled:opacity-50"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>{loggingHours ? 'Saving...' : 'Log Hours'}</span>
            </button>
          </form>
        </section>
      </div>

      {/* Quick Access to AI Career Agent */}
      <section className="rounded-2xl border border-violet-500/30 bg-gradient-to-r from-[#0F172A] via-[#121936] to-[#1A1535] p-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="flex items-start gap-4">
            <div className="h-11 w-11 rounded-xl border border-violet-500/40 bg-violet-600/15 flex items-center justify-center shrink-0">
              <Bot className="h-5 w-5 text-violet-300" />
            </div>
            <div>
              <h2 className="font-display text-lg font-semibold text-white">
                AI Career Agent · Quick Ask
              </h2>
              <p className="mt-1 text-sm text-slate-300">
                {workspace.readiness.missingSkills.length > 0
                  ? `Priority focus detected: ${workspace.readiness.missingSkills.slice(0, 3).join(', ')}. Ask your agent how to close these gaps.`
                  : 'All core track skills are above 60%. Ask your agent to plan interview prep or capstone polish.'}
              </p>
            </div>
          </div>

          <form onSubmit={handleQuickAgent} className="flex w-full lg:w-auto lg:min-w-[380px] gap-2">
            <input
              type="text"
              value={quickPrompt}
              onChange={(e) => setQuickPrompt(e.target.value)}
              placeholder="Ask about your roadmap, projects, or internships..."
              className="flex-1 rounded-lg border border-slate-700 bg-[#070B14]/90 px-3.5 py-2 text-sm text-white placeholder-slate-500 focus:border-violet-500 focus:outline-none"
            />
            <button
              type="submit"
              disabled={askingAgent || !quickPrompt.trim()}
              className="inline-flex items-center gap-1.5 rounded-lg bg-violet-600 px-4 py-2 text-sm font-semibold text-white hover:bg-violet-500 transition-colors cursor-pointer disabled:opacity-50 whitespace-nowrap"
            >
              <Send className="h-3.5 w-3.5" />
              <span>{askingAgent ? 'Thinking...' : 'Ask'}</span>
            </button>
          </form>
        </div>
      </section>

      {/* 4-Card Ecosystem Snapshot: Deadlines, Courses, Projects, Internships */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Upcoming Deadlines */}
        <section className="rounded-2xl border border-slate-800 bg-[#0D1322] p-6">
          <div className="flex items-center justify-between gap-4 mb-4">
            <div className="flex items-center gap-2">
              <CalendarClock className="h-4 w-4 text-amber-400" />
              <h2 className="font-display text-base font-semibold text-white">
                Upcoming Deadlines
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('opportunities')}
              className="text-xs font-medium text-blue-400 hover:text-blue-300 cursor-pointer"
            >
              View All
            </button>
          </div>
          {upcomingDeadlines.length === 0 ? (
            <p className="text-sm text-slate-400">
              No saved deadlines yet. Explore the Opportunities Hub to bookmark programs.
            </p>
          ) : (
            <ul className="divide-y divide-slate-800/80">
              {upcomingDeadlines.map((d) => (
                <li key={d.id} className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => onNavigate(d.page)}
                    className="text-left min-w-0 hover:text-blue-300 transition-colors cursor-pointer"
                  >
                    <div className="truncate text-sm font-medium text-slate-100">{d.title}</div>
                    <div className="truncate text-xs text-slate-400">{d.subtitle}</div>
                  </button>
                  <span className="font-mono text-xs text-amber-400 tabular-nums shrink-0">
                    {d.deadline}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* Recommended Courses */}
        <section className="rounded-2xl border border-slate-800 bg-[#0D1322] p-6">
          <div className="flex items-center justify-between gap-4 mb-4">
            <div className="flex items-center gap-2">
              <BookOpen className="h-4 w-4 text-blue-400" />
              <h2 className="font-display text-base font-semibold text-white">
                Recommended Courses
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('learning')}
              className="text-xs font-medium text-blue-400 hover:text-blue-300 cursor-pointer"
            >
              Learning Hub
            </button>
          </div>
          {recommendedCourses.length === 0 ? (
            <p className="text-sm text-slate-400">
              You completed all recommended courses for this track. Explore advanced topics in the
              Learning Hub.
            </p>
          ) : (
            <ul className="divide-y divide-slate-800/80">
              {recommendedCourses.map((course) => (
                <li key={course.id} className="py-3 first:pt-0 last:pb-0">
                  <button
                    type="button"
                    onClick={() => onNavigate('learning')}
                    className="w-full text-left hover:text-blue-300 transition-colors cursor-pointer"
                  >
                    <div className="text-sm font-medium text-slate-100">{course.title}</div>
                    <div className="mt-0.5 text-xs text-slate-400">
                      {course.provider} · {course.skill} · {course.difficulty}
                    </div>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* Suggested Projects */}
        <section className="rounded-2xl border border-slate-800 bg-[#0D1322] p-6">
          <div className="flex items-center justify-between gap-4 mb-4">
            <div className="flex items-center gap-2">
              <FolderGit2 className="h-4 w-4 text-violet-400" />
              <h2 className="font-display text-base font-semibold text-white">
                Suggested Projects
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('projects')}
              className="text-xs font-medium text-blue-400 hover:text-blue-300 cursor-pointer"
            >
              Project Studio
            </button>
          </div>
          {suggestedProjects.length === 0 ? (
            <p className="text-sm text-slate-400">
              Generate personalized project ideas inside Project Studio.
            </p>
          ) : (
            <ul className="divide-y divide-slate-800/80">
              {suggestedProjects.map((proj) => (
                <li key={proj.id} className="py-3 first:pt-0 last:pb-0">
                  <button
                    type="button"
                    onClick={() => onNavigate('projects')}
                    className="w-full text-left hover:text-blue-300 transition-colors cursor-pointer"
                  >
                    <div className="text-sm font-medium text-slate-100">{proj.title}</div>
                    <div className="mt-0.5 text-xs text-slate-400">
                      {proj.difficulty} · {proj.techStack.slice(0, 3).join(', ')}
                    </div>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* Relevant Internships & Jobs */}
        <section className="rounded-2xl border border-slate-800 bg-[#0D1322] p-6">
          <div className="flex items-center justify-between gap-4 mb-4">
            <div className="flex items-center gap-2">
              <Briefcase className="h-4 w-4 text-emerald-400" />
              <h2 className="font-display text-base font-semibold text-white">
                Matched Internships &amp; Roles
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('jobs')}
              className="text-xs font-medium text-blue-400 hover:text-blue-300 cursor-pointer"
            >
              Job Prep
            </button>
          </div>
          <ul className="divide-y divide-slate-800/80">
            {relevantInternships.map((job) => {
              const userSkillSet = new Set(
                workspace.skills.filter((s) => s.level >= 50).map((s) => s.name.toLowerCase())
              );
              const matchedCount = job.requiredSkills.filter((r) =>
                userSkillSet.has(r.toLowerCase())
              ).length;
              const matchPct = Math.round(
                (matchedCount / Math.max(1, job.requiredSkills.length)) * 100
              );
              return (
                <li key={job.id} className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => onNavigate('jobs')}
                    className="text-left min-w-0 hover:text-blue-300 transition-colors cursor-pointer"
                  >
                    <div className="truncate text-sm font-medium text-slate-100">{job.title}</div>
                    <div className="truncate text-xs text-slate-400">
                      {job.company} · {job.location}
                    </div>
                  </button>
                  <span className="font-mono text-xs text-emerald-400 tabular-nums shrink-0">
                    {matchPct}% match
                  </span>
                </li>
              );
            })}
          </ul>
        </section>
      </div>
    </div>
  );
}
