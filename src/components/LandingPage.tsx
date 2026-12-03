import { useState } from 'react';
import { ArrowRight, CheckCircle2, Compass, Layers, Sparkles } from 'lucide-react';
import { CAREER_TRACKS } from '../data/careerCatalog';

interface LandingPageProps {
  onGetStarted: () => void;
  onSignIn: () => void;
  onDemoLogin: () => Promise<void>;
  demoLoading: boolean;
}

const BUILDING_BLOCKS = [
  {
    num: '01',
    title: 'Discover',
    subtitle: 'Find Your Career Path',
    description:
      'Interactive assessment analyzing your strengths, technical preferences, and academic major to recommend aligned career tracks.',
  },
  {
    num: '02',
    title: 'Roadmap',
    subtitle: 'Know What Comes Next',
    description:
      'Structured Beginner, Intermediate, and Advanced stages broken into weekly and monthly milestones with live readiness tracking.',
  },
  {
    num: '03',
    title: 'Learn & Upskill',
    subtitle: 'Learn the Right Skills',
    description:
      'Curated real-world courses, certifications, and an AI doubt-solving tutor synced to the exact skills your target role demands.',
  },
  {
    num: '04',
    title: 'Build & Showcase',
    subtitle: 'Turn Knowledge Into Projects',
    description:
      'Guided project ideas, portfolio showcase, and AI-generated resume bullet points and LinkedIn descriptions for every build.',
  },
  {
    num: '05',
    title: 'Opportunities',
    subtitle: 'Hackathons & Programs',
    description:
      'Discover global hackathons, open-source mentorships, and competitions with clear eligibility, deadlines, and skill matching.',
  },
  {
    num: '06',
    title: 'Professional Identity',
    subtitle: 'Build Your Personal Brand',
    description:
      'ATS-ready resume builder, portfolio generator, professional bio writer, and tailored LinkedIn optimization suggestions.',
  },
  {
    num: '07',
    title: 'Internships & Jobs',
    subtitle: 'Become Interview Ready',
    description:
      'Compare your skills against real role requirements, track applications, and practice technical and HR mock interviews.',
  },
  {
    num: '08',
    title: 'AI Career Agent',
    subtitle: 'Central Career Intelligence',
    description:
      'One persistent AI advisor that reads your skills, roadmap, projects, and deadlines to coordinate every step.',
  },
];

