import SkillTreeView from '../components/SkillTreeView';
import PathCard from '../components/learner/PathCard';

export default function ModulesOverview() {
  return (
    <section className="relative isolate min-h-screen overflow-hidden bg-[#FFFFFF] px-6 pb-24 pt-24 sm:px-8 md:pt-28">
      <div className="relative mx-auto max-w-6xl">
        <div className="modules-intro"><h1>A path into AI.</h1><p>Seven modules. Real examples. Skills you can try. Start with the fundamentals, or follow your curiosity. Your progress is saved as you go.</p></div>
        <div className="relative z-10 mx-auto mb-10 max-w-4xl"><PathCard /></div>
        <SkillTreeView />
      </div>
    </section>
  );
}
