import { useState, type FormEvent } from 'react';
import { CheckCircle2, Circle, Sparkles } from 'lucide-react';
import { api } from '../lib/api';
import type { StudentWorkspace } from '../types/career';

interface RoadmapPageProps {
  workspace: StudentWorkspace;
  onWorkspaceUpdate: (ws: StudentWorkspace) => void;
}

export default function RoadmapPage({ workspace, onWorkspaceUpdate }: RoadmapPageProps) {
  const [cadenceFilter, setCadenceFilter] = useState<'All' | 'Weekly' | 'Monthly'>('All');
  const [focusNotes, setFocusNotes] = useState('');
  const [regenerating, setRegenerating] = useState(false);
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const allMilestones = workspace.roadmap.stages.flatMap((s) => s.milestones);
  const completedCount = allMilestones.filter((m) => m.completed).length;
  const totalCount = allMilestones.length;
  const overallPct = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;

  async function handleToggle(milestoneId: string) {
    setError(null);
    setTogglingId(milestoneId);
    try {
      const res = await api.toggleMilestone(milestoneId);
      onWorkspaceUpdate(res.workspace);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update milestone.');
    } finally {
      setTogglingId(null);
    }
  }

  async function handleRegenerate(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setRegenerating(true);
    try {
      const res = await api.regenerateRoadmap(focusNotes.trim() || undefined);
      onWorkspaceUpdate(res.workspace);
      setFocusNotes('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to regenerate roadmap.');
    } finally {
      setRegenerating(false);
    }
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-blue-400">02 · Personalized Roadmap</p>
          <h1 className="mt-1 font-display text-2xl font-bold text-white">
            {workspace.careerGoal} Roadmap
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Completing milestones automatically strengthens your mapped skills and updates Career
            Readiness.
          </p>
        </div>

        <div className="flex items-center gap-1 rounded-lg border border-slate-800 bg-[#0D1322] p-1 self-start">
          {(['All', 'Weekly', 'Monthly'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setCadenceFilter(tab)}
              className={`rounded-md px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                cadenceFilter === tab
                  ? 'bg-blue-600 text-white'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              {tab === 'All' ? 'All Goals' : `${tab} Goals`}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-rose-500/40 bg-rose-950/40 px-4 py-3 text-sm text-rose-200"
        >
          {error}
        </div>
      )}

      {/* Progress & Next Action Summary */}
      <section className="rounded-2xl border border-slate-800 bg-[#0D1322] p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="text-xs text-slate-400">Overall Roadmap Completion</div>
            <div className="mt-1 font-mono text-2xl font-bold text-white tabular-nums">
              {overallPct}% · {completedCount} of {totalCount} milestones completed
            </div>
          </div>
          <div className="text-left sm:text-right">
            <div className="text-xs text-blue-400 font-medium">Next Recommended Action</div>
            <div className="mt-1 text-sm text-slate-200">
              {workspace.roadmap.nextRecommendedAction}
            </div>
          </div>
        </div>

        <div className="h-2.5 w-full rounded-full bg-slate-800 overflow-hidden">
          <div
            className="h-full rounded-full bg-gradient-to-r from-blue-600 to-violet-500 transition-all duration-300"
            style={{ width: `${overallPct}%` }}
          />
        </div>

        <form
          onSubmit={handleRegenerate}
          className="flex flex-col sm:flex-row gap-3 border-t border-slate-800 pt-4"
        >
          <input
            type="text"
            value={focusNotes}
            onChange={(e) => setFocusNotes(e.target.value)}
            placeholder="Optional focus (e.g. 'Prepare for summer 2026 ML internships in 8 weeks')"
            className="flex-1 rounded-lg border border-slate-700 bg-[#070B14] px-3.5 py-2 text-sm text-white placeholder-slate-500 focus:border-blue-500 focus:outline-none"
          />
          <button
            type="submit"
            disabled={regenerating}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-violet-600 px-4 py-2 text-sm font-semibold text-white hover:bg-violet-500 transition-colors cursor-pointer disabled:opacity-60 whitespace-nowrap"
          >
            <Sparkles className="h-4 w-4" />
            <span>{regenerating ? 'Generating AI Roadmap...' : 'Regenerate with Gemini AI'}</span>
          </button>
        </form>
      </section>

      {/* 3 Stages: Beginner, Intermediate, Advanced */}
      <div className="space-y-6">
        {workspace.roadmap.stages.map((stage, stageIndex) => {
          const stageDone = stage.milestones.filter((m) => m.completed).length;
          const stageTotal = stage.milestones.length;
          const stagePct = stageTotal > 0 ? Math.round((stageDone / stageTotal) * 100) : 0;

          const visibleMilestones = stage.milestones.filter((m) =>
            cadenceFilter === 'All' ? true : m.cadence === cadenceFilter
          );

          return (
            <section
              key={stage.stage}
              className="rounded-2xl border border-slate-800 bg-[#0D1322] p-6"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-4">
                <div>
                  <div className="font-mono text-xs text-blue-400">
                    Stage 0{stageIndex + 1} · {stage.stage}
                  </div>
                  <h2 className="mt-1 font-display text-lg font-semibold text-white">
                    {stage.focus}
                  </h2>
                </div>
                <div className="font-mono text-sm font-semibold text-slate-300 tabular-nums shrink-0">
                  {stagePct}% ({stageDone}/{stageTotal})
                </div>
              </div>

              {visibleMilestones.length === 0 ? (
                <p className="mt-4 text-sm text-slate-400">
                  No {cadenceFilter.toLowerCase()} milestones in this stage. Switch filter to View
                  All Goals.
                </p>
              ) : (
                <ul className="mt-4 divide-y divide-slate-800/80">
                  {visibleMilestones.map((m) => (
                    <li key={m.id} className="py-4 first:pt-2 last:pb-1">
                      <button
                        type="button"
                        disabled={togglingId === m.id}
                        onClick={() => handleToggle(m.id)}
                        className="w-full flex items-start gap-3.5 text-left group cursor-pointer"
                      >
                        {m.completed ? (
                          <CheckCircle2 className="h-5 w-5 text-emerald-400 shrink-0 mt-0.5" />
                        ) : (
                          <Circle className="h-5 w-5 text-slate-500 group-hover:text-blue-400 shrink-0 mt-0.5" />
                        )}
                        <div className="flex-1 min-w-0">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span
                              className={`text-sm font-medium ${
                                m.completed
                                  ? 'text-slate-400 line-through'
                                  : 'text-white group-hover:text-blue-300'
                              }`}
                            >
                              {m.title}
                            </span>
                            <span className="font-mono text-xs text-slate-400 tabular-nums">
                              {m.cadence} · {m.timeframe}
                            </span>
                          </div>
                          <p className="mt-1 text-xs leading-relaxed text-slate-400">
                            {m.description}
                          </p>
                          {m.skills.length > 0 && (
                            <p className="mt-1.5 text-xs text-blue-300/90">
                              Skills: {m.skills.join(' · ')}
                            </p>
                          )}
                        </div>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          );
        })}
      </div>
    </div>
  );
}
