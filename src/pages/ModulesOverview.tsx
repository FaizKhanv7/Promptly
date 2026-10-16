import SkillTreeView from '../components/SkillTreeView';

export default function ModulesOverview() {
  return (
    <section className="relative isolate min-h-screen overflow-hidden bg-[#FFFFFF] px-6 pb-24 pt-24 sm:px-8 md:pt-28">

      <div className="relative mx-auto max-w-6xl">
        <div className="rounded-[2rem] border border-[#C3F3D5] bg-white/70 px-3 py-5 shadow-[0_18px_60px_rgba(28, 160, 79,0.09)] backdrop-blur-sm sm:px-8 sm:py-8">
          <SkillTreeView />
        </div>
      </div>
    </section>
  );
}
