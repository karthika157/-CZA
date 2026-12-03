import { useState } from 'react';
import { Bookmark, BookmarkCheck, ExternalLink, Search } from 'lucide-react';
import { OPPORTUNITY_CATALOG, findCareerTrack } from '../data/careerCatalog';
import { api, safeHref } from '../lib/api';
import type { OpportunityItem, StudentWorkspace } from '../types/career';

interface OpportunitiesPageProps {
  workspace: StudentWorkspace;
  onWorkspaceUpdate: (ws: StudentWorkspace) => void;
}

export default function OpportunitiesPage({
  workspace,
  onWorkspaceUpdate,
}: OpportunitiesPageProps) {
  const [category, setCategory] = useState<'All' | OpportunityItem['category'] | 'Saved'>('All');
  const [recommendedOnly, setRecommendedOnly] = useState(false);
  const [query, setQuery] = useState('');
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const track = findCareerTrack(workspace.careerGoal);
  const studentSkillSet = new Set(
    workspace.skills.filter((s) => s.level >= 40).map((s) => s.name.toLowerCase())
  );

  const filtered = OPPORTUNITY_CATALOG.filter((opp) => {
    if (category === 'Saved' && !workspace.savedOpportunityIds.includes(opp.id)) {
      return false;
    }
    if (category !== 'All' && category !== 'Saved' && opp.category !== category) {
      return false;
    }
    if (
      recommendedOnly &&
      !opp.relevantGoals.some((g) => g.toLowerCase() === track.goal.toLowerCase())
    ) {
      return false;
    }
    if (query.trim()) {
      const q = query.trim().toLowerCase();
      return (
        opp.title.toLowerCase().includes(q) ||
        opp.organization.toLowerCase().includes(q) ||
        opp.requiredSkills.some((s) => s.toLowerCase().includes(q))
      );
    }
    return true;
  });

  async function handleToggleSave(id: string) {
    setError(null);
    setTogglingId(id);
    try {
      const res = await api.toggleOpportunity(id);
      onWorkspaceUpdate(res.workspace);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save opportunity.');
    } finally {
      setTogglingId(null);
    }
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-blue-400">05 · Opportunities Hub</p>
          <h1 className="mt-1 font-display text-2xl font-bold text-white">
            Hackathons, Internships &amp; Student Programs
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Legitimate global student programs alongside clearly marked sample internship postings,
            matched against your skills.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setRecommendedOnly((v) => !v)}
          className={`rounded-lg border px-4 py-2 text-xs font-medium transition-colors cursor-pointer self-start ${
            recommendedOnly
              ? 'border-blue-500/50 bg-blue-600/15 text-blue-200'
              : 'border-slate-700 bg-[#0D1322] text-slate-300'
          }`}
        >
          {recommendedOnly ? `Filtered for ${track.shortLabel}` : 'Show All Tracks'}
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

      {/* Filters & Search */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-1 rounded-lg border border-slate-800 bg-[#0D1322] p-1 w-fit">
          {(['All', 'Internship', 'Hackathon', 'Competition', 'Workshop', 'Saved'] as const).map(
            (tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setCategory(tab)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  category === tab
                    ? 'bg-blue-600 text-white'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {tab}
                {tab === 'Saved' ? ` (${workspace.savedOpportunityIds.length})` : ''}
              </button>
            )
          )}
        </div>

        <div className="relative w-full md:w-72">
          <Search className="h-4 w-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by title, org, or skill..."
            className="w-full rounded-lg border border-slate-800 bg-[#0D1322] pl-9 pr-3.5 py-2 text-xs text-white placeholder-slate-500 focus:border-blue-500 focus:outline-none"
          />
        </div>
      </div>

      {/* Cards Grid */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-slate-800 bg-[#0D1322] p-10 text-center text-sm text-slate-400">
          No opportunities match your current filter. Try clearing the search or viewing All
          categories.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {filtered.map((opp) => {
            const saved = workspace.savedOpportunityIds.includes(opp.id);
            const href = safeHref(opp.applyUrl);
            const isRecommended = opp.relevantGoals.some(
              (g) => g.toLowerCase() === track.goal.toLowerCase()
            );

            return (
              <article
                key={opp.id}
                className="flex flex-col justify-between rounded-2xl border border-slate-800 bg-[#0D1322] p-6"
              >
                <div>
                  <div className="flex items-start justify-between gap-4">
                    <div className="text-xs text-slate-400">
                      {opp.category} · {opp.organization} · {opp.location}
                      {isRecommended ? ' · Recommended' : ''}
                    </div>
                    <button
                      type="button"
                      disabled={togglingId === opp.id}
                      onClick={() => handleToggleSave(opp.id)}
                      className={`inline-flex items-center gap-1 text-xs font-medium cursor-pointer shrink-0 ${
                        saved ? 'text-blue-400' : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      {saved ? (
                        <BookmarkCheck className="h-4 w-4" />
                      ) : (
                        <Bookmark className="h-4 w-4" />
                      )}
                      <span>{saved ? 'Saved' : 'Save'}</span>
                    </button>
                  </div>

                  <h2 className="mt-2 font-display text-lg font-semibold text-white">
                    {opp.title}
                  </h2>
                  <p className="mt-2 text-xs leading-relaxed text-slate-300">
                    {opp.description}
                  </p>

                  <div className="mt-4 space-y-1.5 text-xs">
                    <div>
                      <span className="text-slate-400">Eligibility: </span>
                      <span className="text-slate-200">{opp.eligibility}</span>
                    </div>
                    <div>
                      <span className="text-slate-400">Skills: </span>
                      {opp.requiredSkills.map((s, idx) => {
                        const hasSkill = studentSkillSet.has(s.toLowerCase());
                        return (
                          <span key={s}>
                            <span className={hasSkill ? 'text-emerald-400' : 'text-slate-300'}>
                              {s}
                              {hasSkill ? ' (Matched)' : ''}
                            </span>
                            {idx < opp.requiredSkills.length - 1 ? ' · ' : ''}
                          </span>
                        );
                      })}
                    </div>
                  </div>
                </div>

                <div className="mt-5 flex items-center justify-between border-t border-slate-800 pt-4">
                  <span className="font-mono text-xs text-amber-400 tabular-nums">
                    Deadline: {opp.deadline}
                  </span>
                  {href && (
                    <a
                      href={href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-blue-500"
                    >
                      <span>{opp.isDemoListing ? 'View Sample Post' : 'Apply / Details'}</span>
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
