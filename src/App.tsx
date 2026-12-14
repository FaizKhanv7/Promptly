import { useAccessibility } from "./context/AccessibilityContext";
import { setPageLanguage } from "./lib/pageTranslator";
import { isProPath } from "./lib/modeRoutes";
import { lazy, Suspense, useEffect } from "react";
import { Routes, Route, useLocation, Navigate } from "react-router-dom";
import { lockedInfoPage } from "./lib/featureLocks";
import { useLearner } from "./lib/useLearner";
import Nav from "./components/Nav";
import ScrollIndicator from "./components/ScrollIndicator";
import ArenaTransition from "./components/ArenaTransition";
import TourTransition from "./components/TourTransition";
import { startGuide, useJudgeGuide } from "./lib/judgeGuide";
import { useSpawnAnimations } from "./lib/spawn";
import XpCelebration from "./components/XpCelebration";
const PipTour = lazy(() => import("./components/PipTour"));
const Home = lazy(() => import("./pages/Home"));
const ModulesOverview = lazy(() => import("./pages/ModulesOverview"));
const ModulePage = lazy(() => import("./pages/ModulePage"));
const Dashboard = lazy(() => import("./pages/Dashboard"));
const StudyPlanner = lazy(() => import("./pages/StudyPlanner"));
const Explore = lazy(() => import("./pages/Explore"));
const Companion = lazy(() => import("./pages/Companion"));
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
const JoinClass = lazy(() => import("./pages/JoinClass"));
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
import NotFound from "./pages/NotFound";
const ArenaShell = lazy(() => import("./pages/arena/ArenaShell"));
const ArenaHub = lazy(() => import("./pages/arena/ArenaHub"));
const ArenaBattle = lazy(() => import("./pages/arena/ArenaBattle"));
const ArenaPets = lazy(() => import("./pages/arena/ArenaPets"));
const ArenaTrader = lazy(() => import("./pages/arena/ArenaTrader"));
const ArenaWizard = lazy(() => import("./pages/arena/ArenaWizard"));
const ArenaStats = lazy(() => import("./pages/arena/ArenaStats"));
const ArenaList = lazy(() => import("./pages/arena/ArenaList"));
const ProLayout = lazy(() => import("./pages/pro/ProLayout"));
const ProHub = lazy(() => import("./pages/pro/ProHub"));
const ProExplore = lazy(() => import("./pages/pro/ProExplore"));
const ProLabTool = lazy(() => import("./pages/pro/ProLabTool"));
const ProLabLibrary = lazy(() => import("./pages/pro/ProLabLibrary"));
const ProNeuralLab = lazy(() => import("./pages/pro/ProNeuralLab"));
const ProModules = lazy(() => import("./pages/pro/ProModules"));
const ProDashboard = lazy(() => import("./pages/pro/ProDashboard"));
const ProTrackPage = lazy(() => import("./pages/pro/ProTrackPage"));
const ProLessonPage = lazy(() => import("./pages/pro/ProLessonPage"));
const Welcome = lazy(() => import("./pages/Welcome"));
const MyProfile = lazy(() => import("./pages/MyProfile"));
const Certificate = lazy(() => import("./pages/Certificate"));
const CnnExplainer = lazy(() => import("./pages/labs/CnnExplainer"));
const TeachMachine = lazy(() => import("./pages/labs/TeachMachine"));
const AgentFactory = lazy(() => import("./pages/labs/AgentFactory"));

// The tour is heavy on animation code; keep it out of the main bundle.
const Challenges = lazy(() => import("./pages/Challenges"));
const AiTour = lazy(() => import("./pages/AiTour"));

/** `/judges`: a short link that opens the judge guide at its first stop. */
function StartJudgeGuide() {
  useEffect(() => { startGuide(); }, []);
  return <Navigate to="/" replace />;
}

/** Keeps the whole page in the chosen language, including after a reload. */
function PageTranslation() {
  const { language } = useAccessibility();
  useEffect(() => {
    void setPageLanguage(language);
  }, [language]);
  return null;
}

