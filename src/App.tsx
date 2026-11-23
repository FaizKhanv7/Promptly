import { isProPath } from "./lib/modeRoutes";
import { lazy, Suspense, useEffect, useState } from "react";
import { Routes, Route, useLocation, Navigate, Outlet } from "react-router-dom";
import { loadArenaSession } from "./lib/arenaSession";
import { isJudgeMode } from "./lib/judgeMode";
import Nav from "./components/Nav";
import Tutorial from "./components/Tutorial";
import LearningSync from "./components/LearningSync";
import XpCelebration from "./components/XpCelebration";
const PipTour = lazy(() => import("./components/PipTour"));
const Home = lazy(() => import("./pages/Home"));
const ModulesOverview = lazy(() => import("./pages/ModulesOverview"));
const ModulePage = lazy(() => import("./pages/ModulePage"));
const Dashboard = lazy(() => import("./pages/Dashboard"));
const Classroom = lazy(() => import("./pages/Classroom"));
const StudyPlanner = lazy(() => import("./pages/StudyPlanner"));
const Explore = lazy(() => import("./pages/Explore"));
const Companion = lazy(() => import("./pages/Companion"));
const RedTeamArena = lazy(() => import("./components/RedTeamArena"));
const NeuralConnections = lazy(() => import("./pages/NeuralConnections"));
const NeuralPlayground = lazy(() => import("./pages/NeuralPlayground"));
const Leaderboard = lazy(() => import("./pages/Leaderboard"));
const Reference = lazy(() => import("./pages/Reference"));
const Glossary = lazy(() => import("./pages/Glossary"));
const Report = lazy(() => import("./pages/Report"));
const HallucinationHunt = lazy(() => import("./pages/HallucinationHunt"));
const EthicsCourtroom = lazy(() => import("./pages/EthicsCourtroom"));
const BiasDetective = lazy(() => import("./pages/BiasDetective"));
const TeacherView = lazy(() => import("./pages/TeacherView"));
const DuelMode = lazy(() => import("./pages/DuelMode"));
const ConceptMapBuilder = lazy(() => import("./pages/ConceptMapBuilder"));
const DebugTheAI = lazy(() => import("./pages/DebugTheAI"));
const EthicsStory = lazy(() => import("./pages/EthicsStory"));
const ToolCompare = lazy(() => import("./pages/ToolCompare"));
const AdaptiveQuiz = lazy(() => import("./pages/AdaptiveQuiz"));
const AccessibilitySettings = lazy(
  () => import("./pages/AccessibilitySettings"),
);
const AccessibilityGuide = lazy(() => import("./pages/AccessibilityGuide"));
const Blasts = lazy(() => import("./pages/Blasts"));
const ArenaLogin = lazy(() => import("./pages/ArenaLogin"));
import AccountLogin from "./pages/AccountLogin";
import PortalRoute from "./components/PortalRoute";
import RequireAccount from "./components/RequireAccount";
import ResetPassword from "./pages/ResetPassword";
import NotFound from "./pages/NotFound";
const ArenaShell = lazy(() => import("./pages/arena/ArenaShell"));
const ArenaHub = lazy(() => import("./pages/arena/ArenaHub"));
const ArenaBattle = lazy(() => import("./pages/arena/ArenaBattle"));
const ArenaPets = lazy(() => import("./pages/arena/ArenaPets"));
const ArenaShop = lazy(() => import("./pages/arena/ArenaShop"));
const ArenaStats = lazy(() => import("./pages/arena/ArenaStats"));
const ArenaList = lazy(() => import("./pages/arena/ArenaList"));
const ProLayout = lazy(() => import("./pages/pro/ProLayout"));
const ProHub = lazy(() => import("./pages/pro/ProHub"));
const ProExplore = lazy(() => import("./pages/pro/ProExplore"));
const ProLabTool = lazy(() => import("./pages/pro/ProLabTool"));
const ProModules = lazy(() => import("./pages/pro/ProModules"));
const ProDashboard = lazy(() => import("./pages/pro/ProDashboard"));
const ProTrackPage = lazy(() => import("./pages/pro/ProTrackPage"));
const ProLessonPage = lazy(() => import("./pages/pro/ProLessonPage"));
import ProfileSettings from "./pages/ProfileSettings";
import ChooseUsername from "./pages/ChooseUsername";
import { useAuth } from "./context/AuthContext";

