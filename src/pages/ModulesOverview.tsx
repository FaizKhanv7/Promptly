import SkillTreeView from '../components/SkillTreeView';

export default function ModulesOverview() {
  return (
    <section className="relative isolate min-h-screen overflow-hidden bg-[#F8FCEF] px-6 pb-24 pt-24 sm:px-8 md:pt-28">
      <div className="pointer-events-none absolute -left-32 top-48 h-72 w-72 rounded-full bg-[#DDF3C3]/55 blur-3xl" />
      <div className="pointer-events-none absolute -right-24 top-[35rem] h-80 w-80 rounded-full bg-[#FBE6A9]/45 blur-3xl" />

      <div className="relative mx-auto max-w-6xl">
        <div className="rounded-[2rem] border border-[#DCEBCB] bg-white/70 px-3 py-5 shadow-[0_18px_60px_rgba(91,137,51,0.09)] backdrop-blur-sm sm:px-8 sm:py-8">
          <SkillTreeView />
        </div>
      </div>
    </section>
  );
}
