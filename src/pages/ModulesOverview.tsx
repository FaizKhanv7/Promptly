import SkillTreeView from '../components/SkillTreeView';

export default function ModulesOverview() {
  return (
    <section className="relative isolate min-h-screen overflow-hidden bg-[#FFFFFF] px-6 pb-24 pt-24 sm:px-8 md:pt-28">
      <div className="relative mx-auto max-w-6xl">
        <SkillTreeView />
      </div>
    </section>
  );
}