export default function LandingPage({
  onGetStarted,
  onSignIn,
  onDemoLogin,
  demoLoading,
}: LandingPageProps) {
  const [selectedGoal, setSelectedGoal] = useState(CAREER_TRACKS[0].goal);
  const [heroImgFailed, setHeroImgFailed] = useState(false);

  const activeTrack =
    CAREER_TRACKS.find((t) => t.goal === selectedGoal) ?? CAREER_TRACKS[0];

  return (
    <div className="min-h-screen bg-[#070B14] text-slate-100">
      {/* Strict 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-30 border-b border-slate-800/80 bg-[#070B14]/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-8 px-6 py-4">
          <a
            href="#top"
            className="font-display text-lg font-bold tracking-tight text-white whitespace-nowrap shrink-0"
          >
            CareerOS
          </a>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-300">
            <a
              href="#ecosystem"
              className="hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              Ecosystem
            </a>
            <a
              href="#building-blocks"
              className="hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              Building Blocks
            </a>
            <a
              href="#workflow"
              className="hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              Workflow
            </a>
            <button
              type="button"
              onClick={onSignIn}
              className="hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Sign In
            </button>
          </nav>

          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={onGetStarted}
              className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-500 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Get Started
            </button>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <main id="top">
        <section className="mx-auto max-w-7xl px-6 pt-14 pb-20 lg:pt-20 lg:pb-24">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-between gap-8">
              <div className="space-y-6">
                <p className="text-sm font-medium text-blue-400">
                  Built for college students &amp; recent graduates
                </p>
                <h1
                  className="font-display font-bold tracking-tight text-white leading-[1.08]"
                  style={{
                    fontSize: 'clamp(2.25rem, 4vw, 3.65rem)',
                    textWrap: 'balance',
                  }}
                >
                  Turn career confusion into a clear, connected plan.
                </h1>
                <p className="max-w-xl text-base leading-relaxed text-slate-300">
                  CareerOS connects skill discovery, weekly roadmaps, real courses, portfolio
                  projects, hackathons, resume building, and interview prep under one intelligent
                  AI Career Agent.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={onGetStarted}
                  className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-6 py-3 text-sm font-semibold text-white hover:bg-blue-500 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <span>Create Student Account</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={onDemoLogin}
                  disabled={demoLoading}
                  className="inline-flex items-center gap-2 rounded-lg border border-slate-700 bg-slate-900/80 px-5 py-3 text-sm font-medium text-slate-200 hover:border-blue-500/60 hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
                >
                  <Sparkles className="h-4 w-4 text-violet-400" />
                  <span>{demoLoading ? 'Loading Demo...' : 'Try Demo Student Workspace'}</span>
                </button>
              </div>

              <div className="grid grid-cols-3 gap-6 border-t border-slate-800/90 pt-6">
                <div>
                  <div className="font-mono text-2xl font-semibold text-white tabular-nums">8</div>
                  <div className="mt-1 text-xs text-slate-400">Connected Career Modules</div>
                </div>
                <div>
                  <div className="font-mono text-2xl font-semibold text-white tabular-nums">
                    3-Stage
                  </div>
                  <div className="mt-1 text-xs text-slate-400">Beginner to Job-Ready Path</div>
                </div>
                <div>
                  <div className="font-mono text-2xl font-semibold text-white tabular-nums">1</div>
                  <div className="mt-1 text-xs text-slate-400">Context-Aware AI Agent</div>
                </div>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="relative h-full min-h-[340px] overflow-hidden rounded-2xl border border-slate-800 bg-[#0D1424]">
                {!heroImgFailed ? (
                  <img
                    src="/src/assets/images/hero_careeros_workspace_1796278262799.jpg"
                    alt="Modern student software engineering and career planning desk"
                    referrerPolicy="no-referrer"
                    onError={() => setHeroImgFailed(true)}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-slate-900 via-[#0D162B] to-indigo-950 p-10 text-center">
                    <Layers className="h-12 w-12 text-blue-400 mb-4" />
                    <p className="font-display text-lg font-semibold text-white">
                      CareerOS Workspace
                    </p>
                  </div>
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-[#070B14] via-[#070B14]/35 to-transparent" />
                <div className="absolute bottom-0 left-0 right-0 p-6">
                  <p className="text-xs font-medium text-blue-300">
                    Unified Career Graph · Profile Synced
                  </p>
                  <p className="mt-1 text-sm text-slate-200 max-w-md">
                    Change your career target once—your skill gaps, study plan, project ideas, and
                    interview prep update automatically.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Interactive Ecosystem Preview */}
        <section id="ecosystem" className="border-t border-slate-800/80 bg-[#0A101D] py-20">
          <div className="mx-auto max-w-7xl px-6">
            <div className="max-w-2xl">
              <p className="text-sm font-medium text-violet-400">One Connected System</p>
              <h2
                className="mt-2 font-display text-3xl font-bold tracking-tight text-white"
                style={{ textWrap: 'balance' }}
              >
                Select a goal once. Watch every module adapt.
              </h2>
              <p className="mt-3 text-slate-300 text-base leading-relaxed">
                Test how CareerOS links your target role across skills, roadmaps, courses,
                projects, opportunities, and interview preparation.
              </p>
            </div>

            <div className="mt-8 flex flex-wrap gap-2">
              {CAREER_TRACKS.map((track) => {
                const active = track.goal === selectedGoal;
                return (
                  <button
                    key={track.goal}
                    type="button"
                    onClick={() => setSelectedGoal(track.goal)}
                    className={`rounded-lg px-4 py-2 text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      active
                        ? 'bg-blue-600 text-white'
                        : 'border border-slate-800 bg-[#0F172A] text-slate-300 hover:border-slate-700 hover:text-white'
                    }`}
                  >
                    {track.shortLabel}
                  </button>
                );
              })}
            </div>

            <div className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-8 rounded-2xl border border-slate-800 bg-[#0E1525] p-6 lg:p-8">
              <div className="lg:col-span-5 flex flex-col justify-between gap-6">
                <div>
                  <div className="flex items-center gap-2 text-xs text-blue-400">
                    <Compass className="h-4 w-4" />
                    <span>Active Track Preview</span>
                  </div>
                  <h3 className="mt-2 font-display text-2xl font-bold text-white">
                    {activeTrack.goal}
                  </h3>
                  <p className="mt-3 text-sm leading-relaxed text-slate-300">
                    {activeTrack.description}
                  </p>
                  <p className="mt-4 text-xs leading-relaxed text-slate-400">
                    Outlook: {activeTrack.futureOutlook}
                  </p>
                </div>

                <div>
                  <button
                    type="button"
                    onClick={onGetStarted}
                    className="inline-flex items-center gap-2 text-sm font-semibold text-blue-400 hover:text-blue-300 cursor-pointer"
                  >
                    <span>Start this track in CareerOS</span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-6 border-t lg:border-t-0 lg:border-l border-slate-800 pt-6 lg:pt-0 lg:pl-8">
                <div>
                  <h4 className="text-sm font-semibold text-white">Required Skills Mapped</h4>
                  <ul className="mt-3 space-y-2 text-sm text-slate-300">
                    {activeTrack.coreSkills.slice(0, 5).map((skill) => (
                      <li key={skill.name} className="flex items-center justify-between gap-2">
                        <span>{skill.name}</span>
                        <span className="text-xs text-slate-500">{skill.category}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div>
                  <h4 className="text-sm font-semibold text-white">Auto-Generated Milestones</h4>
                  <ul className="mt-3 space-y-2.5 text-sm text-slate-300">
                    {activeTrack.defaultStages.map((st) => (
                      <li key={st.stage} className="flex items-start gap-2.5">
                        <CheckCircle2 className="h-4 w-4 text-violet-400 shrink-0 mt-0.5" />
                        <div>
                          <div className="font-medium text-slate-100">{st.stage} Stage</div>
                          <div className="text-xs text-slate-400">{st.focus}</div>
                        </div>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 8 Building Blocks */}
        <section id="building-blocks" className="mx-auto max-w-7xl px-6 py-20">
          <div className="max-w-2xl">
            <p className="text-sm font-medium text-blue-400">The 8 Building Blocks</p>
            <h2
              className="mt-2 font-display text-3xl font-bold tracking-tight text-white"
              style={{ textWrap: 'balance' }}
            >
              Everything a student needs from first quiz to signed offer.
            </h2>
          </div>

          <div className="mt-10 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
            {BUILDING_BLOCKS.map((block) => (
              <div
                key={block.num}
                className="flex flex-col justify-between rounded-xl border border-slate-800/90 bg-[#0D1322] p-6"
              >
                <div>
                  <div className="font-mono text-xs font-medium text-blue-400 tabular-nums">
                    {block.num} · {block.subtitle}
                  </div>
                  <h3 className="mt-2 font-display text-lg font-semibold text-white">
                    {block.title}
                  </h3>
                  <p className="mt-2.5 text-sm leading-relaxed text-slate-400">
                    {block.description}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Workflow */}
        <section id="workflow" className="border-t border-slate-800/80 bg-[#0A101D] py-16">
          <div className="mx-auto max-w-7xl px-6 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-8">
            <div className="max-w-xl">
              <h2 className="font-display text-2xl font-bold text-white">
                Ready to map your next semester and internship search?
              </h2>
              <p className="mt-2 text-sm text-slate-300">
                Create your student profile in two minutes or explore the pre-populated demo
                workspace right now.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={onGetStarted}
                className="rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-500 transition-colors cursor-pointer whitespace-nowrap"
              >
                Get Started Free
              </button>
              <button
                type="button"
                onClick={onDemoLogin}
                disabled={demoLoading}
                className="rounded-lg border border-slate-700 px-5 py-2.5 text-sm font-medium text-slate-200 hover:border-slate-500 hover:text-white transition-colors cursor-pointer whitespace-nowrap"
              >
                {demoLoading ? 'Opening Demo...' : 'Launch Demo Student'}
              </button>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-800/80 py-8">
        <div className="mx-auto flex max-w-7xl flex-col sm:flex-row items-center justify-between gap-4 px-6 text-xs text-slate-500">
          <span>CareerOS · AI-Powered Career Operating System for Students</span>
          <span>Discovery · Roadmaps · Skills · Portfolio · Opportunities · Interview Prep</span>
        </div>
      </footer>
    </div>
  );
}
