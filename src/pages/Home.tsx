import HeroContent from '../components/HeroContent';
import BrainScene from '../components/BrainScene';
import ParticleText from '../components/ParticleText';
import Footer from '../components/Footer';

export default function Home() {
  return (
    <>
      <div className="relative z-0">
        <div className="sticky top-0 h-screen w-full overflow-hidden">
          <BrainScene />

          {/* "AI" forms out of particles inside/over the brain as the page loads;
              the left padding centers it on the brain, which BrainScene parks at
              70% of the width on wide screens */}
          <div className="absolute inset-0 flex items-center justify-center lg:pl-[40%]">
            <ParticleText
              text="AI"
              trigger="mount"
              color="#241814"
              highlightColor="#136E37"
              fontSize="clamp(4rem, 16vw, 11rem)"
              fontWeight={700}
              particleSize={2.5}
              density={3}
              scatter={140}
              gatherDuration={1400}
              stagger={360}
              pointerRepel={36}
              repelRadius={110}
              idleDrift={0.5}
              glow
              className="w-full h-full max-w-xl max-h-64"
            />
          </div>

          {/* Only the bottom edge fades into the page, so the brain stays crisp. */}
          <div className="absolute inset-x-0 bottom-0 h-[22%] pointer-events-none bg-[linear-gradient(to_bottom,transparent_0%,rgba(255,255,255,0.8)_70%,#FFFFFF_100%)]" />
        </div>
      </div>

      <div className="relative z-10 -mt-[100vh]">
        <HeroContent />
        <Footer />
      </div>

    </>
  );
}