// The tour is heavy on animation code; keep it out of the main bundle.
const Challenges = lazy(() => import("./pages/Challenges"));
const AiTour = lazy(() => import("./pages/AiTour"));

/**
 * `/` — sends signed-in users to /modules and shows guests the public home.
 * While the session is still loading we show nothing (RequireAccount handles
 * its own spinner for the protected routes, so we stay consistent here).
 */
function HomeRedirect() {
  const { user, loading } = useAuth();
  if (loading) return <div className="min-h-screen" />;
  if (user) return <Navigate to="/modules" replace />;
  return <Home />;
}

function ProHome() {
  const { user } = useAuth();
  return user ? <Navigate to="/pro/modules" replace /> : <ProHub />;
}

function ArenaGate() {
  return loadArenaSession() || isJudgeMode() ? <Outlet /> : <RequireAccount />;
}

function App() {
  const [tutorialOpen, setTutorialOpen] = useState(false);
  const location = useLocation();
  const { user } = useAuth();
  const isCompanionSandbox = location.pathname.startsWith("/companion/sandbox");
  const isArena = location.pathname.startsWith("/arena");
  const isProRoute = isProPath(location.pathname);
  const isTeacherRoute = location.pathname === "/teacher" || location.pathname.startsWith("/teacher/");
  const isLoginPage =
    location.pathname === "/login" ||
    location.pathname === "/signin" ||
    location.pathname === "/sign-in";
  // The Arena, Pro mode, teacher workspace, and login page have no global nav.
  const hideChrome =
    location.pathname === "/tour" ||
    isCompanionSandbox ||
    isArena ||
    isProRoute ||
    isTeacherRoute ||
    isLoginPage;

  // A new page starts at the top unless a section link supplies an anchor.
  useEffect(() => {
    if (location.hash) return;
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
  }, [location.pathname, location.hash]);

  return (
    // Keep negative-z backdrops inside the app’s stacking context.
    <div
      className={`relative isolate min-h-screen ${
        location.pathname === "/tour"
          ? "bg-[#FFFFFF] text-[#241C18]"
          : isProRoute || isTeacherRoute
          ? "bg-[var(--pro-bg)] text-[var(--pro-text)]"
          : "bg-[#FFFFFF] text-[#241C18]"
      } selection:bg-[#DDFBE8] selection:text-[#241C18]`}
    >
      <a className="skip-link" href="#main-content">
        Skip to content
      </a>
      {!hideChrome && <Nav onOpenTutorial={() => setTutorialOpen(true)} />}

      <LearningSync />
      <main id="main-content">
        <Suspense
          fallback={
            <div
              role="status"
              className="min-h-[60dvh] px-6 pt-32 text-[#615448]"
            >
              Opening your learning space…
            </div>
          }
        >
          <Routes>
            <Route path="/" element={<HomeRedirect />} />
            <Route path="/login" element={<AccountLogin />} />
            <Route path="/reset-password" element={<ResetPassword />} />
            <Route path="/username" element={<ChooseUsername />} />
            <Route path="/signin" element={<Navigate to="/login" replace />} />
            <Route path="/sign-in" element={<Navigate to="/login" replace />} />
            <Route path="/arena/login" element={<ArenaLogin />} />
            <Route path="/reference" element={<Reference />} />
            <Route path="/explore/:feature" element={<Explore />} />
            <Route path="/practice" element={<Navigate to="/modules" replace />} />
            <Route path="/settings" element={<AccessibilitySettings />} />
            <Route
              path="/accessibility-guide"
              element={<AccessibilityGuide />}
            />
            <Route path="/teacher/preview" element={<TeacherView demo />} />
            <Route
              path="/companion"
              element={<Navigate to="/pro/lab" replace />}
            />
            <Route
              path="/companion/sandbox/training"
              element={<Navigate to="/pro/lab" replace />}
            />
            <Route
              path="/companion/connections"
              element={<Navigate to="/pro/lab/connections" replace />}
            />
            <Route
              path="/teacher"
              element={
                <PortalRoute teacher>
                  <TeacherView />
                </PortalRoute>
              }
            />
            <Route
              path="/student"
              element={
                <PortalRoute>
                  <Dashboard />
                </PortalRoute>
              }
            />
            <Route path="/portal" element={<PortalRoute landing />} />

            <Route path="/pro" element={<ProLayout />}>
              <Route index element={<ProHome />} />
              <Route path="explore/modules" element={<ProExplore feature="modules" />} />
              <Route path="explore/lab" element={<ProExplore feature="lab" />} />
              <Route path="experiment" element={<Navigate to="/pro/lab" replace />} />
              <Route path="experiment/training" element={<Navigate to="/pro/lab" replace />} />
              <Route path="experiment/connections" element={<Navigate to="/pro/lab/connections" replace />} />
              <Route element={<RequireAccount />}>
                <Route path="modules" element={<ProModules />} />
                <Route path="dashboard" element={<ProDashboard />} />
                <Route path="lab" element={<Companion />} />
                <Route path="lab/tools/:toolId" element={<ProLabTool />} />
                <Route path="lab/connections" element={<NeuralConnections />} />
                <Route path="track/:trackId" element={<ProTrackPage />} />
                <Route path="track/:trackId/:lessonId" element={<ProLessonPage />} />
              </Route>
            </Route>

            {/* The Arena also accepts its own classroom login (ArenaLogin). */}
            <Route element={<ArenaGate />}>
                <Route path="/arena" element={<ArenaShell />}>
                  <Route index element={<ArenaHub />} />
                  <Route path="list" element={<ArenaList />} />
                  <Route path="pets" element={<ArenaPets />} />
                  <Route path="shop" element={<ArenaShop />} />
                  <Route path="stats" element={<ArenaStats />} />
                  <Route path="battle/:enemyId" element={<ArenaBattle />} />
                </Route>
            </Route>

            {/* The landing page is the public overview; everything you learn,
                play or track with needs a signed-in account. RequireAccount
                sends visitors to /login and back to the page they wanted. */}
            <Route element={<RequireAccount judges={false} />}>
              <Route path="/profile" element={<ProfileSettings />} />
              <Route path="/classroom" element={<Classroom />} />
            </Route>
            <Route element={<RequireAccount />}>
              <Route path="/modules" element={<ModulesOverview />} />
              <Route path="/modules/:moduleId" element={<ModulePage />} />
              <Route path="/dashboard" element={<Dashboard />} />
              <Route path="/calendar" element={<StudyPlanner />} />
              <Route path="/planner" element={<Navigate to="/calendar" replace />} />
              <Route path="/companion/sandbox" element={<RedTeamArena />} />
              <Route path="/leaderboard" element={<Leaderboard />} />
              <Route path="/glossary" element={<Glossary />} />
              <Route path="/report" element={<Report />} />
              <Route path="/challenges" element={<Challenges />} />
              <Route path="/challenges/hallucination-hunt" element={<HallucinationHunt />} />
              <Route path="/challenges/ethics-courtroom" element={<EthicsCourtroom />} />
              <Route path="/challenges/bias-detective" element={<BiasDetective />} />
              <Route path="/challenges/duel" element={<DuelMode />} />
              <Route path="/challenges/concept-map" element={<ConceptMapBuilder />} />
              <Route path="/challenges/debug-the-ai" element={<DebugTheAI />} />
              <Route path="/challenges/ethics-story" element={<EthicsStory />} />
              <Route path="/challenges/adaptive" element={<AdaptiveQuiz />} />
              <Route path="/tools" element={<ToolCompare />} />
              <Route path="/playground" element={<NeuralPlayground />} />
              <Route path="/blasts" element={<Blasts />} />
              <Route
                path="/tour"
                element={
                  <Suspense fallback={<div className="min-h-screen bg-[#FFFFFF]" />}>
                    <AiTour />
                  </Suspense>
                }
              />
            </Route>
            <Route path="*" element={<NotFound />} />
          </Routes>
        </Suspense>
      </main>

      {!hideChrome && (
        <>
          <Tutorial open={tutorialOpen} onClose={() => setTutorialOpen(false)} />
          <Suspense fallback={null}>
            <PipTour canTour={location.pathname === '/' && !user} />
          </Suspense>
        </>
      )}
      <XpCelebration />
    </div>
  );
}

export default App;
