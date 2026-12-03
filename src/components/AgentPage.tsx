import { useState, type FormEvent } from 'react';
import { ArrowUpRight, Bot, RotateCcw, Send } from 'lucide-react';
import { api } from '../lib/api';
import type { AppPage, StudentWorkspace } from '../types/career';

interface AgentPageProps {
  workspace: StudentWorkspace;
  onWorkspaceUpdate: (ws: StudentWorkspace) => void;
  onNavigate: (page: AppPage) => void;
}

const STARTER_PROMPTS = [
  'Analyze my current missing skills and tell me what to focus on this week.',
  'Which portfolio project would give me the biggest boost for internships?',
  'Am I ready to apply for entry-level roles, and what gaps should I fix first?',
  'Recommend opportunities and hackathons aligned with my profile.',
];

export default function AgentPage({
  workspace,
  onWorkspaceUpdate,
  onNavigate,
}: AgentPageProps) {
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [resetting, setResetting] = useState(false);
  const [emblemError, setEmblemError] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function sendPrompt(text: string) {
    const trimmed = text.trim();
    if (!trimmed || sending) return;
    setError(null);
    setSending(true);
    try {
      const res = await api.sendAgentMessage(trimmed);
      onWorkspaceUpdate(res.workspace);
      setInput('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to reach AI Career Agent.');
    } finally {
      setSending(false);
    }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    await sendPrompt(input);
  }

  async function handleReset() {
    setError(null);
    setResetting(true);
    try {
      const res = await api.resetAgentHistory();
      onWorkspaceUpdate(res.workspace);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to reset conversation.');
    } finally {
      setResetting(false);
    }
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Left Context Panel */}
      <aside className="lg:col-span-4 rounded-2xl border border-slate-800 bg-[#0D1322] p-6 space-y-5">
        <div className="flex items-center gap-3.5">
          {!emblemError ? (
            <img
              src="/src/assets/images/careeros_agent_emblem_1796278263641.jpg"
              alt="CareerOS AI Agent"
              referrerPolicy="no-referrer"
              onError={() => setEmblemError(true)}
              className="h-12 w-12 rounded-xl object-cover border border-slate-700 shrink-0"
            />
          ) : (
            <div className="h-12 w-12 rounded-xl border border-violet-500/40 bg-violet-600/15 flex items-center justify-center shrink-0">
              <Bot className="h-6 w-6 text-violet-300" />
            </div>
          )}
          <div>
            <p className="text-xs font-medium text-violet-400">08 · Central Intelligence</p>
            <h1 className="font-display text-lg font-bold text-white">AI Career Agent</h1>
          </div>
        </div>

        <p className="text-xs leading-relaxed text-slate-400">
          Connected directly to your student profile, roadmap progress, completed courses, projects,
          and tracked applications.
        </p>

        <div className="space-y-3 border-t border-slate-800 pt-4 text-xs">
          <div className="flex justify-between gap-2">
            <span className="text-slate-400">Career Goal</span>
            <span className="font-medium text-white text-right">{workspace.careerGoal}</span>
          </div>
          <div className="flex justify-between gap-2">
            <span className="text-slate-400">Readiness Score</span>
            <span className="font-mono font-semibold text-blue-400 tabular-nums">
              {workspace.readiness.overall}%
            </span>
          </div>
          <div className="flex justify-between gap-2">
            <span className="text-slate-400">Projects Built</span>
            <span className="font-mono text-slate-200 tabular-nums">
              {workspace.projects.length}
            </span>
          </div>
          <div className="flex justify-between gap-2">
            <span className="text-slate-400">Courses Completed</span>
            <span className="font-mono text-slate-200 tabular-nums">
              {workspace.completedCourseIds.length}
            </span>
          </div>
        </div>

        <div className="border-t border-slate-800 pt-4">
          <div className="text-xs font-medium text-slate-300 mb-2">Detected Skill Gaps</div>
          {workspace.readiness.missingSkills.length === 0 ? (
            <p className="text-xs text-emerald-400">All core track skills are at 60%+.</p>
          ) : (
            <p className="text-xs text-amber-300 leading-relaxed">
              {workspace.readiness.missingSkills.join(' · ')}
            </p>
          )}
        </div>

        <div className="border-t border-slate-800 pt-4 space-y-2">
          <div className="text-xs font-medium text-slate-300">Suggested Questions</div>
          {STARTER_PROMPTS.map((prompt) => (
            <button
              key={prompt}
              type="button"
              disabled={sending}
              onClick={() => sendPrompt(prompt)}
              className="w-full rounded-lg border border-slate-800 bg-[#070B14] px-3 py-2 text-left text-xs text-slate-300 hover:border-blue-500/60 hover:text-white transition-colors cursor-pointer disabled:opacity-50"
            >
              {prompt}
            </button>
          ))}
        </div>
      </aside>

      {/* Conversation Workspace */}
      <section className="lg:col-span-8 rounded-2xl border border-slate-800 bg-[#0D1322] flex flex-col min-h-[600px] max-h-[78vh]">
        <div className="flex items-center justify-between gap-4 border-b border-slate-800 px-6 py-4">
          <div>
            <h2 className="font-display text-base font-semibold text-white">
              Personalized Career Advisor
            </h2>
            <p className="text-xs text-slate-400">
              Answers adapt automatically as you complete courses, projects, and milestones.
            </p>
          </div>
          <button
            type="button"
            disabled={resetting}
            onClick={handleReset}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 px-3 py-1.5 text-xs font-medium text-slate-300 hover:text-white cursor-pointer disabled:opacity-50"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Reset Thread</span>
          </button>
        </div>

        {error && (
          <div
            role="alert"
            className="mx-6 mt-4 rounded-xl border border-rose-500/40 bg-rose-950/40 px-4 py-3 text-xs text-rose-200"
          >
            {error}
          </div>
        )}

        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
          {workspace.agentHistory.map((msg) => (
            <div
              key={msg.id}
              className={`flex flex-col ${
                msg.role === 'user' ? 'items-end' : 'items-start'
              }`}
            >
              <div
                className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${
                  msg.role === 'user'
                    ? 'bg-blue-600 text-white'
                    : 'border border-slate-800 bg-[#070B14] text-slate-200'
                }`}
              >
                {msg.content}
              </div>

              {msg.linkedActions && msg.linkedActions.length > 0 && (
                <div className="mt-2.5 flex flex-wrap gap-2">
                  {msg.linkedActions.map((act, idx) => (
                    <button
                      key={`${act.targetPage}-${idx}`}
                      type="button"
                      onClick={() => onNavigate(act.targetPage)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-violet-500/40 bg-violet-600/15 px-3 py-1.5 text-xs font-medium text-violet-200 hover:bg-violet-600/25 transition-colors cursor-pointer"
                    >
                      <span>{act.label}</span>
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    </button>
                  ))}
                </div>
              )}
            </div>
          ))}

          {sending && (
            <div className="flex items-start">
              <div className="rounded-2xl border border-slate-800 bg-[#070B14] px-4 py-3 text-xs text-slate-400">
                Analyzing your CareerOS profile and generating guidance...
              </div>
            </div>
          )}
        </div>

        <form
          onSubmit={handleSubmit}
          className="border-t border-slate-800 p-4 flex items-center gap-3"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={`Ask anything about becoming a ${workspace.careerGoal}...`}
            className="flex-1 rounded-xl border border-slate-700 bg-[#070B14] px-4 py-2.5 text-sm text-white placeholder-slate-500 focus:border-blue-500 focus:outline-none"
          />
          <button
            type="submit"
            disabled={sending || !input.trim()}
            className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-500 transition-colors cursor-pointer disabled:opacity-50"
          >
            <Send className="h-4 w-4" />
            <span>Send</span>
          </button>
        </form>
      </section>
    </div>
  );
}
