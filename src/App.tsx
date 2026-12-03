import { useState } from 'react';
import { api, setAuthToken } from './lib/api';
import type { AppPage, StudentWorkspace } from './types/career';
import LandingPage from './components/LandingPage';
import AuthPage from './components/AuthPage';
import OnboardingPage from './components/OnboardingPage';
import AppShell from './components/AppShell';
import DashboardPage from './components/DashboardPage';
import DiscoveryPage from './components/DiscoveryPage';
import RoadmapPage from './components/RoadmapPage';
import LearningHubPage from './components/LearningHubPage';
import ProjectStudioPage from './components/ProjectStudioPage';
import OpportunitiesPage from './components/OpportunitiesPage';
import ProfilePage from './components/ProfilePage';
import JobsPrepPage from './components/JobsPrepPage';
import AgentPage from './components/AgentPage';

export default function App() {
  const [workspace, setWorkspace] = useState<StudentWorkspace | null>(null);
  const [page, setPage] = useState<AppPage>('landing');
  const [authMode, setAuthMode] = useState<'login' | 'signup'>('signup');
  const [demoLoading, setDemoLoading] = useState(false);
  const [globalError, setGlobalError] = useState<string | null>(null);

  function handleAuthenticated(ws: StudentWorkspace) {
    setGlobalError(null);
    setWorkspace(ws);
    setPage(ws.onboardingCompleted ? 'dashboard' : 'onboarding');
  }

  async function handleDemoLaunch() {
    setGlobalError(null);
    setDemoLoading(true);
    try {
      const res = await api.demoLogin();
      setAuthToken(res.token);
      handleAuthenticated(res.workspace);
    } catch (err) {
      setGlobalError(err instanceof Error ? err.message : 'Unable to load demo workspace.');
    } finally {
      setDemoLoading(false);
    }
  }

  function handleSignOut() {
    setAuthToken(null);
    setWorkspace(null);
    setPage('landing');
  }

  if (!workspace) {
    if (page === 'auth') {
      return (
        <AuthPage
          initialMode={authMode}
          onBack={() => setPage('landing')}
          onAuthenticated={handleAuthenticated}
        />
      );
    }

    return (
      <>
        {globalError && (
          <div className="bg-rose-950 border-b border-rose-500/40 px-6 py-3 text-center text-sm text-rose-200">
            {globalError}
          </div>
        )}
        <LandingPage
          onGetStarted={() => {
            setAuthMode('signup');
            setPage('auth');
          }}
          onSignIn={() => {
            setAuthMode('login');
            setPage('auth');
          }}
          onDemoLogin={handleDemoLaunch}
          demoLoading={demoLoading}
        />
      </>
    );
  }

  if (!workspace.onboardingCompleted || page === 'onboarding') {
    return (
      <OnboardingPage
        workspace={workspace}
        onComplete={(updated) => {
          setWorkspace(updated);
          setPage('dashboard');
        }}
      />
    );
  }

  return (
    <AppShell
      workspace={workspace}
      activePage={page}
      onNavigate={setPage}
      onSignOut={handleSignOut}
    >
      {page === 'dashboard' && (
        <DashboardPage
          workspace={workspace}
          onWorkspaceUpdate={setWorkspace}
          onNavigate={setPage}
        />
      )}
      {page === 'discover' && (
        <DiscoveryPage
          workspace={workspace}
          onWorkspaceUpdate={setWorkspace}
          onNavigate={setPage}
        />
      )}
      {page === 'roadmap' && (
        <RoadmapPage workspace={workspace} onWorkspaceUpdate={setWorkspace} />
      )}
      {page === 'learning' && (
        <LearningHubPage workspace={workspace} onWorkspaceUpdate={setWorkspace} />
      )}
      {page === 'projects' && (
        <ProjectStudioPage workspace={workspace} onWorkspaceUpdate={setWorkspace} />
      )}
      {page === 'opportunities' && (
        <OpportunitiesPage workspace={workspace} onWorkspaceUpdate={setWorkspace} />
      )}
      {page === 'profile' && (
        <ProfilePage workspace={workspace} onWorkspaceUpdate={setWorkspace} />
      )}
      {page === 'jobs' && (
        <JobsPrepPage workspace={workspace} onWorkspaceUpdate={setWorkspace} />
      )}
      {page === 'agent' && (
        <AgentPage
          workspace={workspace}
          onWorkspaceUpdate={setWorkspace}
          onNavigate={setPage}
        />
      )}
    </AppShell>
  );
}
