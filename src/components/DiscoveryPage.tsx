import { useState, type FormEvent } from 'react';
import { ArrowRight, CheckCircle2, Compass, Sparkles } from 'lucide-react';
import { CAREER_TRACKS } from '../data/careerCatalog';
import { api } from '../lib/api';
import type { AppPage, StudentWorkspace } from '../types/career';

interface DiscoveryPageProps {
  workspace: StudentWorkspace;
  onWorkspaceUpdate: (ws: StudentWorkspace) => void;
  onNavigate: (page: AppPage) => void;
}

const QUIZ_QUESTIONS = [
  {
    id: 'enjoyment',
    prompt: 'Which type of project energizes you the most?',
    options: [
      'Training models, prompts, and intelligent reasoning systems',
      'Designing sleek user interfaces and end-to-end web apps',
      'Uncovering patterns in datasets and running experiments',
      'Talking to users, scoping features, and shipping product launches',
      'Hardening systems, analyzing logs, and finding security flaws',
      'Automating servers, containers, and reliable cloud pipelines',
    ],
  },
  {
    id: 'problemStyle',
    prompt: 'How do you naturally approach hard technical problems?',
    options: [
      'Iterate on hypotheses with benchmarks and evaluation metrics',
      'Break architecture into clean APIs, schemas, and modular UI components',
      'Formulate statistical tests and visualize distributions',
      'Prioritize user pain points and align cross-functional tradeoffs',
      'Trace packets, permissions, and adversarial edge cases',
    ],
  },
  {
    id: 'mathComfort',
    prompt: 'How comfortable are you with linear algebra, probability, and statistics?',
    options: [
      'Very comfortable — I enjoy math-heavy modeling and optimization',
      'Comfortable with applied stats and metrics, prefer practical implementation',
      'Prefer software architecture, product logic, or infrastructure over math',
    ],
  },
  {
    id: 'teamRole',
    prompt: 'During a hackathon or group project, which seat do you take?',
    options: [
      'AI / ML pipeline & model integration engineer',
      'Full-stack builder wiring frontend & backend APIs',
      'Data & analytics lead turning raw data into insights',
      'Product lead defining scope, UX flow, and demo pitch',
      'Cloud, DevOps & security lead handling deployment and reliability',
    ],
  },
  {
    id: 'impact',
    prompt: 'What kind of outcome makes you proudest to show recruiters?',
    options: [
      'An AI assistant or predictive system evaluated with real accuracy benchmarks',
      'A fast, polished web product live on the internet with real users',
      'An analytical case study explaining retention, forecasting, or risk',
      'A documented product teardown or launched MVP backed by user research',
      'A hardened service, security audit tool, or automated CI/CD cluster',
    ],
  },
];

