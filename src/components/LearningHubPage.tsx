import { useState, type FormEvent } from 'react';
import {
  BookOpen,
  CheckCircle2,
  Circle,
  ExternalLink,
  MessageSquareText,
  Sparkles,
} from 'lucide-react';
import { COURSE_CATALOG, findCareerTrack } from '../data/careerCatalog';
import { api, safeHref } from '../lib/api';
import type { SkillLevel, StudentWorkspace } from '../types/career';

interface LearningHubPageProps {
  workspace: StudentWorkspace;
  onWorkspaceUpdate: (ws: StudentWorkspace) => void;
}

export default function LearningHubPage({
  workspace,
  onWorkspaceUpdate,
}: LearningHubPageProps) {
  const [difficultyFilter, setDifficultyFilter] = useState<'All' | SkillLevel | 'Completed'>('All');
  const [trackOnly, setTrackOnly] = useState(true);
  const [togglingCourseId, setTogglingCourseId] = useState<string | null>(null);

  // AI Doubt-Solving Assistant state
  const [doubtTopic, setDoubtTopic] = useState(
    workspace.readiness.missingSkills[0] || workspace.careerGoal
  );
  const [doubtQuestion, setDoubtQuestion] = useState('');
  const [doubtAnswer, setDoubtAnswer] = useState<string | null>(null);
  const [solvingDoubt, setSolvingDoubt] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const track = findCareerTrack(workspace.careerGoal);

  const filteredCourses = COURSE_CATALOG.filter((course) => {
    const isCompleted = workspace.completedCourseIds.includes(course.id);
    if (trackOnly) {
      const matchesGoal = course.relevantGoals.some(
        (g) => g.toLowerCase() === track.goal.toLowerCase()
      );
      if (!matchesGoal) return false;
    }
    if (difficultyFilter === 'Completed') return isCompleted;
    if (difficultyFilter !== 'All' && course.difficulty !== difficultyFilter) return false;
    return true;
  });

  const nextCourse = COURSE_CATALOG.find(
    (c) =>
      !workspace.completedCourseIds.includes(c.id) &&
      c.relevantGoals.some((g) => g.toLowerCase() === track.goal.toLowerCase())
  );

  async function handleToggleCourse(courseId: string) {
    setError(null);
    setTogglingCourseId(courseId);
    try {
      const res = await api.toggleCourse(courseId);
      onWorkspaceUpdate(res.workspace);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update course status.');
    } finally {
      setTogglingCourseId(null);
    }
  }

  async function handleSkillLevelChange(skillName: string, newLevel: number) {
    setError(null);
    try {
      const res = await api.updateSkill(skillName, newLevel);
      onWorkspaceUpdate(res.workspace);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update skill proficiency.');
    }
  }

  async function handleAskDoubt(e: FormEvent) {
    e.preventDefault();
    if (!doubtQuestion.trim()) return;
    setError(null);
    setSolvingDoubt(true);
    try {
      const res = await api.solveDoubt(doubtTopic, doubtQuestion.trim());
      setDoubtAnswer(res.answer);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Doubt-solving assistant unavailable.');
    } finally {
      setSolvingDoubt(false);
    }
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-blue-400">03 · Learn &amp; Upskill</p>
          <h1 className="mt-1 font-display text-2xl font-bold text-white">
            Curated Courses &amp; Skill Mastery
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Real learning resources matched to {workspace.careerGoal}, plus an AI doubt-solving
            tutor.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setTrackOnly((v) => !v)}
          className={`rounded-lg border px-4 py-2 text-xs font-medium transition-colors cursor-pointer self-start ${
            trackOnly
              ? 'border-blue-500/50 bg-blue-600/15 text-blue-200'
              : 'border-slate-700 bg-[#0D1322] text-slate-300'
          }`}
        >
          {trackOnly ? `Showing: ${track.shortLabel} Track` : 'Showing: All Tracks'}
        </button>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-rose-500/40 bg-rose-950/40 px-4 py-3 text-sm text-rose-200"
        >
          {error}
        </div>
      )}

      {/* What to Learn Next Banner */}
      {nextCourse && (
        <section className="rounded-2xl border border-blue-500/30 bg-[#0D1426] p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="text-xs font-medium text-blue-400">Recommended Next Course</div>
            <h2 className="mt-1 font-display text-lg font-semibold text-white">
              {nextCourse.title}
            </h2>
            <p className="mt-1 text-xs text-slate-300">
              {nextCourse.provider} · Focus skill: {nextCourse.skill} · {nextCourse.duration}
            </p>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            {safeHref(nextCourse.url) && (
              <a
                href={safeHref(nextCourse.url)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-500 whitespace-nowrap"
              >
                <span>Open Resource</span>
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            )}
          </div>
        </section>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Course List */}
        <div className="lg:col-span-7 space-y-5">
          <div className="flex flex-wrap items-center gap-1.5 rounded-lg border border-slate-800 bg-[#0D1322] p-1 w-fit">
            {(['All', 'Beginner', 'Intermediate', 'Advanced', 'Completed'] as const).map(
              (tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setDifficultyFilter(tab)}
                  className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                    difficultyFilter === tab
                      ? 'bg-blue-600 text-white'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {tab}
                </button>
              )
            )}
          </div>

          {filteredCourses.length === 0 ? (
            <div className="rounded-2xl border border-slate-800 bg-[#0D1322] p-8 text-center">
              <BookOpen className="h-8 w-8 text-slate-500 mx-auto mb-2" />
              <p className="text-sm text-slate-300">
                No courses match this filter. Try switching to All Tracks.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {filteredCourses.map((course) => {
                const completed = workspace.completedCourseIds.includes(course.id);
                const href = safeHref(course.url);
                return (
                  <article
                    key={course.id}
                    className="rounded-xl border border-slate-800 bg-[#0D1322] p-5"
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <div className="text-xs text-slate-400">
                          {course.provider} · {course.format} · {course.difficulty} ·{' '}
                          {course.duration}
                        </div>
                        <h3 className="mt-1 font-display text-base font-semibold text-white">
                          {course.title}
                        </h3>
                      </div>

                      <button
                        type="button"
                        disabled={togglingCourseId === course.id}
                        onClick={() => handleToggleCourse(course.id)}
                        className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer shrink-0 ${
                          completed
                            ? 'border-emerald-500/40 bg-emerald-950/30 text-emerald-300'
                            : 'border-slate-700 bg-[#070B14] text-slate-300 hover:border-blue-500 hover:text-white'
                        }`}
                      >
                        {completed ? (
                          <CheckCircle2 className="h-3.5 w-3.5" />
                        ) : (
                          <Circle className="h-3.5 w-3.5" />
                        )}
                        <span>{completed ? 'Completed' : 'Mark Complete'}</span>
                      </button>
                    </div>

                    <p className="mt-2.5 text-xs leading-relaxed text-slate-300">
                      {course.description}
                    </p>

                    <div className="mt-4 flex items-center justify-between gap-4">
                      <span className="text-xs text-blue-400">Target Skill: {course.skill}</span>
                      {href && (
                        <a
                          href={href}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-xs font-medium text-slate-200 hover:text-blue-400"
                        >
                          <span>Go to {course.format}</span>
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>

        {/* Right Column: Acquired Skills + AI Doubt-Solving Tutor */}
        <div className="lg:col-span-5 space-y-6">
          {/* AI Doubt-Solving Assistant */}
          <section className="rounded-2xl border border-violet-500/30 bg-[#0D1322] p-6">
            <div className="flex items-center gap-2 text-violet-300">
              <MessageSquareText className="h-4 w-4" />
              <h2 className="font-display text-base font-semibold text-white">
                AI Doubt-Solving Assistant
              </h2>
            </div>
            <p className="mt-1 text-xs text-slate-400">
              Stuck on a concept, bug, or interview theorem? Ask for a tailored explanation.
            </p>

            <form onSubmit={handleAskDoubt} className="mt-4 space-y-3">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  Topic / Skill
                </label>
                <select
                  value={doubtTopic}
                  onChange={(e) => setDoubtTopic(e.target.value)}
                  className="w-full rounded-lg border border-slate-700 bg-[#070B14] px-3 py-2 text-xs text-white focus:border-violet-500 focus:outline-none"
                >
                  {workspace.skills.map((s) => (
                    <option key={s.name} value={s.name}>
                      {s.name} ({s.level}%)
                    </option>
                  ))}
                  <option value={workspace.careerGoal}>{workspace.careerGoal}</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  Your Question
                </label>
                <textarea
                  rows={3}
                  value={doubtQuestion}
                  onChange={(e) => setDoubtQuestion(e.target.value)}
                  placeholder="e.g., When should I use chunk overlap in RAG vs semantic splitting?"
                  className="w-full rounded-lg border border-slate-700 bg-[#070B14] px-3 py-2 text-xs text-white placeholder-slate-500 focus:border-violet-500 focus:outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={solvingDoubt || !doubtQuestion.trim()}
                className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-violet-600 py-2 text-xs font-semibold text-white hover:bg-violet-500 transition-colors cursor-pointer disabled:opacity-50"
              >
                <Sparkles className="h-3.5 w-3.5" />
                <span>{solvingDoubt ? 'Explaining...' : 'Solve My Doubt'}</span>
              </button>
            </form>

            {doubtAnswer && (
              <div className="mt-4 rounded-xl border border-slate-800 bg-[#070B14] p-4 text-xs leading-relaxed text-slate-200 whitespace-pre-wrap">
                {doubtAnswer}
              </div>
            )}
          </section>

          {/* Skill Proficiency Tracker */}
          <section className="rounded-2xl border border-slate-800 bg-[#0D1322] p-6">
            <h2 className="font-display text-base font-semibold text-white">
              Acquired Skills &amp; Self-Assessment
            </h2>
            <p className="mt-1 text-xs text-slate-400">
              Adjust sliders as you practice or complete courses to update job matching.
            </p>

            <div className="mt-4 space-y-4">
              {workspace.skills.map((skill) => (
                <div key={skill.name}>
                  <div className="flex items-center justify-between text-xs mb-1">
                    <span className="font-medium text-slate-200">
                      {skill.name}
                      {skill.requiredForGoal && (
                        <span className="ml-1.5 text-blue-400">· Core</span>
                      )}
                    </span>
                    <span className="font-mono text-slate-300 tabular-nums">{skill.level}%</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    step={5}
                    value={skill.level}
                    onChange={(e) => handleSkillLevelChange(skill.name, Number(e.target.value))}
                    className="w-full accent-blue-600 cursor-pointer"
                  />
                </div>
              ))}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
