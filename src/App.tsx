import { lazy, Suspense, useEffect, useState } from 'react';
import { Routes, Route, useLocation, Navigate } from 'react-router-dom';
import Nav from './components/Nav';
import Tutorial, { TUTORIAL_STORAGE_KEY } from './components/Tutorial';
import XpCelebration from './components/XpCelebration';
import Home from './pages/Home';
import ModulesOverview from './pages/ModulesOverview';
import ModulePage from './pages/ModulePage';
import Dashboard from './pages/Dashboard';
import Companion, { CompanionSandbox } from './pages/Companion';
import RedTeamArena from './components/RedTeamArena';
import NeuralConnections from './pages/NeuralConnections';
import Leaderboard from './pages/Leaderboard';
import Reference from './pages/Reference';
import Glossary from './pages/Glossary';
import Report from './pages/Report';
import HallucinationHunt from './pages/HallucinationHunt';
import EthicsCourtroom from './pages/EthicsCourtroom';
import BiasDetective from './pages/BiasDetective';
import TeacherView from './pages/TeacherView';
import DuelMode from './pages/DuelMode';
import ConceptMapBuilder from './pages/ConceptMapBuilder';
import DebugTheAI from './pages/DebugTheAI';
import EthicsStory from './pages/EthicsStory';
import ToolCompare from './pages/ToolCompare';
import AdaptiveQuiz from './pages/AdaptiveQuiz';
import AccessibilitySettings from './pages/AccessibilitySettings';
import AccessibilityGuide from './pages/AccessibilityGuide';
import Blasts from './pages/Blasts';
import ArenaLogin from './pages/ArenaLogin';
import AccountLogin from './pages/AccountLogin';
import PortalRoute from './components/PortalRoute';
import RequireAccount from './components/RequireAccount';
import ResetPassword from './pages/ResetPassword';
import NotFound from './pages/NotFound';
import ArenaShell from './pages/arena/ArenaShell';
import ArenaHub from './pages/arena/ArenaHub';
import ArenaBattle from './pages/arena/ArenaBattle';
import ArenaPets from './pages/arena/ArenaPets';
import ArenaShop from './pages/arena/ArenaShop';
import ArenaStats from './pages/arena/ArenaStats';
import ArenaList from './pages/arena/ArenaList';
import ProLayout from './pages/pro/ProLayout';
import ProHub from './pages/pro/ProHub';
import ProModules from './pages/pro/ProModules';
import ProDashboard from './pages/pro/ProDashboard';
import ProTrackPage from './pages/pro/ProTrackPage';
import ProLessonPage from './pages/pro/ProLessonPage';
import ProfileSettings from './pages/ProfileSettings';
import ChooseUsername from './pages/ChooseUsername';
import { useAuth } from './context/AuthContext';

// The tour is heavy on animation code; keep it out of the main bundle.
const AiTour = lazy(() => import('./pages/AiTour'));

/**
 * `/` — sends signed-in users to /modules, everyone else to /login.
 * `/login` — sends already-signed-in users straight to /modules.
 * While the session is still loading we show nothing (RequireAccount handles
 * its own spinner for the protected routes, so we stay consistent here).
 */
function HomeRedirect() {
  const { user, loading } = useAuth();
  if (loading) return <div className="min-h-screen" />;
  if (user) return <Navigate to="/modules" replace />;
  return <Home />;
}

