import { isProPath } from "./lib/modeRoutes";
import { lazy, Suspense, useEffect, useState } from "react";
import { Routes, Route, useLocation, Navigate } from "react-router-dom";
import Nav from "./components/Nav";
import Tutorial from "./components/Tutorial";
import LearningSync from "./components/LearningSync";
import XpCelebration from "./components/XpCelebration";
const Home = lazy(() => import("./pages/Home"));
const ModulesOverview = lazy(() => import("./pages/ModulesOverview"));
const ModulePage = lazy(() => import("./pages/ModulePage"));
const Dashboard = lazy(() => import("./pages/Dashboard"));
const Companion = lazy(() => import("./pages/Companion"));
const CompanionSandbox = lazy(() =>
  import("./pages/Companion").then((m) => ({ default: m.CompanionSandbox })),
);
const RedTeamArena = lazy(() => import("./components/RedTeamArena"));
const NeuralConnections = lazy(() => import("./pages/NeuralConnections"));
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
  const isCompanionSandbox = location.pathname.startsWith("/companion/sandbox");
  const isArena = location.pathname.startsWith("/arena");
  const isProRoute = isProPath(location.pathname);
  const isTeacherRoute = location.pathname.startsWith("/teacher");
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

  // A new page starts at the top. Without this the browser keeps the old
  // scroll offset, so jumping between lessons lands mid-article.
  useEffect(() => {
    if (location.hash) return;
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
  }, [location.pathname, location.hash]);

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
        location.pathname === "/tour"
          ? "bg-[#091A12] text-[#E0E6D5]"
          : isProRoute || isTeacherRoute
          ? "bg-[var(--pro-bg)] text-[var(--pro-text)]"
          : "bg-[#FFFFFF] text-[#241C18]"
      } selection:bg-[#DEFBE9] selection:text-[#241C18]`}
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
            <Route
              path="/login"
              element={
                <LoginGate>
                  <AccountLogin />
                </LoginGate>
              }
            />
            <Route path="/reset-password" element={<ResetPassword />} />
            <Route path="/username" element={<ChooseUsername />} />
            <Route path="/profile" element={<ProfileSettings />} />
            <Route path="/arena/login" element={<ArenaLogin />} />
            <Route path="/signin" element={<Navigate to="/login" replace />} />
            <Route path="/sign-in" element={<Navigate to="/login" replace />} />
            <Route path="/modules" element={<ModulesOverview />} />
            <Route path="/modules/:moduleId" element={<ModulePage />} />
            <Route path="/dashboard" element={<Dashboard />} />
            <Route
              path="/companion"
              element={<Navigate to="/pro/experiment" replace />}
            />
            <Route element={<RequireAccount />}>
              <Route path="/companion/sandbox" element={<RedTeamArena />} />
            </Route>
            <Route
              path="/companion/sandbox/training"
              element={<Navigate to="/pro/experiment/training" replace />}
            />
            <Route
              path="/companion/connections"
              element={<Navigate to="/pro/experiment/connections" replace />}
            />
            <Route path="/leaderboard" element={<Leaderboard />} />
            <Route path="/reference" element={<Reference />} />
            <Route path="/glossary" element={<Glossary />} />
            <Route path="/report" element={<Report />} />
            <Route
              path="/challenges/hallucination-hunt"
              element={<HallucinationHunt />}
            />
            <Route
              path="/challenges/ethics-courtroom"
              element={<EthicsCourtroom />}
            />
            <Route
              path="/challenges/bias-detective"
              element={<BiasDetective />}
            />
            <Route path="/teacher/preview" element={<TeacherView demo />} />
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
            <Route path="/challenges" element={<Challenges />} />
            <Route element={<RequireAccount />}>
              <Route path="/challenges/duel" element={<DuelMode />} />
            </Route>
            <Route
              path="/challenges/concept-map"
              element={<ConceptMapBuilder />}
            />
            <Route path="/challenges/debug-the-ai" element={<DebugTheAI />} />
            <Route path="/challenges/ethics-story" element={<EthicsStory />} />
            <Route path="/challenges/adaptive" element={<AdaptiveQuiz />} />
            <Route path="/tools" element={<ToolCompare />} />
            <Route path="/settings" element={<AccessibilitySettings />} />
            <Route
              path="/accessibility-guide"
              element={<AccessibilityGuide />}
            />
            <Route path="/blasts" element={<Blasts />} />
            <Route
              path="/tour"
              element={
                <Suspense fallback={<div className="min-h-screen bg-[#091A12]" />}>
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
              <Route
                path="experiment/training"
                element={<CompanionSandbox />}
              />
              <Route
                path="experiment/connections"
                element={<NeuralConnections />}
              />
              <Route path="track/:trackId" element={<ProTrackPage />} />
              <Route
                path="track/:trackId/:lessonId"
                element={<ProLessonPage />}
              />
            </Route>
            <Route path="*" element={<NotFound />} />
          </Routes>
        </Suspense>
      </main>

      {!hideChrome && (
        <Tutorial open={tutorialOpen} onClose={() => setTutorialOpen(false)} />
      )}
      <XpCelebration />
    </div>
  );
}

export default App;