function App() {
  const location = useLocation();
  const isCompanionSandbox = location.pathname.startsWith("/companion/sandbox");
  const isArena = location.pathname.startsWith("/arena");
  const isProRoute = isProPath(location.pathname);
  // Cards, headings and pictures rise into place as they come on screen.
  useSpawnAnimations(!useAccessibility().reduceMotion);
  // Judges on the judge tour see every page, profile or not.
  const judgeTour = useJudgeGuide().active;
  const lockedTo = useLearner() || judgeTour ? null : lockedInfoPage(location.pathname);
  // The Arena and Pro mode have no global nav.
  const hideChrome =
    location.pathname === "/tour" ||
    isCompanionSandbox ||
    isArena ||
    isProRoute;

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
          ? "bg-black text-[#D9FFE6]"
          : isProRoute
          ? "bg-[var(--pro-bg)] text-[var(--pro-text)]"
          : "bg-transparent text-ink"
      } selection:bg-[#DDFBE8] selection:text-ink`}
    >
      <ScrollIndicator />
      <ArenaTransition />
      <TourTransition />
      <a className="skip-link" href="#main-content">
        Skip to content
      </a>
      {!hideChrome && <Nav />}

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
          {/* Until someone makes Promptly theirs, the features show their info pages. */}
          {lockedTo ? (
            <Navigate to={lockedTo} replace />
          ) : (
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/welcome" element={<Welcome />} />
            <Route path="/profile" element={<MyProfile />} />
            <Route path="/certificate" element={<Certificate />} />
            <Route path="/judges" element={<StartJudgeGuide />} />
            {/* There are no accounts any more; old sign-in links land somewhere useful. */}
            {["/login", "/signin", "/sign-in", "/username"].map((path) => (
              <Route key={path} path={path} element={<Navigate to="/welcome" replace />} />
            ))}
            <Route path="/reset-password" element={<Navigate to="/" replace />} />
            <Route path="/arena/login" element={<Navigate to="/arena" replace />} />
            <Route path="/reference" element={<Reference />} />
            <Route path="/explore/:feature" element={<Explore />} />
            <Route path="/practice" element={<Navigate to="/modules" replace />} />
            <Route path="/settings" element={<AccessibilitySettings />} />
            <Route path="/accessibility-guide" element={<AccessibilityGuide />} />
            <Route path="/teacher" element={<TeacherView />} />
            <Route path="/join" element={<JoinClass />} />
            <Route path="/teacher/preview" element={<Navigate to="/teacher?class=sample" replace />} />
            {["/classroom", "/portal"].map((path) => (
              <Route key={path} path={path} element={<Navigate to="/teacher" replace />} />
            ))}
            <Route path="/student" element={<Navigate to="/dashboard" replace />} />
            <Route path="/companion" element={<Navigate to="/pro/lab" replace />} />
            <Route path="/companion/sandbox/training" element={<Navigate to="/pro/lab" replace />} />
            <Route path="/companion/connections" element={<Navigate to="/pro/lab/connections" replace />} />

            <Route path="/pro" element={<ProLayout />}>
              <Route index element={<ProHub />} />
              <Route path="explore/modules" element={<ProExplore feature="modules" />} />
              <Route path="explore/lab" element={<ProExplore feature="lab" />} />
              <Route path="experiment" element={<Navigate to="/pro/lab" replace />} />
              <Route path="experiment/training" element={<Navigate to="/pro/lab" replace />} />
              <Route path="experiment/connections" element={<Navigate to="/pro/lab/connections" replace />} />
              <Route path="modules" element={<ProModules />} />
              <Route path="dashboard" element={<ProDashboard />} />
              <Route path="lab" element={<ProLabLibrary />} />
              <Route path="lab/train" element={<Companion />} />
              <Route path="lab/tools/:toolId" element={<ProLabTool />} />
              <Route path="lab/neural-network" element={<ProNeuralLab />} />
              <Route path="lab/connections" element={<NeuralConnections />} />
              <Route path="track/:trackId" element={<ProTrackPage />} />
              <Route path="track/:trackId/:lessonId" element={<ProLessonPage />} />
            </Route>

            <Route path="/arena" element={<ArenaShell />}>
              <Route index element={<ArenaHub />} />
              <Route path="list" element={<ArenaList />} />
              <Route path="pets" element={<ArenaPets />} />
              <Route path="trader" element={<ArenaTrader />} />
              <Route path="wizard" element={<ArenaWizard />} />
              <Route path="stats" element={<ArenaStats />} />
              <Route path="battle/:enemyId" element={<ArenaBattle />} />
            </Route>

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
            <Route path="/playground" element={<Navigate to="/pro/lab/neural-network" replace />} />
            <Route path="/labs/cnn" element={<CnnExplainer />} />
            <Route path="/labs/teach" element={<TeachMachine />} />
            <Route path="/labs/agent-factory" element={<AgentFactory />} />
            <Route path="/blasts" element={<Navigate to="/modules" replace />} />
            <Route path="/explore/blasts" element={<Navigate to="/explore/modules" replace />} />
            <Route
              path="/tour"
              element={
                <Suspense fallback={<div className="min-h-screen bg-surface" />}>
                  <AiTour />
                </Suspense>
              }
            />
            <Route path="*" element={<NotFound />} />
          </Routes>
          )}
        </Suspense>
      </main>

      {/* Pip's corner also carries the judge tour, so it stays on Pro and Arena pages without the rest of the chrome. */}
      {location.pathname !== "/tour" && (
        <Suspense fallback={null}>
          <PipTour chrome={!hideChrome} />
        </Suspense>
      )}
      <PageTranslation />
      <XpCelebration />
    </div>
  );
}

export default App;