export default function DiscoveryPage({
  workspace,
  onWorkspaceUpdate,
  onNavigate,
}: DiscoveryPageProps) {
  const [answers, setAnswers] = useState<Record<string, string>>(
    workspace.assessmentResult?.answers || {}
  );
  const [analyzing, setAnalyzing] = useState(false);
  const [switchingGoal, setSwitchingGoal] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [statusNote, setStatusNote] = useState<string | null>(null);

  const allAnswered = QUIZ_QUESTIONS.every((q) => Boolean(answers[q.id]));

  async function handleRunAssessment(e: FormEvent) {
    e.preventDefault();
    if (!allAnswered) {
      setError('Please answer all 5 assessment questions before generating recommendations.');
      return;
    }
    setError(null);
    setStatusNote(null);
    setAnalyzing(true);
    try {
      const res = await api.runDiscoveryQuiz(answers);
      onWorkspaceUpdate(res.workspace);
      setStatusNote('Assessment complete. Top 3 career paths updated below.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to analyze assessment.');
    } finally {
      setAnalyzing(false);
    }
  }

  async function handleSelectGoal(goalTitle: string) {
    setError(null);
    setStatusNote(null);
    setSwitchingGoal(goalTitle);
    try {
      const res = await api.setCareerGoal(goalTitle);
      onWorkspaceUpdate(res.workspace);
      setStatusNote(
        `CareerOS synced to "${goalTitle}". Your skills, roadmap, courses, projects, and job matches have updated.`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update career goal.');
    } finally {
      setSwitchingGoal(null);
    }
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-blue-400">01 · Career Discovery</p>
          <h1 className="mt-1 font-display text-2xl font-bold text-white">
            Find your highest-fit career path
          </h1>
          <p className="mt-1 text-sm text-slate-400 max-w-2xl">
            Complete the interactive assessment to get AI-powered career recommendations, or switch
            your active CareerOS track directly below.
          </p>
        </div>
        <div className="text-xs text-slate-400">
          Active Goal: <span className="font-semibold text-white">{workspace.careerGoal}</span>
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

      {statusNote && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-500/40 bg-emerald-950/30 px-4 py-3 text-sm text-emerald-200">
          <span>{statusNote}</span>
          <button
            type="button"
            onClick={() => onNavigate('roadmap')}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-white underline underline-offset-4 cursor-pointer"
          >
            <span>Open Updated Roadmap</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* AI Assessment Results (if available) */}
      {workspace.assessmentResult && (
        <section className="rounded-2xl border border-blue-500/30 bg-[#0D1426] p-6 lg:p-8 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-blue-400">
              <Sparkles className="h-4 w-4" />
              <h2 className="font-display text-lg font-semibold text-white">
                Personalized Career Recommendations
              </h2>
            </div>
            <span className="font-mono text-xs text-slate-400">
              Updated {workspace.assessmentResult.completedAt.slice(0, 10)}
            </span>
          </div>

          <p className="text-sm leading-relaxed text-slate-300">
            {workspace.assessmentResult.summary}
          </p>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            {workspace.assessmentResult.recommendedPaths.map((rec) => {
              const isActive =
                rec.title.toLowerCase() === workspace.careerGoal.toLowerCase();
              return (
                <div
                  key={rec.title}
                  className="flex flex-col justify-between rounded-xl border border-slate-800 bg-[#070B14] p-5"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-xs font-semibold text-blue-400 tabular-nums">
                        {rec.matchPercent}% Fit
                      </span>
                      {isActive && (
                        <span className="text-xs font-medium text-emerald-400">
                          Active Goal
                        </span>
                      )}
                    </div>
                    <h3 className="mt-2 font-display text-lg font-semibold text-white">
                      {rec.title}
                    </h3>
                    <p className="mt-2 text-xs leading-relaxed text-slate-300">
                      {rec.summary}
                    </p>
                    <div className="mt-4">
                      <div className="text-xs font-medium text-slate-400">Required Skills</div>
                      <p className="mt-1 text-xs text-slate-200">
                        {rec.requiredSkills.join(' · ')}
                      </p>
                    </div>
                    <div className="mt-3">
                      <div className="text-xs font-medium text-slate-400">Future Opportunities</div>
                      <p className="mt-1 text-xs text-slate-300">{rec.futureOutlook}</p>
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={isActive || switchingGoal === rec.title}
                    onClick={() => handleSelectGoal(rec.title)}
                    className={`mt-5 w-full rounded-lg py-2 text-xs font-semibold transition-colors cursor-pointer ${
                      isActive
                        ? 'border border-emerald-500/40 bg-emerald-950/30 text-emerald-300 cursor-default'
                        : 'bg-blue-600 text-white hover:bg-blue-500 disabled:opacity-60'
                    }`}
                  >
                    {isActive
                      ? 'Selected as Career Goal'
                      : switchingGoal === rec.title
                        ? 'Syncing Ecosystem...'
                        : 'Set as My Career Goal'}
                  </button>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Interactive Quiz */}
      <form
        onSubmit={handleRunAssessment}
        className="rounded-2xl border border-slate-800 bg-[#0D1322] p-6 lg:p-8 space-y-7"
      >
        <div className="flex items-center justify-between gap-4 border-b border-slate-800 pb-4">
          <div className="flex items-center gap-2">
            <Compass className="h-5 w-5 text-blue-400" />
            <h2 className="font-display text-lg font-semibold text-white">
              Interactive Career Assessment Quiz
            </h2>
          </div>
          <span className="font-mono text-xs text-slate-400 tabular-nums">
            {Object.keys(answers).filter((k) => QUIZ_QUESTIONS.some((q) => q.id === k)).length} /{' '}
            {QUIZ_QUESTIONS.length} answered
          </span>
        </div>

        <div className="space-y-6">
          {QUIZ_QUESTIONS.map((q, idx) => (
            <div key={q.id} className="space-y-3">
              <div className="text-sm font-medium text-white">
                0{idx + 1}. {q.prompt}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {q.options.map((opt) => {
                  const selected = answers[q.id] === opt;
                  return (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => setAnswers((prev) => ({ ...prev, [q.id]: opt }))}
                      className={`rounded-xl border px-4 py-3 text-left text-xs leading-relaxed transition-colors cursor-pointer ${
                        selected
                          ? 'border-blue-500 bg-blue-600/15 text-white'
                          : 'border-slate-800 bg-[#070B14] text-slate-300 hover:border-slate-700'
                      }`}
                    >
                      {opt}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>

        <div className="flex items-center justify-end border-t border-slate-800 pt-5">
          <button
            type="submit"
            disabled={analyzing || !allAnswered}
            className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-6 py-2.5 text-sm font-semibold text-white hover:bg-blue-500 transition-colors cursor-pointer disabled:opacity-50"
          >
            <Sparkles className="h-4 w-4" />
            <span>
              {analyzing
                ? 'Analyzing Profile with Gemini AI...'
                : 'Generate Personalized Career Matches'}
            </span>
          </button>
        </div>
      </form>

      {/* Explore All Core Career Tracks */}
      <section className="space-y-4">
        <h2 className="font-display text-lg font-semibold text-white">
          Or Switch Career Track Directly
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {CAREER_TRACKS.map((track) => {
            const isActive =
              track.goal.toLowerCase() === workspace.careerGoal.toLowerCase();
            return (
              <div
                key={track.goal}
                className="flex flex-col justify-between rounded-xl border border-slate-800 bg-[#0D1322] p-5"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <h3 className="font-display text-base font-semibold text-white">
                      {track.goal}
                    </h3>
                    {isActive && <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />}
                  </div>
                  <p className="mt-2 text-xs leading-relaxed text-slate-400">
                    {track.description}
                  </p>
                  <p className="mt-3 text-xs text-slate-300">
                    Core skills: {track.coreSkills.slice(0, 4).map((s) => s.name).join(' · ')}
                  </p>
                </div>

                <button
                  type="button"
                  disabled={isActive || switchingGoal === track.goal}
                  onClick={() => handleSelectGoal(track.goal)}
                  className={`mt-4 w-full rounded-lg py-2 text-xs font-semibold transition-colors cursor-pointer ${
                    isActive
                      ? 'border border-emerald-500/30 bg-emerald-950/20 text-emerald-300'
                      : 'border border-slate-700 bg-[#070B14] text-slate-200 hover:border-blue-500 hover:text-white'
                  }`}
                >
                  {isActive
                    ? 'Active Track'
                    : switchingGoal === track.goal
                      ? 'Syncing...'
                      : 'Activate Track'}
                </button>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
