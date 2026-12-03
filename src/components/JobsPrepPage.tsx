import { useState, type FormEvent } from 'react';
import { Briefcase, CheckCircle2, MessageSquare, Sparkles, Trash2 } from 'lucide-react';
import { JOB_CATALOG, findCareerTrack } from '../data/careerCatalog';
import { api } from '../lib/api';
import type { ApplicationStatus, JobListing, StudentWorkspace } from '../types/career';

interface JobsPrepPageProps {
  workspace: StudentWorkspace;
  onWorkspaceUpdate: (ws: StudentWorkspace) => void;
}

export default function JobsPrepPage({ workspace, onWorkspaceUpdate }: JobsPrepPageProps) {
  const [tab, setTab] = useState<'roles' | 'tracker' | 'interview'>('roles');
  const [selectedRole, setSelectedRole] = useState<JobListing>(JOB_CATALOG[0]);
  const [prepLoading, setPrepLoading] = useState(false);
  const [prepData, setPrepData] = useState<{
    technicalQuestions: { question: string; focusArea: string; hint: string }[];
    hrQuestions: { question: string; whatInterviewersLookFor: string }[];
    resumeFeedback: string[];
  } | null>(null);

  const [activeQuestion, setActiveQuestion] = useState('');
  const [practiceAnswer, setPracticeAnswer] = useState('');
  const [evaluating, setEvaluating] = useState(false);
  const [evaluation, setEvaluation] = useState<{
    strengths: string;
    improvements: string;
    revisedSample: string;
  } | null>(null);
  const [error, setError] = useState<string | null>(null);

  const track = findCareerTrack(workspace.careerGoal);
  const studentSkillMap = new Map(
    workspace.skills.map((s) => [s.name.toLowerCase(), s.level])
  );

  const sortedJobs = [...JOB_CATALOG].sort((a, b) => {
    const aGoal = a.relevantGoals.some((g) => g.toLowerCase() === track.goal.toLowerCase()) ? 1 : 0;
    const bGoal = b.relevantGoals.some((g) => g.toLowerCase() === track.goal.toLowerCase()) ? 1 : 0;
    return bGoal - aGoal;
  });

  function computeJobMatch(job: JobListing) {
    const matched: string[] = [];
    const missing: string[] = [];
    for (const req of job.requiredSkills) {
      const lvl = studentSkillMap.get(req.toLowerCase()) ?? 0;
      if (lvl >= 50) matched.push(req);
      else missing.push(req);
    }
    const pct = Math.round((matched.length / Math.max(1, job.requiredSkills.length)) * 100);
    return { matched, missing, pct };
  }

  async function handleTrackApplication(job: JobListing, status: ApplicationStatus) {
    setError(null);
    try {
      const res = await api.upsertApplication({
        jobId: job.id,
        title: job.title,
        company: job.company,
        status,
      });
      onWorkspaceUpdate(res.workspace);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update application tracker.');
    }
  }

  async function handleUpdateTrackedStatus(
    appId: string,
    jobId: string,
    title: string,
    company: string,
    status: ApplicationStatus
  ) {
    setError(null);
    try {
      const res = await api.upsertApplication({ jobId, title, company, status });
      onWorkspaceUpdate(res.workspace);
    } catch (err) {
      setError(err instanceof Error ? err.message : `Unable to update ${appId}.`);
    }
  }

  async function handleDeleteApp(appId: string) {
    setError(null);
    try {
      const res = await api.deleteApplication(appId);
      onWorkspaceUpdate(res.workspace);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to remove application.');
    }
  }

  async function handleStartInterviewPrep(job: JobListing) {
    setSelectedRole(job);
    setTab('interview');
    setError(null);
    setEvaluation(null);
    setPrepLoading(true);
    try {
      const res = await api.generateInterviewPrep({
        roleTitle: job.title,
        companyName: job.company,
        requiredSkills: job.requiredSkills,
      });
      setPrepData(res.prep);
      if (res.prep.technicalQuestions.length > 0) {
        setActiveQuestion(res.prep.technicalQuestions[0].question);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to generate interview prep.');
    } finally {
      setPrepLoading(false);
    }
  }

  async function handleEvaluateAnswer(e: FormEvent) {
    e.preventDefault();
    if (!activeQuestion.trim() || !practiceAnswer.trim()) return;
    setError(null);
    setEvaluating(true);
    try {
      const res = await api.evaluateInterviewAnswer(activeQuestion, practiceAnswer.trim());
      setEvaluation(res.evaluation);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to evaluate interview answer.');
    } finally {
      setEvaluating(false);
    }
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-blue-400">07 · Internships &amp; Jobs</p>
          <h1 className="mt-1 font-display text-2xl font-bold text-white">
            Role Matching &amp; AI Interview Preparation
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Compare your skills against sample entry-level roles, track applications, and practice
            technical and HR interviews.
          </p>
        </div>

        <div className="flex items-center gap-1 rounded-lg border border-slate-800 bg-[#0D1322] p-1 self-start">
          {([
            ['roles', `Matched Roles (${sortedJobs.length})`],
            ['tracker', `Applications (${workspace.applications.length})`],
            ['interview', 'AI Interview Lab'],
          ] as const).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setTab(key)}
              className={`rounded-md px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                tab === key ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              {label}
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

      {tab === 'roles' && (
        <div className="space-y-4">
          <div className="rounded-xl border border-slate-800 bg-[#0A101D] px-4 py-3 text-xs text-slate-400">
            Note: Role postings below are clearly labeled Demo Internship &amp; New-Grad Listings
            designed to demonstrate real skill-gap matching, application tracking, and AI interview
            preparation.
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {sortedJobs.map((job) => {
              const { matched, missing, pct } = computeJobMatch(job);
              const existingApp = workspace.applications.find((a) => a.jobId === job.id);

              return (
                <article
                  key={job.id}
                  className="flex flex-col justify-between rounded-2xl border border-slate-800 bg-[#0D1322] p-6"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="text-slate-400">
                        {job.company} · {job.type} · {job.location}
                      </span>
                      <span
                        className={`font-mono font-semibold tabular-nums ${
                          pct >= 75
                            ? 'text-emerald-400'
                            : pct >= 50
                              ? 'text-blue-400'
                              : 'text-amber-400'
                        }`}
                      >
                        {pct}% skill match
                      </span>
                    </div>

                    <h2 className="mt-2 font-display text-lg font-semibold text-white">
                      {job.title}
                    </h2>
                    <p className="mt-2 text-xs leading-relaxed text-slate-300">
                      {job.description}
                    </p>

                    <div className="mt-4 space-y-1.5 text-xs">
                      <div>
                        <span className="text-slate-400">Compensation: </span>
                        <span className="font-mono text-slate-200">{job.compensation}</span>
                        <span className="text-slate-500"> · Deadline {job.deadline}</span>
                      </div>
                      {matched.length > 0 && (
                        <div className="text-emerald-400">
                          Matched: {matched.join(' · ')}
                        </div>
                      )}
                      {missing.length > 0 && (
                        <div className="text-amber-300">
                          Needs strengthening: {missing.join(' · ')}
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-slate-800 pt-4">
                    <div className="flex items-center gap-2">
                      {existingApp ? (
                        <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-400">
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          <span>Status: {existingApp.status}</span>
                        </span>
                      ) : (
                        <>
                          <button
                            type="button"
                            onClick={() => handleTrackApplication(job, 'Saved')}
                            className="rounded-lg border border-slate-700 px-3 py-1.5 text-xs font-medium text-slate-200 hover:border-blue-500 cursor-pointer"
                          >
                            Save Role
                          </button>
                          <button
                            type="button"
                            onClick={() => handleTrackApplication(job, 'Applied')}
                            className="rounded-lg border border-blue-500/40 bg-blue-600/15 px-3 py-1.5 text-xs font-medium text-blue-200 hover:bg-blue-600/25 cursor-pointer"
                          >
                            Mark Applied
                          </button>
                        </>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => handleStartInterviewPrep(job)}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-violet-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-violet-500 cursor-pointer"
                    >
                      <Sparkles className="h-3.5 w-3.5" />
                      <span>Prep Interview</span>
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      )}

      {tab === 'tracker' && (
        <section className="rounded-2xl border border-slate-800 bg-[#0D1322] overflow-hidden">
          {workspace.applications.length === 0 ? (
            <div className="p-12 text-center">
              <Briefcase className="h-9 w-9 text-slate-500 mx-auto mb-3" />
              <p className="text-sm text-slate-300">
                No tracked applications yet. Save or mark a role Applied in the Matched Roles tab.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-800 text-xs text-slate-400">
                    <th className="py-3.5 px-5 font-medium">Role &amp; Company</th>
                    <th className="py-3.5 px-4 font-medium">Updated</th>
                    <th className="py-3.5 px-4 font-medium">Status</th>
                    <th className="py-3.5 px-5 font-medium text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/80 text-sm">
                  {workspace.applications.map((app) => (
                    <tr key={app.id} className="hover:bg-slate-800/30">
                      <td className="py-3.5 px-5">
                        <div className="font-medium text-white">{app.title}</div>
                        <div className="text-xs text-slate-400">{app.company}</div>
                      </td>
                      <td className="py-3.5 px-4 font-mono text-xs text-slate-400 tabular-nums">
                        {app.appliedAt}
                      </td>
                      <td className="py-3.5 px-4">
                        <select
                          value={app.status}
                          onChange={(e) =>
                            handleUpdateTrackedStatus(
                              app.id,
                              app.jobId,
                              app.title,
                              app.company,
                              e.target.value as ApplicationStatus
                            )
                          }
                          className="rounded-lg border border-slate-700 bg-[#070B14] px-2.5 py-1.5 text-xs text-white focus:border-blue-500 focus:outline-none"
                        >
                          <option value="Saved">Saved</option>
                          <option value="Applied">Applied</option>
                          <option value="Interviewing">Interviewing</option>
                          <option value="Offer">Offer</option>
                          <option value="Rejected">Rejected</option>
                        </select>
                      </td>
                      <td className="py-3.5 px-5 text-right">
                        <button
                          type="button"
                          onClick={() => handleDeleteApp(app.id)}
                          className="p-1.5 text-slate-500 hover:text-rose-400 cursor-pointer"
                          aria-label="Remove application"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {tab === 'interview' && (
        <div className="space-y-6">
          <div className="rounded-2xl border border-slate-800 bg-[#0D1322] p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex-1">
              <label className="block text-xs font-medium text-slate-400 mb-1.5">
                Target Role for Mock Interview &amp; Resume Audit
              </label>
              <select
                value={selectedRole.id}
                onChange={(e) => {
                  const found = JOB_CATALOG.find((j) => j.id === e.target.value);
                  if (found) setSelectedRole(found);
                }}
                className="w-full max-w-lg rounded-lg border border-slate-700 bg-[#070B14] px-3.5 py-2 text-sm text-white focus:border-blue-500 focus:outline-none"
              >
                {sortedJobs.map((j) => (
                  <option key={j.id} value={j.id}>
                    {j.title} — {j.company}
                  </option>
                ))}
              </select>
            </div>
            <button
              type="button"
              disabled={prepLoading}
              onClick={() => handleStartInterviewPrep(selectedRole)}
              className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-xs font-semibold text-white hover:bg-blue-500 cursor-pointer disabled:opacity-60 whitespace-nowrap self-start sm:self-end"
            >
              <Sparkles className="h-4 w-4" />
              <span>
                {prepLoading ? 'Generating Interview Kit...' : 'Generate Questions & Resume Audit'}
              </span>
            </button>
          </div>

          {prepData && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-6 space-y-6">
                <section className="rounded-2xl border border-slate-800 bg-[#0D1322] p-6 space-y-4">
                  <h2 className="font-display text-base font-semibold text-white">
                    Technical Interview Questions
                  </h2>
                  <div className="space-y-3">
                    {prepData.technicalQuestions.map((item, idx) => (
                      <div
                        key={idx}
                        className="rounded-xl border border-slate-800 bg-[#070B14] p-4 space-y-2"
                      >
                        <div className="text-xs text-blue-400">
                          Tech Q{idx + 1} · {item.focusArea}
                        </div>
                        <p className="text-sm font-medium text-white">{item.question}</p>
                        <p className="text-xs text-slate-400">Tip: {item.hint}</p>
                        <button
                          type="button"
                          onClick={() => {
                            setActiveQuestion(item.question);
                            setEvaluation(null);
                          }}
                          className="text-xs font-medium text-violet-400 hover:text-violet-300 cursor-pointer"
                        >
                          Practice this question &rarr;
                        </button>
                      </div>
                    ))}
                  </div>
                </section>

                <section className="rounded-2xl border border-slate-800 bg-[#0D1322] p-6 space-y-4">
                  <h2 className="font-display text-base font-semibold text-white">
                    HR &amp; Behavioral Questions
                  </h2>
                  <div className="space-y-3">
                    {prepData.hrQuestions.map((item, idx) => (
                      <div
                        key={idx}
                        className="rounded-xl border border-slate-800 bg-[#070B14] p-4 space-y-2"
                      >
                        <p className="text-sm font-medium text-white">{item.question}</p>
                        <p className="text-xs text-slate-400">
                          What interviewers look for: {item.whatInterviewersLookFor}
                        </p>
                        <button
                          type="button"
                          onClick={() => {
                            setActiveQuestion(item.question);
                            setEvaluation(null);
                          }}
                          className="text-xs font-medium text-violet-400 hover:text-violet-300 cursor-pointer"
                        >
                          Practice this question &rarr;
                        </button>
                      </div>
                    ))}
                  </div>
                </section>
              </div>

              <div className="lg:col-span-6 space-y-6">
                <section className="rounded-2xl border border-slate-800 bg-[#0D1322] p-6">
                  <h2 className="font-display text-base font-semibold text-white">
                    AI Resume Feedback for This Role
                  </h2>
                  <ul className="mt-3 space-y-2.5 text-xs leading-relaxed text-slate-300 list-disc pl-4">
                    {prepData.resumeFeedback.map((fb, idx) => (
                      <li key={idx}>{fb}</li>
                    ))}
                  </ul>
                </section>

                <section className="rounded-2xl border border-violet-500/30 bg-[#0D1322] p-6 space-y-4">
                  <div className="flex items-center gap-2 text-violet-300">
                    <MessageSquare className="h-4 w-4" />
                    <h2 className="font-display text-base font-semibold text-white">
                      Practice Answer Evaluator
                    </h2>
                  </div>

                  <form onSubmit={handleEvaluateAnswer} className="space-y-3">
                    <div>
                      <label className="block text-xs font-medium text-slate-300 mb-1">
                        Selected Question
                      </label>
                      <input
                        type="text"
                        value={activeQuestion}
                        onChange={(e) => setActiveQuestion(e.target.value)}
                        className="w-full rounded-lg border border-slate-700 bg-[#070B14] px-3 py-2 text-xs text-white focus:border-violet-500 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-300 mb-1">
                        Your Practice Response
                      </label>
                      <textarea
                        rows={5}
                        value={practiceAnswer}
                        onChange={(e) => setPracticeAnswer(e.target.value)}
                        placeholder="Draft your STAR story or technical explanation..."
                        className="w-full rounded-lg border border-slate-700 bg-[#070B14] px-3 py-2 text-xs text-white placeholder-slate-500 focus:border-violet-500 focus:outline-none"
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={evaluating || !practiceAnswer.trim()}
                      className="w-full rounded-lg bg-violet-600 py-2 text-xs font-semibold text-white hover:bg-violet-500 cursor-pointer disabled:opacity-50"
                    >
                      {evaluating ? 'Reviewing Answer...' : 'Get AI Coaching Feedback'}
                    </button>
                  </form>

                  {evaluation && (
                    <div className="space-y-3 rounded-xl border border-slate-800 bg-[#070B14] p-4 text-xs leading-relaxed">
                      <div>
                        <span className="font-semibold text-emerald-400">Strengths: </span>
                        <span className="text-slate-200">{evaluation.strengths}</span>
                      </div>
                      <div>
                        <span className="font-semibold text-amber-300">Improvements: </span>
                        <span className="text-slate-200">{evaluation.improvements}</span>
                      </div>
                      <div>
                        <span className="font-semibold text-blue-300">Sharper Framing: </span>
                        <p className="mt-1 text-slate-300">{evaluation.revisedSample}</p>
                      </div>
                    </div>
                  )}
                </section>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
