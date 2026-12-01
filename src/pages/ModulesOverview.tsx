import SkillTreeView from '../components/SkillTreeView';
import PathCard from '../components/learner/PathCard';

export default function ModulesOverview() {
  return (
    <section className="relative isolate min-h-screen overflow-hidden px-6 pb-32 pt-32 sm:px-8 md:pt-40">
      <div className="relative mx-auto max-w-6xl">
        <div className="mb-16 grid grid-cols-1 items-center gap-10 md:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
          <div>
            <p className="marker text-sm font-bold text-[#241C18]">Seven modules</p>
            <h1 className="mt-5 text-5xl font-bold tracking-tight text-[#241C18] sm:text-6xl">A path into AI.</h1>
            <p className="mt-5 max-w-md text-lg leading-relaxed text-[#4E4338]">Start with the basics or follow your curiosity. Progress saves as you go.</p>
          </div>
          <img src="/images/student-laptop.jpg" alt="A student typing on a laptop" className="h-64 w-full rounded-[32px] border-2 border-[#241C18] object-cover sm:h-80" />
        </div>
        <div className="relative z-10 mx-auto mb-10 max-w-4xl"><PathCard /></div>
        <SkillTreeView />
      </div>
    </section>
  );
}
