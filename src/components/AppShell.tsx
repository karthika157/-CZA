import { useState, type ReactNode } from 'react';
import {
  BookOpen,
  Bot,
  Briefcase,
  Compass,
  FolderGit2,
  LayoutDashboard,
  LogOut,
  Map,
  Menu,
  Sparkles,
  UserCheck,
  X,
} from 'lucide-react';
import type { AppPage, StudentWorkspace } from '../types/career';

interface AppShellProps {
  workspace: StudentWorkspace;
  activePage: AppPage;
  onNavigate: (page: AppPage) => void;
  onSignOut: () => void;
  children: ReactNode;
}

const NAV_ITEMS: { id: AppPage; label: string; icon: typeof LayoutDashboard }[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'discover', label: 'Career Discovery', icon: Compass },
  { id: 'roadmap', label: 'My Roadmap', icon: Map },
  { id: 'learning', label: 'Learning Hub', icon: BookOpen },
  { id: 'projects', label: 'Project Studio', icon: FolderGit2 },
  { id: 'opportunities', label: 'Opportunities', icon: Sparkles },
  { id: 'profile', label: 'Professional Profile', icon: UserCheck },
  { id: 'jobs', label: 'Job Preparation', icon: Briefcase },
  { id: 'agent', label: 'AI Career Agent', icon: Bot },
];

export default function AppShell({
  workspace,
  activePage,
  onNavigate,
  onSignOut,
  children,
}: AppShellProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [avatarError, setAvatarError] = useState(false);

  const currentItem = NAV_ITEMS.find((i) => i.id === activePage) ?? NAV_ITEMS[0];

  const handleNav = (page: AppPage) => {
    onNavigate(page);
    setMobileOpen(false);
  };

  return (
    <div className="min-h-screen bg-[#070B14] text-slate-100 flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 border-r border-slate-800/90 bg-[#0A101D]">
        <div className="flex h-16 items-center justify-between px-6 border-b border-slate-800/80">
          <button
            type="button"
            onClick={() => handleNav('dashboard')}
            className="font-display text-lg font-bold tracking-tight text-white cursor-pointer"
          >
            CareerOS
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-5 space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activePage === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNav(item.id)}
                className={`w-full flex items-center gap-3 rounded-lg px-3.5 py-2.5 text-sm font-medium transition-colors cursor-pointer ${
                  active
                    ? 'bg-blue-600/15 text-blue-300 border border-blue-500/30'
                    : 'text-slate-400 hover:bg-slate-800/50 hover:text-slate-100 border border-transparent'
                }`}
              >
                <Icon className={`h-4 w-4 shrink-0 ${active ? 'text-blue-400' : 'text-slate-500'}`} />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="border-t border-slate-800/80 p-4 space-y-3">
          <div className="flex items-center gap-3">
            {!avatarError ? (
              <img
                src="/src/assets/images/student_avatar_portrait_1796278263252.jpg"
                alt={workspace.user.name}
                referrerPolicy="no-referrer"
                onError={() => setAvatarError(true)}
                className="h-9 w-9 rounded-full object-cover border border-slate-700 shrink-0"
              />
            ) : (
              <div className="h-9 w-9 rounded-full bg-blue-600/20 border border-blue-500/40 flex items-center justify-center text-xs font-semibold text-blue-300 shrink-0">
                {workspace.user.name.slice(0, 2).toUpperCase()}
              </div>
            )}
            <div className="min-w-0 flex-1">
              <div className="truncate text-sm font-medium text-white">{workspace.user.name}</div>
              <div className="truncate text-xs text-slate-400 tabular-nums">
                Readiness {workspace.readiness.overall}% · {workspace.skillLevel}
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={onSignOut}
            className="w-full inline-flex items-center justify-center gap-2 rounded-lg border border-slate-800 py-2 text-xs font-medium text-slate-400 hover:border-slate-700 hover:text-white transition-colors cursor-pointer"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/70"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-10 flex w-72 flex-col bg-[#0A101D] border-r border-slate-800">
            <div className="flex h-16 items-center justify-between px-5 border-b border-slate-800">
              <span className="font-display text-lg font-bold text-white">CareerOS</span>
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                className="p-2 text-slate-400 hover:text-white cursor-pointer"
                aria-label="Close navigation"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = activePage === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleNav(item.id)}
                    className={`w-full flex items-center gap-3 rounded-lg px-3.5 py-2.5 text-sm font-medium transition-colors cursor-pointer ${
                      active
                        ? 'bg-blue-600/15 text-blue-300'
                        : 'text-slate-400 hover:bg-slate-800/50 hover:text-white'
                    }`}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
            <div className="border-t border-slate-800 p-4">
              <button
                type="button"
                onClick={onSignOut}
                className="w-full inline-flex items-center justify-center gap-2 rounded-lg border border-slate-800 py-2 text-xs font-medium text-slate-300 hover:text-white cursor-pointer"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span>Sign Out</span>
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content Viewport */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-4 border-b border-slate-800/80 bg-[#070B14]/90 px-4 sm:px-8 backdrop-blur-md">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden rounded-lg border border-slate-800 p-2 text-slate-300 hover:text-white cursor-pointer"
              aria-label="Open navigation"
            >
              <Menu className="h-4 w-4" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="text-slate-500 hidden sm:inline">CareerOS</span>
              <span className="text-slate-600 hidden sm:inline">/</span>
              <span className="font-display font-semibold text-white truncate">
                {currentItem.label}
              </span>
              <span className="hidden md:inline text-slate-600">·</span>
              <span className="hidden md:inline text-xs text-slate-400 truncate max-w-[240px]">
                Goal: {workspace.careerGoal}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {activePage !== 'agent' && (
              <button
                type="button"
                onClick={() => handleNav('agent')}
                className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-500 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Bot className="h-3.5 w-3.5" />
                <span>Ask AI Agent</span>
              </button>
            )}
          </div>
        </header>

        <main className="flex-1 px-4 sm:px-8 py-8 max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
