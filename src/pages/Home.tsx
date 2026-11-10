import HeroContent from '../components/HeroContent';
import BrainScene from '../components/BrainScene';
import ParticleText from '../components/ParticleText';
import LetterGlitch from '../components/LetterGlitch';
import PixelSnow from '../components/PixelSnow';
import Footer from '../components/Footer';
import PipTour from '../components/PipTour';

export default function Home() {
  return (
    <>
      <div className="relative z-0">
        <div className="sticky top-0 h-screen w-full overflow-hidden">
          {/* Subtle warm radial ambiance behind the hero */}
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_35%,rgba(255,255,255,0.75)_0%,rgba(255, 255, 255,0.6)_55%,#FFFFFF_100%)] pointer-events-none" />

          {/* Deepest background layer: subtle warm earth-toned glitching letters */}
          <div className="absolute inset-0 opacity-[0.08]">
            <LetterGlitch glitchColors={['#B8A48D', '#9E8870', '#857058']} glitchSpeed={70} centerVignette outerVignette smooth />
          </div>

          {/* Gentle sage/tan pixel-snow drifting across the hero */}
          <div className="absolute inset-0 opacity-40 pointer-events-none">
            <PixelSnow color="#67B986" direction={110} />
          </div>

          <BrainScene />

          {/* "AI" forms out of particles inside/over the brain as the page loads;
              the left padding centres it on the brain, which BrainScene parks at
              70% of the width on wide screens */}
          <div className="absolute inset-0 flex items-center justify-center lg:pl-[40%]">
            <ParticleText
              text="AI"
              trigger="mount"
              color="#241814"
              highlightColor="#317F4F"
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

          {/* Fades smoothly into the warm tan background */}
          <div className="absolute inset-x-0 bottom-0 h-[65%] pointer-events-none bg-[linear-gradient(to_bottom,transparent_0%,rgba(255, 255, 255,0.3)_30%,rgba(255, 255, 255,0.75)_65%,#FFFFFF_88%,#FFFFFF_100%)]" />
        </div>
      </div>

      <div className="relative z-10 -mt-[100vh]">
        <HeroContent />
        <Footer />
      </div>

      {/* Pip mascot tour + chat assistant */}
      <PipTour />
    </>
  );
}
