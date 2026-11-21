import AccordionGallery from './AccordionGallery';
import { MODULES } from '../data/modules';

const items = MODULES.map((mod, index) => ({
  image: `/${['aifundamentals', 'aitools', 'ethicalai', 'realworldai', 'creativeai', 'futureai', 'sustainableai'][index]}.png`,
  label: mod.title,
  link: `/modules/${mod.id}`,
  alt: mod.tagline,
}));

export default function CurriculumAccordion() {
  return (
    <section className="px-6 sm:px-8 md:px-12 py-20 bg-[#FFFFFF]">
      <div className="max-w-5xl mx-auto">
        <p className="text-[#136E37] text-xs tracking-widest uppercase mb-3">Curriculum</p>
        <h2 className="text-[#241C18] text-2xl sm:text-3xl font-light tracking-tight mb-10">
          Seven modules, from fundamentals to the future.
        </h2>

        <AccordionGallery
          items={items}
          defaultIndex={2}
          expandRatio={0.52}
          trigger="hover"
          accentColor="#136E37"
          overlayColor="#3D2C24"
          textColor="#ffffff"
          grayscale
          showLabels
          duration={0.6}
          ease="power3.out"
          parallax={0.5}
          tilt={8}
          stagger={0.06}
          height={460}
          gap={10}
          radius={16}
          orientation="horizontal"
        />
      </div>
    </section>
  );
}
