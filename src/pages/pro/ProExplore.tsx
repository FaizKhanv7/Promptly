import { useEffect } from 'react';
import { ArrowRight, BookOpen, FlaskConical, Network, ScanLine } from 'lucide-react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { PRO_TRACKS } from '../../data/proTracks';
import { PRO_LAB_TOOLS } from '../../data/proLabTools';
import ProLabDemo from '../../components/explore/ProLabDemo';
import ProModulesDemo from '../../components/explore/ProModulesDemo';

const START = 'inline-flex items-center justify-center gap-2 rounded-full bg-[#3EEA80] px-5 py-2.5 text-sm font-semibold text-[#04140A] hover:bg-[#84F1AE] active:scale-[0.98]';

function CurriculumInfo() {
  return (
    <section aria-labelledby="pro-curriculum" className="border-t border-[var(--pro-border)] py-8">
      <h2 id="pro-curriculum" className="text-2xl font-semibold tracking-tight">What you’ll learn</h2>
      <div className="mt-6 grid gap-4 md:grid-cols-2">
        {PRO_TRACKS.map((track) => (
          <article key={track.id} id={track.id} className="scroll-mt-[calc(var(--pro-nav-height)+1rem)] rounded-3xl border border-[var(--pro-border)] bg-[var(--pro-surface)] p-5 sm:p-6">
            <BookOpen className="h-5 w-5 text-[var(--pro-accent)]" aria-hidden="true" />
            <h3 className="mt-4 text-lg font-semibold">{track.title}</h3>
            <p className="mt-2 text-sm leading-relaxed text-[var(--pro-text-muted)]">{track.description}</p>
            <ul className="mt-5 space-y-2.5 border-t border-[var(--pro-border)] pt-4 text-sm text-[var(--pro-text-muted)]">
              {track.lessons.map((lesson) => <li key={lesson.id}>{lesson.title}</li>)}
            </ul>
            <p className="mt-5 text-xs font-medium text-[var(--pro-accent)]">{track.lessons.length} lessons</p>
          </article>
        ))}
      </div>
    </section>
  );
}

function LabInfo() {
  const features = [
    { icon: FlaskConical, title: 'Train on examples', text: 'Choose a topic and label short texts. Each label can change the model’s weights and its accuracy on a separate test set.' },
    { icon: ScanLine, title: 'Test your own text', text: 'Run a prediction and see which words pushed the model toward its label.' },
    { icon: Network, title: 'Explore what it learned', text: 'Trace your saved labels in the connections view. Open the tools bench to try related experiments.' },
  ];
  return (
    <>
      <ProLabDemo />
      <section className="mt-12 border-t border-[var(--pro-border)] pt-8" aria-labelledby="about-pro-lab">
        <h2 id="about-pro-lab" className="text-2xl font-semibold tracking-tight">What you can do in the Lab</h2>
        <div className="mt-5 grid gap-6 md:grid-cols-3">
          {features.map(({ icon: Icon, title, text }) => (
            <div key={title}>
              <Icon className="h-5 w-5 text-[var(--pro-accent)]" aria-hidden="true" />
              <h3 className="mt-3 font-semibold">{title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-[var(--pro-text-muted)]">{text}</p>
            </div>
          ))}
        </div>
        <div className="mt-8 rounded-3xl border border-[var(--pro-border)] bg-[var(--pro-surface)] p-5 sm:p-6">
          <h3 className="font-semibold">Practice with three standalone tools</h3>
          <ul className="mt-3 grid gap-4 text-sm text-[var(--pro-text-muted)] md:grid-cols-3">
            {PRO_LAB_TOOLS.map((tool) => <li key={tool.id}><span className="block font-medium text-[var(--pro-text)]">{tool.label}</span><span className="mt-1 block leading-relaxed">{tool.description}</span></li>)}
          </ul>
        </div>
      </section>
    </>
  );
}

export default function ProExplore({ feature }: { feature: 'modules' | 'lab' }) {
  const { user, loading } = useAuth();
  const { hash } = useLocation();
  const isLab = feature === 'lab';
  const destination = isLab ? '/pro/lab' : '/pro/modules';

  useEffect(() => {
    if (hash) document.getElementById(hash.slice(1))?.scrollIntoView({ block: 'start', behavior: 'instant' });
  }, [feature, hash]);

  // The overview is for signed-out visitors; signed-in users get the real thing.
  if (user && !loading) return <Navigate to={destination} replace />;

  return (
    <div className="mx-auto max-w-7xl px-5 pb-16 pt-10 sm:px-8 sm:pt-14">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-5">
        <div className="max-w-3xl">
          <p className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[.16em] text-[var(--pro-accent)]">
            {isLab ? <FlaskConical className="h-4 w-4" aria-hidden="true" /> : <BookOpen className="h-4 w-4" aria-hidden="true" />}
            {isLab ? 'Professional Lab' : 'Professional modules'}
          </p>
          <h1 className="mt-3 text-4xl font-light tracking-tight sm:text-5xl">{isLab ? 'See how a model learns' : 'Go deeper into how AI works'}</h1>
          <p className="mt-4 max-w-2xl text-sm leading-relaxed text-[var(--pro-text-muted)] sm:text-base">
            {isLab ? 'Watch a training example become a prediction. Then sign in to build and test your own text classifier.' : 'Explore four technical tracks: how language models work, training and data, using AI responsibly, and building with AI. Every lesson has an interactive figure, a predict-then-check challenge, and a checkpoint with Pip.'}
          </p>
        </div>
        <Link className={START} to={user ? destination : '/login'} state={user ? undefined : { from: destination }}>
          {user ? (isLab ? 'Open Lab' : 'Open modules') : (isLab ? 'Sign in to use the Lab' : 'Sign in to learn')}
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </div>
      {isLab ? (
        <LabInfo />
      ) : (
        <>
          <p className="sr-only">An animated example of a Pro lesson: a learner reads a section and its code, answers the knowledge checkpoint, and marks the lesson complete.</p>
          <ProModulesDemo />
          <div className="mt-12">
            <CurriculumInfo />
          </div>
        </>
      )}
    </div>
  );
}
