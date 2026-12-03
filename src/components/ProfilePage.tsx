import { useState, type FormEvent } from 'react';
import { Check, Copy, ExternalLink, Plus, Printer, Sparkles, Trash2 } from 'lucide-react';
import { api, safeHref } from '../lib/api';
import type { ProfessionalIdentity, StudentWorkspace } from '../types/career';

interface ProfilePageProps {
  workspace: StudentWorkspace;
  onWorkspaceUpdate: (ws: StudentWorkspace) => void;
}

export default function ProfilePage({ workspace, onWorkspaceUpdate }: ProfilePageProps) {
  const [viewMode, setViewMode] = useState<'editor' | 'resume' | 'portfolio'>('editor');
  const [identity, setIdentity] = useState<ProfessionalIdentity>(workspace.identity);
  const [newAchievement, setNewAchievement] = useState('');
  const [saving, setSaving] = useState(false);
  const [aiLoading, setAiLoading] = useState(false);
  const [copied, setCopied] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleSave(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setStatusMsg(null);
    setSaving(true);
    try {
      const res = await api.saveIdentity(identity);
      onWorkspaceUpdate(res.workspace);
      setIdentity(res.workspace.identity);
      setStatusMsg('Professional profile and resume saved.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save profile.');
    } finally {
      setSaving(false);
    }
  }

  async function handleGenerateAiCopy() {
    setError(null);
    setStatusMsg(null);
    setAiLoading(true);
    try {
      const res = await api.generateIdentityCopy();
      onWorkspaceUpdate(res.workspace);
      setIdentity(res.workspace.identity);
      setStatusMsg('Generated new headline, bio, resume summary, and LinkedIn improvements.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'AI profile generator failed.');
    } finally {
      setAiLoading(false);
    }
  }

  function addAchievement() {
    const trimmed = newAchievement.trim();
    if (!trimmed) return;
    setIdentity((prev) => ({
      ...prev,
      achievements: [...prev.achievements, trimmed],
    }));
    setNewAchievement('');
  }

  function removeAchievement(index: number) {
    setIdentity((prev) => ({
      ...prev,
      achievements: prev.achievements.filter((_, i) => i !== index),
    }));
  }

  async function copyResumeMarkdown() {
    const lines = [
      `# ${workspace.user.name}`,
      identity.headline,
      `${workspace.user.email} | ${identity.linkedinUrl || 'LinkedIn'} | ${identity.githubUrl || 'GitHub'}`,
      '',
      '## Summary',
      identity.resumeSummary || identity.bio,
      '',
      '## Education',
      `${workspace.education.degree} ${workspace.education.major ? `in ${workspace.education.major}` : ''} — ${workspace.education.university || 'University'} (Class of ${workspace.education.graduationYear})`,
      '',
      '## Technical Skills',
      workspace.skills.map((s) => s.name).join(', '),
      '',
      '## Projects',
      ...workspace.projects.flatMap((p) => [
        `### ${p.title} (${p.techStack.join(', ')})`,
        ...p.resumeBullets.map((b) => `- ${b}`),
        '',
      ]),
      '## Achievements',
      ...identity.achievements.map((a) => `- ${a}`),
    ];
    await navigator.clipboard.writeText(lines.join('\n'));
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-blue-400">06 · Professional Identity</p>
          <h1 className="mt-1 font-display text-2xl font-bold text-white">
            Resume, LinkedIn &amp; Personal Brand
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Generate ATS-friendly summaries, review LinkedIn suggestions, and preview your public
            portfolio.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1 rounded-lg border border-slate-800 bg-[#0D1322] p-1">
            {([
              ['editor', 'Profile & AI Brand'],
              ['resume', 'Resume Builder'],
              ['portfolio', 'Portfolio Preview'],
            ] as const).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setViewMode(key)}
                className={`rounded-md px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  viewMode === key ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-white'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <button
            type="button"
            disabled={aiLoading}
            onClick={handleGenerateAiCopy}
            className="inline-flex items-center gap-1.5 rounded-lg bg-violet-600 px-4 py-2 text-xs font-semibold text-white hover:bg-violet-500 cursor-pointer disabled:opacity-60 whitespace-nowrap"
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span>{aiLoading ? 'Generating...' : 'AI Polish Bio & LinkedIn'}</span>
          </button>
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
      {statusMsg && (
        <div className="rounded-xl border border-emerald-500/40 bg-emerald-950/30 px-4 py-3 text-sm text-emerald-200">
          {statusMsg}
        </div>
      )}

      {viewMode === 'editor' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form
            onSubmit={handleSave}
            className="lg:col-span-7 rounded-2xl border border-slate-800 bg-[#0D1322] p-6 space-y-5"
          >
            <h2 className="font-display text-lg font-semibold text-white">
              Identity &amp; Branding Details
            </h2>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Professional Headline
              </label>
              <input
                type="text"
                value={identity.headline}
                onChange={(e) => setIdentity({ ...identity, headline: e.target.value })}
                className="w-full rounded-lg border border-slate-700 bg-[#070B14] px-3.5 py-2 text-sm text-white focus:border-blue-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Professional Bio
              </label>
              <textarea
                rows={4}
                value={identity.bio}
                onChange={(e) => setIdentity({ ...identity, bio: e.target.value })}
                className="w-full rounded-lg border border-slate-700 bg-[#070B14] px-3.5 py-2 text-sm text-white focus:border-blue-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Resume Summary (ATS-Ready)
              </label>
              <textarea
                rows={3}
                value={identity.resumeSummary}
                onChange={(e) => setIdentity({ ...identity, resumeSummary: e.target.value })}
                className="w-full rounded-lg border border-slate-700 bg-[#070B14] px-3.5 py-2 text-sm text-white focus:border-blue-500 focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  LinkedIn URL
                </label>
                <input
                  type="url"
                  value={identity.linkedinUrl}
                  onChange={(e) => setIdentity({ ...identity, linkedinUrl: e.target.value })}
                  placeholder="https://www.linkedin.com/in/your-handle"
                  className="w-full rounded-lg border border-slate-700 bg-[#070B14] px-3.5 py-2 text-sm text-white focus:border-blue-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  GitHub URL
                </label>
                <input
                  type="url"
                  value={identity.githubUrl}
                  onChange={(e) => setIdentity({ ...identity, githubUrl: e.target.value })}
                  placeholder="https://github.com/your-handle"
                  className="w-full rounded-lg border border-slate-700 bg-[#070B14] px-3.5 py-2 text-sm text-white focus:border-blue-500 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                Honors, Certifications &amp; Achievements
              </label>
              <div className="space-y-2 mb-3">
                {identity.achievements.map((item, idx) => (
                  <div
                    key={idx}
                    className="flex items-center justify-between gap-2 rounded-lg border border-slate-800 bg-[#070B14] px-3 py-2 text-xs text-slate-200"
                  >
                    <span>{item}</span>
                    <button
                      type="button"
                      onClick={() => removeAchievement(idx)}
                      className="text-slate-500 hover:text-rose-400 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={newAchievement}
                  onChange={(e) => setNewAchievement(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      addAchievement();
                    }
                  }}
                  placeholder="e.g., Winner — University AI Hackathon 2026"
                  className="flex-1 rounded-lg border border-slate-700 bg-[#070B14] px-3 py-2 text-xs text-white focus:border-blue-500 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={addAchievement}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-700 px-3 py-2 text-xs font-medium text-slate-200 hover:border-blue-500 cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Add</span>
                </button>
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="submit"
                disabled={saving}
                className="rounded-lg bg-blue-600 px-5 py-2 text-xs font-semibold text-white hover:bg-blue-500 cursor-pointer disabled:opacity-60"
              >
                {saving ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </form>

          {/* LinkedIn Improvement Suggestions */}
          <div className="lg:col-span-5 space-y-6">
            <section className="rounded-2xl border border-violet-500/30 bg-[#0D1322] p-6">
              <h2 className="font-display text-base font-semibold text-white">
                LinkedIn Profile Improvement Suggestions
              </h2>
              <p className="mt-1 text-xs text-slate-400">
                Tailored recommendations based on your {workspace.careerGoal} target.
              </p>

              {identity.linkedinSuggestions.length === 0 ? (
                <p className="mt-4 text-xs text-slate-400">
                  Click &ldquo;AI Polish Bio &amp; LinkedIn&rdquo; above to generate personalized
                  LinkedIn improvements.
                </p>
              ) : (
                <ul className="mt-4 space-y-3">
                  {identity.linkedinSuggestions.map((s, idx) => (
                    <li
                      key={idx}
                      className="rounded-xl border border-slate-800 bg-[#070B14] p-3.5 text-xs leading-relaxed text-slate-200"
                    >
                      <span className="font-mono text-violet-400 mr-2">0{idx + 1}.</span>
                      {s}
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section className="rounded-2xl border border-slate-800 bg-[#0D1322] p-6">
              <h2 className="font-display text-base font-semibold text-white">
                Skill Showcase Summary
              </h2>
              <div className="mt-4 space-y-2.5">
                {workspace.skills.slice(0, 6).map((skill) => (
                  <div key={skill.name} className="flex items-center justify-between text-xs">
                    <span className="text-slate-300">{skill.name}</span>
                    <span className="font-mono text-blue-400 tabular-nums">{skill.level}%</span>
                  </div>
                ))}
              </div>
            </section>
          </div>
        </div>
      )}

      {viewMode === 'resume' && (
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-end gap-3">
            <button
              type="button"
              onClick={copyResumeMarkdown}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-[#0D1322] px-4 py-2 text-xs font-medium text-slate-200 hover:border-blue-500 cursor-pointer"
            >
              {copied ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
              <span>{copied ? 'Copied Markdown' : 'Copy Resume Markdown'}</span>
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-500 cursor-pointer"
            >
              <Printer className="h-3.5 w-3.5" />
              <span>Print / Save PDF</span>
            </button>
          </div>

          <div className="mx-auto max-w-3xl rounded-xl border border-slate-300 bg-white text-slate-900 p-8 sm:p-10 shadow-sm">
            <header className="border-b border-slate-300 pb-4">
              <h2 className="font-display text-2xl font-bold text-slate-900">
                {workspace.user.name}
              </h2>
              <p className="text-sm font-medium text-blue-700 mt-0.5">{identity.headline}</p>
              <p className="text-xs text-slate-600 mt-1">
                {workspace.user.email}
                {identity.linkedinUrl ? ` · ${identity.linkedinUrl}` : ''}
                {identity.githubUrl ? ` · ${identity.githubUrl}` : ''}
              </p>
            </header>

            <div className="mt-5 space-y-5 text-sm">
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Summary
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-slate-800">
                  {identity.resumeSummary || identity.bio || 'Add a summary in the Profile Editor.'}
                </p>
              </div>

              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Education
                </h3>
                <div className="mt-1 flex justify-between text-xs text-slate-800">
                  <span className="font-semibold">
                    {workspace.education.degree}
                    {workspace.education.major ? ` in ${workspace.education.major}` : ''} —{' '}
                    {workspace.education.university || 'University'}
                  </span>
                  <span className="font-mono text-slate-600">
                    Class of {workspace.education.graduationYear}
                    {workspace.education.gpa ? ` · GPA ${workspace.education.gpa}` : ''}
                  </span>
                </div>
              </div>

              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Technical Skills
                </h3>
                <p className="mt-1 text-xs text-slate-800">
                  {workspace.skills.map((s) => s.name).join(' · ')}
                </p>
              </div>

              {workspace.projects.length > 0 && (
                <div>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    Projects
                  </h3>
                  <div className="mt-2 space-y-3">
                    {workspace.projects.map((p) => (
                      <div key={p.id}>
                        <div className="flex justify-between text-xs font-semibold text-slate-900">
                          <span>{p.title}</span>
                          <span className="font-normal text-slate-600">
                            {p.techStack.join(', ')}
                          </span>
                        </div>
                        <ul className="mt-1 list-disc pl-4 text-xs text-slate-700 space-y-0.5">
                          {p.resumeBullets.map((b, idx) => (
                            <li key={idx}>{b}</li>
                          ))}
                        </ul>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {identity.experiences.length > 0 && (
                <div>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    Experience
                  </h3>
                  <div className="mt-2 space-y-3">
                    {identity.experiences.map((exp) => (
                      <div key={exp.id}>
                        <div className="flex justify-between text-xs font-semibold text-slate-900">
                          <span>
                            {exp.role} · {exp.organization}
                          </span>
                          <span className="font-normal text-slate-600">{exp.period}</span>
                        </div>
                        <ul className="mt-1 list-disc pl-4 text-xs text-slate-700 space-y-0.5">
                          {exp.highlights.map((h, i) => (
                            <li key={i}>{h}</li>
                          ))}
                        </ul>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {identity.achievements.length > 0 && (
                <div>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    Achievements &amp; Certifications
                  </h3>
                  <ul className="mt-1 list-disc pl-4 text-xs text-slate-700 space-y-0.5">
                    {identity.achievements.map((a, i) => (
                      <li key={i}>{a}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </div>
        </section>
      )}

      {viewMode === 'portfolio' && (
        <section className="rounded-2xl border border-slate-800 bg-[#0D1322] p-8 space-y-8">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800 pb-6">
            <div>
              <div className="font-mono text-xs text-blue-400">
                careeros.app/u/{identity.portfolioSlug}
              </div>
              <h2 className="mt-1 font-display text-2xl font-bold text-white">
                {workspace.user.name}
              </h2>
              <p className="mt-1 text-sm text-slate-300">{identity.headline}</p>
            </div>
            <div className="flex gap-3 text-xs">
              {safeHref(identity.githubUrl) && (
                <a
                  href={safeHref(identity.githubUrl)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-700 px-3 py-1.5 text-slate-200 hover:border-blue-500"
                >
                  <span>GitHub</span>
                  <ExternalLink className="h-3 w-3" />
                </a>
              )}
              {safeHref(identity.linkedinUrl) && (
                <a
                  href={safeHref(identity.linkedinUrl)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-700 px-3 py-1.5 text-slate-200 hover:border-blue-500"
                >
                  <span>LinkedIn</span>
                  <ExternalLink className="h-3 w-3" />
                </a>
              )}
            </div>
          </div>

          <div>
            <h3 className="text-xs font-semibold text-slate-400">About</h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-200 max-w-3xl">
              {identity.bio || 'Add your professional bio in the Profile Editor.'}
            </p>
          </div>

          <div>
            <h3 className="text-xs font-semibold text-slate-400">Featured Projects</h3>
            {workspace.projects.length === 0 ? (
              <p className="mt-2 text-xs text-slate-400">
                Add projects in Project Studio to showcase them on your portfolio.
              </p>
            ) : (
              <div className="mt-3 grid grid-cols-1 md:grid-cols-2 gap-4">
                {workspace.projects.map((p) => (
                  <div key={p.id} className="rounded-xl border border-slate-800 bg-[#070B14] p-5">
                    <div className="text-xs text-blue-400">{p.techStack.join(' · ')}</div>
                    <h4 className="mt-1 font-display text-base font-semibold text-white">
                      {p.title}
                    </h4>
                    <p className="mt-2 text-xs leading-relaxed text-slate-300">
                      {p.linkedinSummary || p.description}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      )}
    </div>
  );
}
