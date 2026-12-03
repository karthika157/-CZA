import { useState } from 'react';
import { ArrowLeft, ArrowRight, Check, Plus } from 'lucide-react';
import { CAREER_TRACKS } from '../data/careerCatalog';
import { api } from '../lib/api';
import type { SkillLevel, StudentWorkspace } from '../types/career';

interface OnboardingPageProps {
  workspace: StudentWorkspace;
  onComplete: (updated: StudentWorkspace) => void;
}

const INTEREST_OPTIONS = [
  'Large Language Models',
  'Full-Stack Web Apps',
  'Data Visualization & Analytics',
  'Open Source',
  'Cloud Infrastructure',
  'Product Strategy',
  'Cybersecurity & AppSec',
  'Mobile Development',
  'Developer Tools',
  'Research & Papers',
];

const COMMON_SKILLS = [
  'Python',
  'TypeScript',
  'JavaScript',
  'React & State Architecture',
  'SQL Analytics',
  'Git & Docker',
  'PyTorch',
  'Node.js & Express',
  'Linux & Shell Scripting',
  'User Discovery & Interviews',
];

export default function OnboardingPage({ workspace, onComplete }: OnboardingPageProps) {
  const [step, setStep] = useState(1);
  const [degree, setDegree] = useState(workspace.education.degree || 'B.S. in Computer Science');
  const [major, setMajor] = useState(workspace.education.major || '');
  const [university, setUniversity] = useState(workspace.education.university || '');
  const [graduationYear, setGraduationYear] = useState(workspace.education.graduationYear || '2027');
  const [gpa, setGpa] = useState(workspace.education.gpa || '');

  const [careerGoal, setCareerGoal] = useState(
    workspace.careerGoal || 'Artificial Intelligence Engineer'
  );
  const [skillLevel, setSkillLevel] = useState<SkillLevel>(workspace.skillLevel || 'Beginner');
  const [interests, setInterests] = useState<string[]>(workspace.interests || []);
  const [skills, setSkills] = useState<string[]>(
    workspace.skills.filter((s) => s.level >= 40).map((s) => s.name)
  );
  const [customSkill, setCustomSkill] = useState('');
  const [weeklyHoursGoal, setWeeklyHoursGoal] = useState(workspace.weeklyHoursGoal || 10);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function toggleItem(list: string[], setter: (v: string[]) => void, value: string) {
    if (list.includes(value)) {
      setter(list.filter((item) => item !== value));
    } else {
      setter([...list, value]);
    }
  }

  function addCustomSkill() {
    const trimmed = customSkill.trim();
    if (!trimmed) return;
    if (!skills.some((s) => s.toLowerCase() === trimmed.toLowerCase())) {
      setSkills([...skills, trimmed]);
    }
    setCustomSkill('');
  }

  async function handleFinish() {
    setError(null);
    setSubmitting(true);
    try {
      const res = await api.completeOnboarding({
        education: { degree, major, university, graduationYear, gpa },
        careerGoal,
        skillLevel,
        interests,
        skills,
        weeklyHoursGoal,
      });
      onComplete(res.workspace);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save onboarding profile.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#070B14] text-slate-100 flex flex-col justify-center px-6 py-12">
      <div className="mx-auto w-full max-w-3xl rounded-2xl border border-slate-800 bg-[#0D1322] p-8 lg:p-10">
        <div className="flex items-center justify-between gap-4 border-b border-slate-800 pb-6">
          <div>
            <p className="text-xs font-medium text-blue-400">
              Step {step} of 3 · Student Profile Setup
            </p>
            <h1 className="mt-1 font-display text-2xl font-bold text-white">
              Configure your CareerOS ecosystem
            </h1>
          </div>
          <div className="flex items-center gap-2 font-mono text-xs text-slate-400 tabular-nums">
            {[1, 2, 3].map((n) => (
              <span
                key={n}
                className={`h-2 w-8 rounded-full ${
                  n <= step ? 'bg-blue-600' : 'bg-slate-800'
                }`}
              />
            ))}
          </div>
        </div>

        {error && (
          <div
            role="alert"
            className="mt-5 rounded-lg border border-rose-500/40 bg-rose-950/40 px-4 py-3 text-sm text-rose-200"
          >
            {error}
          </div>
        )}

        {step === 1 && (
          <div className="mt-6 space-y-5">
            <h2 className="font-display text-lg font-semibold text-white">
              Academic Background
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">
                  Degree Program
                </label>
                <input
                  type="text"
                  value={degree}
                  onChange={(e) => setDegree(e.target.value)}
                  placeholder="B.S. in Computer Science"
                  className="w-full rounded-lg border border-slate-700 bg-[#070B14] px-3.5 py-2.5 text-sm text-white focus:border-blue-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">
                  Major / Focus Area
                </label>
                <input
                  type="text"
                  value={major}
                  onChange={(e) => setMajor(e.target.value)}
                  placeholder="Computer Science, Data Science, etc."
                  className="w-full rounded-lg border border-slate-700 bg-[#070B14] px-3.5 py-2.5 text-sm text-white focus:border-blue-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">
                  College / University
                </label>
                <input
                  type="text"
                  value={university}
                  onChange={(e) => setUniversity(e.target.value)}
                  placeholder="State University"
                  className="w-full rounded-lg border border-slate-700 bg-[#070B14] px-3.5 py-2.5 text-sm text-white focus:border-blue-500 focus:outline-none"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1.5">
                    Grad Year
                  </label>
                  <input
                    type="text"
                    value={graduationYear}
                    onChange={(e) => setGraduationYear(e.target.value)}
                    placeholder="2027"
                    className="w-full rounded-lg border border-slate-700 bg-[#070B14] px-3.5 py-2.5 text-sm text-white focus:border-blue-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1.5">
                    GPA (Optional)
                  </label>
                  <input
                    type="text"
                    value={gpa}
                    onChange={(e) => setGpa(e.target.value)}
                    placeholder="3.7"
                    className="w-full rounded-lg border border-slate-700 bg-[#070B14] px-3.5 py-2.5 text-sm text-white focus:border-blue-500 focus:outline-none"
                  />
                </div>
              </div>
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="mt-6 space-y-6">
            <div>
              <h2 className="font-display text-lg font-semibold text-white">
                Primary Career Goal
              </h2>
              <p className="mt-1 text-xs text-slate-400">
                Selecting your goal configures your initial roadmap, skill gaps, courses, and
                recommended projects. You can refine it anytime in Career Discovery.
              </p>
              <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
                {CAREER_TRACKS.map((track) => {
                  const selected = careerGoal === track.goal;
                  return (
                    <button
                      key={track.goal}
                      type="button"
                      onClick={() => setCareerGoal(track.goal)}
                      className={`rounded-xl border p-4 text-left transition-colors cursor-pointer ${
                        selected
                          ? 'border-blue-500 bg-blue-600/15 text-white'
                          : 'border-slate-800 bg-[#070B14] text-slate-300 hover:border-slate-700'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-sm">{track.goal}</span>
                        {selected && <Check className="h-4 w-4 text-blue-400" />}
                      </div>
                      <p className="mt-1 text-xs text-slate-400 line-clamp-2">
                        {track.description}
                      </p>
                    </button>
                  );
                })}
              </div>
              <div className="mt-4">
                <label className="block text-xs font-medium text-slate-300 mb-1.5">
                  Or enter a custom career goal
                </label>
                <input
                  type="text"
                  value={careerGoal}
                  onChange={(e) => setCareerGoal(e.target.value)}
                  className="w-full rounded-lg border border-slate-700 bg-[#070B14] px-3.5 py-2.5 text-sm text-white focus:border-blue-500 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-semibold text-white mb-2">
                Current Skill Level
              </label>
              <div className="grid grid-cols-3 gap-3">
                {(['Beginner', 'Intermediate', 'Advanced'] as SkillLevel[]).map((lvl) => (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() => setSkillLevel(lvl)}
                    className={`rounded-lg border py-2.5 text-sm font-medium transition-colors cursor-pointer ${
                      skillLevel === lvl
                        ? 'border-blue-500 bg-blue-600/20 text-white'
                        : 'border-slate-800 bg-[#070B14] text-slate-300 hover:border-slate-700'
                    }`}
                  >
                    {lvl}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="mt-6 space-y-6">
            <div>
              <h2 className="font-display text-lg font-semibold text-white">
                Interests &amp; Existing Skills
              </h2>
              <p className="mt-1 text-xs text-slate-400">
                Select topics you enjoy and skills you already practice.
              </p>

              <div className="mt-4">
                <div className="text-xs font-medium text-slate-300 mb-2">Interests</div>
                <div className="flex flex-wrap gap-2">
                  {INTEREST_OPTIONS.map((item) => {
                    const active = interests.includes(item);
                    return (
                      <button
                        key={item}
                        type="button"
                        onClick={() => toggleItem(interests, setInterests, item)}
                        className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                          active
                            ? 'border-violet-500 bg-violet-600/20 text-violet-100'
                            : 'border-slate-800 bg-[#070B14] text-slate-300 hover:border-slate-700'
                        }`}
                      >
                        {item}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="mt-5">
                <div className="text-xs font-medium text-slate-300 mb-2">Current Skills</div>
                <div className="flex flex-wrap gap-2">
                  {COMMON_SKILLS.map((item) => {
                    const active = skills.includes(item);
                    return (
                      <button
                        key={item}
                        type="button"
                        onClick={() => toggleItem(skills, setSkills, item)}
                        className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                          active
                            ? 'border-blue-500 bg-blue-600/20 text-blue-100'
                            : 'border-slate-800 bg-[#070B14] text-slate-300 hover:border-slate-700'
                        }`}
                      >
                        {item}
                      </button>
                    );
                  })}
                </div>

                <div className="mt-3 flex gap-2">
                  <input
                    type="text"
                    value={customSkill}
                    onChange={(e) => setCustomSkill(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        addCustomSkill();
                      }
                    }}
                    placeholder="Add another skill (e.g. FastAPI, Figma, C++)"
                    className="flex-1 rounded-lg border border-slate-700 bg-[#070B14] px-3.5 py-2 text-sm text-white placeholder-slate-500 focus:border-blue-500 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={addCustomSkill}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 px-3.5 py-2 text-sm font-medium text-slate-200 hover:border-blue-500 cursor-pointer"
                  >
                    <Plus className="h-4 w-4" />
                    <span>Add</span>
                  </button>
                </div>
              </div>

              <div className="mt-5">
                <div className="flex items-center justify-between text-xs font-medium text-slate-300 mb-2">
                  <span>Weekly Learning Goal</span>
                  <span className="font-mono text-blue-400 tabular-nums">
                    {weeklyHoursGoal} hrs / week
                  </span>
                </div>
                <input
                  type="range"
                  min={2}
                  max={30}
                  value={weeklyHoursGoal}
                  onChange={(e) => setWeeklyHoursGoal(Number(e.target.value))}
                  className="w-full accent-blue-600"
                />
              </div>
            </div>
          </div>
        )}

        <div className="mt-8 flex items-center justify-between border-t border-slate-800 pt-6">
          <button
            type="button"
            disabled={step === 1}
            onClick={() => setStep((s) => Math.max(1, s - 1))}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-700 px-4 py-2 text-sm font-medium text-slate-300 hover:text-white disabled:opacity-40 cursor-pointer"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Previous</span>
          </button>

          {step < 3 ? (
            <button
              type="button"
              onClick={() => setStep((s) => Math.min(3, s + 1))}
              className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2 text-sm font-semibold text-white hover:bg-blue-500 cursor-pointer"
            >
              <span>Continue</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          ) : (
            <button
              type="button"
              disabled={submitting}
              onClick={handleFinish}
              className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-6 py-2.5 text-sm font-semibold text-white hover:bg-blue-500 cursor-pointer disabled:opacity-60"
            >
              <span>{submitting ? 'Building Workspace...' : 'Launch CareerOS Dashboard'}</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
