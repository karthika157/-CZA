import { useState, type FormEvent } from 'react';
import { ExternalLink, FolderGit2, Plus, Sparkles, Trash2 } from 'lucide-react';
import { api, safeHref } from '../lib/api';
import type { PortfolioProject, ProjectIdea, SkillLevel, StudentWorkspace } from '../types/career';

interface ProjectStudioPageProps {
  workspace: StudentWorkspace;
  onWorkspaceUpdate: (ws: StudentWorkspace) => void;
}

export default function ProjectStudioPage({
  workspace,
  onWorkspaceUpdate,
}: ProjectStudioPageProps) {
  const [tab, setTab] = useState<'portfolio' | 'ideas'>('portfolio');
  const [showForm, setShowForm] = useState(false);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [difficulty, setDifficulty] = useState<SkillLevel>('Intermediate');
  const [techInput, setTechInput] = useState('');
  const [repoUrl, setRepoUrl] = useState('');
  const [liveUrl, setLiveUrl] = useState('');
  const [status, setStatus] = useState<'Completed' | 'In Progress'>('Completed');

  const [saving, setSaving] = useState(false);
  const [copyLoadingId, setCopyLoadingId] = useState<string | null>(null);
  const [ideasLoading, setIdeasLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function prefillFromIdea(idea: ProjectIdea) {
    setTitle(idea.title);
    setDescription(idea.description);
    setDifficulty(idea.difficulty);
    setTechInput(idea.techStack.join(', '));
    setStatus('In Progress');
    setShowForm(true);
    setTab('portfolio');
  }

  async function handleAddProject(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      const techStack = techInput
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      const res = await api.addProject({
        title,
        description,
        difficulty,
        techStack,
        repoUrl: repoUrl.trim() || undefined,
        liveUrl: liveUrl.trim() || undefined,
        status,
      });
      onWorkspaceUpdate(res.workspace);
      setTitle('');
      setDescription('');
      setTechInput('');
      setRepoUrl('');
      setLiveUrl('');
      setShowForm(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save project.');
    } finally {
      setSaving(false);
    }
  }

  async function handleGenerateCopy(project: PortfolioProject) {
    setError(null);
    setCopyLoadingId(project.id);
    try {
      const res = await api.generateProjectCopy({
        projectId: project.id,
        title: project.title,
        description: project.description,
        techStack: project.techStack,
      });
      if (res.workspace) {
        onWorkspaceUpdate(res.workspace);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to generate resume & LinkedIn copy.');
    } finally {
      setCopyLoadingId(null);
    }
  }

  async function handleToggleProjectStatus(project: PortfolioProject) {
    setError(null);
    try {
      const nextStatus = project.status === 'Completed' ? 'In Progress' : 'Completed';
      const res = await api.updateProject(project.id, { status: nextStatus });
      onWorkspaceUpdate(res.workspace);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update project status.');
    }
  }

  async function handleDeleteProject(id: string) {
    setError(null);
    try {
      const res = await api.deleteProject(id);
      onWorkspaceUpdate(res.workspace);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to delete project.');
    }
  }

  async function handleRefreshIdeas() {
    setError(null);
    setIdeasLoading(true);
    try {
      const res = await api.generateProjectIdeas();
      onWorkspaceUpdate(res.workspace);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to generate AI project ideas.');
    } finally {
      setIdeasLoading(false);
    }
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-blue-400">04 · Build &amp; Showcase</p>
          <h1 className="mt-1 font-display text-2xl font-bold text-white">Project Studio</h1>
          <p className="mt-1 text-sm text-slate-400">
            Turn skills into tangible portfolio builds with AI-crafted resume bullets and LinkedIn
            copy.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1 rounded-lg border border-slate-800 bg-[#0D1322] p-1">
            <button
              type="button"
              onClick={() => setTab('portfolio')}
              className={`rounded-md px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                tab === 'portfolio' ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              My Portfolio ({workspace.projects.length})
            </button>
            <button
              type="button"
              onClick={() => setTab('ideas')}
              className={`rounded-md px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                tab === 'ideas' ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              Suggested Ideas ({workspace.aiSuggestedProjects.length})
            </button>
          </div>

          <button
            type="button"
            onClick={() => {
              setTab('portfolio');
              setShowForm((v) => !v);
            }}
            className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-500 cursor-pointer whitespace-nowrap"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Add Project</span>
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

      {showForm && (
        <form
          onSubmit={handleAddProject}
          className="rounded-2xl border border-blue-500/30 bg-[#0D1426] p-6 space-y-4"
        >
          <h2 className="font-display text-lg font-semibold text-white">
            Add Portfolio Project
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Project Title
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Semantic Research Paper Search Engine"
                className="w-full rounded-lg border border-slate-700 bg-[#070B14] px-3.5 py-2 text-sm text-white focus:border-blue-500 focus:outline-none"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  Difficulty
                </label>
                <select
                  value={difficulty}
                  onChange={(e) => setDifficulty(e.target.value as SkillLevel)}
                  className="w-full rounded-lg border border-slate-700 bg-[#070B14] px-3 py-2 text-sm text-white focus:border-blue-500 focus:outline-none"
                >
                  <option value="Beginner">Beginner</option>
                  <option value="Intermediate">Intermediate</option>
                  <option value="Advanced">Advanced</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Status</label>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value as 'Completed' | 'In Progress')}
                  className="w-full rounded-lg border border-slate-700 bg-[#070B14] px-3 py-2 text-sm text-white focus:border-blue-500 focus:outline-none"
                >
                  <option value="Completed">Completed</option>
                  <option value="In Progress">In Progress</option>
                </select>
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1">
              Project Description &amp; Technical Architecture
            </label>
            <textarea
              rows={3}
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Explain what problem it solves, how you built it, and any measurable outcomes."
              className="w-full rounded-lg border border-slate-700 bg-[#070B14] px-3.5 py-2 text-sm text-white focus:border-blue-500 focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Tech Stack (comma separated)
              </label>
              <input
                type="text"
                value={techInput}
                onChange={(e) => setTechInput(e.target.value)}
                placeholder="Python, FastAPI, React"
                className="w-full rounded-lg border border-slate-700 bg-[#070B14] px-3.5 py-2 text-sm text-white focus:border-blue-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                GitHub URL (optional)
              </label>
              <input
                type="url"
                value={repoUrl}
                onChange={(e) => setRepoUrl(e.target.value)}
                placeholder="https://github.com/username/repo"
                className="w-full rounded-lg border border-slate-700 bg-[#070B14] px-3.5 py-2 text-sm text-white focus:border-blue-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Live Demo URL (optional)
              </label>
              <input
                type="url"
                value={liveUrl}
                onChange={(e) => setLiveUrl(e.target.value)}
                placeholder="https://myproject.dev"
                className="w-full rounded-lg border border-slate-700 bg-[#070B14] px-3.5 py-2 text-sm text-white focus:border-blue-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="rounded-lg border border-slate-700 px-4 py-2 text-xs font-medium text-slate-300 hover:text-white cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-blue-600 px-5 py-2 text-xs font-semibold text-white hover:bg-blue-500 cursor-pointer disabled:opacity-60"
            >
              {saving ? 'Saving...' : 'Save to Portfolio'}
            </button>
          </div>
        </form>
      )}

      {tab === 'portfolio' ? (
        workspace.projects.length === 0 ? (
          <div className="rounded-2xl border border-slate-800 bg-[#0D1322] p-12 text-center">
            <FolderGit2 className="h-10 w-10 text-slate-500 mx-auto mb-3" />
            <h2 className="font-display text-lg font-semibold text-white">
              Your project portfolio is empty
            </h2>
            <p className="mt-1.5 text-sm text-slate-400 max-w-md mx-auto">
              Add a completed project or start from one of the AI-suggested build ideas tailored to{' '}
              {workspace.careerGoal}.
            </p>
            <div className="mt-5 flex justify-center gap-3">
              <button
                type="button"
                onClick={() => setShowForm(true)}
                className="rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-500 cursor-pointer"
              >
                Add First Project
              </button>
              <button
                type="button"
                onClick={() => setTab('ideas')}
                className="rounded-lg border border-slate-700 px-4 py-2 text-xs font-medium text-slate-200 hover:border-blue-500 cursor-pointer"
              >
                Browse Project Ideas
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-5">
            {workspace.projects.map((project) => {
              const repoHref = safeHref(project.repoUrl);
              const liveHref = safeHref(project.liveUrl);
              return (
                <article
                  key={project.id}
                  className="rounded-2xl border border-slate-800 bg-[#0D1322] p-6 space-y-4"
                >
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                    <div>
                      <div className="text-xs text-slate-400">
                        {project.difficulty} · {project.status} · Added {project.completedAt}
                      </div>
                      <h2 className="mt-1 font-display text-xl font-semibold text-white">
                        {project.title}
                      </h2>
                      <p className="mt-2 text-sm leading-relaxed text-slate-300">
                        {project.description}
                      </p>
                      <p className="mt-2 text-xs text-blue-300">
                        Stack: {project.techStack.join(' · ') || 'General'}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleToggleProjectStatus(project)}
                        className="rounded-lg border border-slate-700 bg-[#070B14] px-3 py-1.5 text-xs font-medium text-slate-200 hover:border-blue-500 cursor-pointer"
                      >
                        {project.status === 'Completed' ? 'Mark In Progress' : 'Mark Completed'}
                      </button>
                      <button
                        type="button"
                        disabled={copyLoadingId === project.id}
                        onClick={() => handleGenerateCopy(project)}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-violet-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-violet-500 cursor-pointer disabled:opacity-60"
                      >
                        <Sparkles className="h-3.5 w-3.5" />
                        <span>
                          {copyLoadingId === project.id
                            ? 'Writing...'
                            : 'AI Resume & LinkedIn Copy'}
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteProject(project.id)}
                        className="rounded-lg border border-slate-800 p-1.5 text-slate-400 hover:border-rose-500/40 hover:text-rose-400 cursor-pointer"
                        aria-label="Delete project"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>

                  {(repoHref || liveHref) && (
                    <div className="flex flex-wrap gap-4 text-xs">
                      {repoHref && (
                        <a
                          href={repoHref}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-blue-400 hover:text-blue-300"
                        >
                          <span>Repository</span>
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      )}
                      {liveHref && (
                        <a
                          href={liveHref}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-blue-400 hover:text-blue-300"
                        >
                          <span>Live Demo</span>
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      )}
                    </div>
                  )}

                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 border-t border-slate-800 pt-4">
                    <div>
                      <h3 className="text-xs font-semibold text-slate-300">
                        Resume Bullet Points
                      </h3>
                      <ul className="mt-2 space-y-1.5 text-xs text-slate-300 list-disc pl-4">
                        {project.resumeBullets.map((b, idx) => (
                          <li key={idx}>{b}</li>
                        ))}
                      </ul>
                    </div>
                    <div>
                      <h3 className="text-xs font-semibold text-slate-300">
                        LinkedIn Project Description
                      </h3>
                      <p className="mt-2 text-xs leading-relaxed text-slate-300">
                        {project.linkedinSummary}
                      </p>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )
      ) : (
        <div className="space-y-5">
          <div className="flex items-center justify-between gap-4 rounded-xl border border-slate-800 bg-[#0D1322] p-5">
            <div>
              <h2 className="font-display text-base font-semibold text-white">
                Projects Tailored to {workspace.careerGoal}
              </h2>
              <p className="text-xs text-slate-400">
                Prioritized around your current skills and missing capabilities.
              </p>
            </div>
            <button
              type="button"
              disabled={ideasLoading}
              onClick={handleRefreshIdeas}
              className="inline-flex items-center gap-1.5 rounded-lg bg-violet-600 px-4 py-2 text-xs font-semibold text-white hover:bg-violet-500 cursor-pointer disabled:opacity-60 whitespace-nowrap"
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>{ideasLoading ? 'Generating...' : 'Suggest More with AI'}</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {workspace.aiSuggestedProjects.map((idea) => (
              <div
                key={idea.id}
                className="flex flex-col justify-between rounded-2xl border border-slate-800 bg-[#0D1322] p-6"
              >
                <div>
                  <div className="text-xs text-blue-400">
                    {idea.difficulty} · {idea.estimatedTime}
                  </div>
                  <h3 className="mt-2 font-display text-lg font-semibold text-white">
                    {idea.title}
                  </h3>
                  <p className="mt-2 text-xs leading-relaxed text-slate-300">
                    {idea.description}
                  </p>
                  <p className="mt-3 text-xs text-slate-400">
                    Stack: {idea.techStack.join(' · ')}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => prefillFromIdea(idea)}
                  className="mt-5 w-full rounded-lg border border-slate-700 bg-[#070B14] py-2 text-xs font-semibold text-slate-200 hover:border-blue-500 hover:text-white transition-colors cursor-pointer"
                >
                  Start This Project
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