function LoginGate({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  if (loading) return <div className="min-h-screen" />;
  if (user) return <Navigate to="/modules" replace />;
  return <>{children}</>;
}

function App() {
  const [tutorialOpen, setTutorialOpen] = useState(false);
  const location = useLocation();
  const isCompanionSandbox = location.pathname.startsWith('/companion/sandbox');
  const isArena = location.pathname.startsWith('/arena');
  const isProRoute = location.pathname.startsWith('/pro');
  const isTeacherRoute = location.pathname.startsWith('/teacher');
  const isLoginPage = location.pathname === '/login' || location.pathname === '/signin' || location.pathname === '/sign-in';
  // The Arena, Pro mode, teacher workspace, and login page have no global nav.
  const hideChrome = isCompanionSandbox || isArena || isProRoute || isTeacherRoute || isLoginPage;

  // A new page starts at the top. Without this the browser keeps the old
  // scroll offset, so jumping between lessons lands mid-article.
  useEffect(() => {
    if (location.hash) return;
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
  }, [location.pathname, location.hash]);

  useEffect(() => {
    if (location.pathname !== '/modules') {
      setTutorialOpen(false);
      return;
    }

    setTutorialOpen(window.localStorage.getItem(TUTORIAL_STORAGE_KEY) !== '1');
  }, [location.pathname]);

  return (
    // Home keeps the black-to-blue hero gradient; every other page is pure
    // black so the 3D/particle work on the landing page reads as the
    // "special" moment rather than the default background everywhere.
    //
    // `isolate` matters here, not just cosmetics: without it, this div has
    // no z-index of its own, so it never becomes a stacking context. That
    // left CodeBackdrop's -z-10 with nothing to be "-10" relative to except
    // the real root: which put it behind <body>'s own opaque background
    // (index.css: `body { background: #000 }`), not just behind the brain.
    // `isolate` gives this div its own stacking context so -z-10 correctly
    // means "behind my siblings," and CodeBackdrop actually renders.
    <div
      className={`relative isolate min-h-screen ${
        isProRoute || isTeacherRoute ? 'bg-[var(--pro-bg)] text-[var(--pro-text)]' : 'bg-[#FFFFFF] text-[#241C18]'
      } selection:bg-[#DEFBE9] selection:text-[#241C18]`}
    >
      {!hideChrome && <Nav onOpenTutorial={() => setTutorialOpen(true)} />}

      <main>
      <Routes>
        <Route path="/" element={<HomeRedirect />} />
        <Route path="/login" element={<LoginGate><AccountLogin /></LoginGate>} />
        <Route path="/reset-password" element={<ResetPassword />} />
        <Route path="/username" element={<ChooseUsername />} />
        <Route path="/profile" element={<ProfileSettings />} />
        <Route path="/arena/login" element={<ArenaLogin />} />
        <Route path="/signin" element={<Navigate to="/login" replace />} />
        <Route path="/sign-in" element={<Navigate to="/login" replace />} />
        <Route element={<RequireAccount />}>
        <Route path="/modules" element={<ModulesOverview />} />
        <Route path="/modules/:moduleId" element={<ModulePage />} />
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/companion" element={<Navigate to="/pro/experiment" replace />} />
        <Route path="/companion/sandbox" element={<RedTeamArena />} />
        <Route path="/companion/sandbox/training" element={<Navigate to="/pro/experiment/training" replace />} />
        <Route path="/companion/connections" element={<Navigate to="/pro/experiment/connections" replace />} />
        <Route path="/leaderboard" element={<Leaderboard />} />
        <Route path="/reference" element={<Reference />} />
        <Route path="/glossary" element={<Glossary />} />
        <Route path="/report" element={<Report />} />
        <Route path="/challenges/hallucination-hunt" element={<HallucinationHunt />} />
        <Route path="/challenges/ethics-courtroom" element={<EthicsCourtroom />} />
        <Route path="/challenges/bias-detective" element={<BiasDetective />} />
        <Route path="/teacher" element={<PortalRoute teacher><TeacherView /></PortalRoute>} />
        <Route path="/student" element={<PortalRoute><Dashboard /></PortalRoute>} />
        <Route path="/portal" element={<PortalRoute landing />} />
        <Route path="/challenges/duel" element={<DuelMode />} />
        <Route path="/challenges/concept-map" element={<ConceptMapBuilder />} />
        <Route path="/challenges/debug-the-ai" element={<DebugTheAI />} />
        <Route path="/challenges/ethics-story" element={<EthicsStory />} />
        <Route path="/challenges/adaptive" element={<AdaptiveQuiz />} />
        <Route path="/tools" element={<ToolCompare />} />
        <Route path="/settings" element={<AccessibilitySettings />} />
        <Route path="/accessibility-guide" element={<AccessibilityGuide />} />
        <Route path="/blasts" element={<Blasts />} />
        <Route
          path="/tour"
          element={
            <Suspense fallback={<div className="min-h-screen" />}>
              <AiTour />
            </Suspense>
          }
        />
        <Route path="/arena" element={<ArenaShell />}>
          <Route index element={<ArenaHub />} />
          <Route path="list" element={<ArenaList />} />
          <Route path="pets" element={<ArenaPets />} />
          <Route path="shop" element={<ArenaShop />} />
          <Route path="stats" element={<ArenaStats />} />
          <Route path="battle/:enemyId" element={<ArenaBattle />} />
        </Route>
        <Route path="/pro" element={<ProLayout />}>
          <Route index element={<ProHub />} />
          <Route path="modules" element={<ProModules />} />
          <Route path="dashboard" element={<ProDashboard />} />
          <Route path="experiment" element={<Companion />} />
          <Route path="experiment/training" element={<CompanionSandbox />} />
          <Route path="experiment/connections" element={<NeuralConnections />} />
          <Route path="track/:trackId" element={<ProTrackPage />} />
          <Route path="track/:trackId/:lessonId" element={<ProLessonPage />} />
        </Route>
        </Route>
        <Route path="*" element={<NotFound />} />
      </Routes>
      </main>

      {!hideChrome && <Tutorial open={tutorialOpen} onClose={() => setTutorialOpen(false)} />}
      <XpCelebration />
    </div>
  );
}

export default App;
