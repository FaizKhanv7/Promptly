import { Link } from 'react-router-dom';
import { Mail } from 'lucide-react';

export default function Footer() {

  return (
    <footer
      className="relative z-10 overflow-hidden bg-[#261611] text-[#E8DFD8] pt-24 pb-16 px-6 sm:px-10 md:px-14 lg:px-20"
      style={{
        background: 'linear-gradient(180deg, #261611 0%, #1f110c 100%)',
      }}
    >
      {/* Giant subtle watermark typography across the bottom */}
      <div
        className="pointer-events-none select-none absolute bottom-0 left-0 right-0 overflow-hidden leading-none z-0 opacity-[0.035] font-black tracking-tighter text-white whitespace-nowrap text-[15vw] sm:text-[13vw] translate-y-1/4"
        aria-hidden="true"
      >
        PROMPTLY
      </div>

      <div className="relative z-10 max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-12 lg:gap-10 items-start">
        {/* Left Column: Brand & Newsletter */}
        <div className="lg:col-span-5 flex flex-col justify-between h-full">
          <div>
            <h2 className="text-white text-3xl sm:text-4xl font-semibold tracking-tight">
              Promptly
            </h2>
            <p className="text-[#BCAFA5] text-base leading-relaxed mt-4 max-w-md font-light">
              A free, interactive AI literacy course for high school students. Learn the fundamentals, practical tools, and ethical use of AI with gamified lessons and 3D badges.
            </p>

            <div className="mt-10">
              <p className="text-[#6DC18D] text-xs font-bold tracking-widest uppercase mb-3">Follow the evidence</p>
              <p className="text-[#BCAFA5] text-sm leading-relaxed max-w-sm">See the research behind the lessons, the tools used to build Promptly, and how AI contributes to the experience.</p>
              <Link to="/reference" className="inline-flex mt-4 text-sm text-[#9DD7A8] underline underline-offset-4">Explore our sources ↗</Link>
            </div>
          </div>

          <div className="mt-16 sm:mt-24 text-[#8C7B6F] text-xs leading-relaxed font-light">
            <p>© 2026 Promptly AI Learning.</p>
            <p>Free AI education for everyone.</p>
          </div>
        </div>

        {/* Middle Column: Menu */}
        <div className="lg:col-span-3 lg:pl-6">
          <p className="text-[#6DC18D] text-xs font-bold tracking-widest uppercase mb-6">
            MENU
          </p>
          <nav className="flex flex-col gap-4 text-base font-light">
            <Link to="/" className="text-[#E5E7EB] hover:text-white transition-colors">
              Home
            </Link>
            <Link to="/modules" className="text-[#E5E7EB] hover:text-white transition-colors">
              Modules
            </Link>
            <Link to="/pro/experiment" className="text-[#E5E7EB] hover:text-white transition-colors">
              Experiment (Pro)
            </Link>
            <Link to="/leaderboard" className="text-[#E5E7EB] hover:text-white transition-colors">
              Leaderboard
            </Link>
            <Link to="/glossary" className="text-[#E5E7EB] hover:text-white transition-colors">
              Glossary
            </Link>
            <Link to="/tools" className="text-[#E5E7EB] hover:text-white transition-colors">
              AI Tools
            </Link>
            <Link to="/teacher/preview" className="text-[#E5E7EB] hover:text-white transition-colors">
              For Teachers
            </Link>
            <Link to="/reference" className="text-[#E5E7EB] hover:text-white transition-colors">
              Reference
            </Link>
          </nav>
        </div>

        {/* Right Column: "Say Hello" Card */}
        <div className="lg:col-span-4 w-full">
          <div className="rounded-3xl bg-[#38231C] border border-[#4D342C] p-7 sm:p-8 text-white relative shadow-2xl">
            {/* Header with live status dot */}
            <div className="flex items-center justify-between mb-8">
              <span className="text-[#6DC18D] text-xs font-bold tracking-widest uppercase">
                CONTACT
              </span>
              <span className="relative flex h-2.5 w-2.5">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#6DC18D] opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-[#6DC18D] shadow-[0_0_8px_#6DC18D]"></span>
              </span>
            </div>

            {/* Contact Rows */}
            <div className="space-y-6">
              <a
                href="mailto:info@promptly-ai.org"
                className="flex items-center gap-4 group transition-colors"
              >
                <div className="w-11 h-11 rounded-full bg-[#482F27] border border-[#5B3E34] flex items-center justify-center text-[#D1D5DB] group-hover:text-white group-hover:border-[#6DC18D] group-hover:bg-[#52352B] transition-all shrink-0">
                  <Mail className="w-5 h-5" strokeWidth={1.5} />
                </div>
                <span className="text-[#F3F4F6] group-hover:text-white text-sm font-medium transition-colors">
                  info@promptly-ai.org
                </span>
              </a>


              <div className="flex items-start gap-4">
                <div className="w-11 h-11 rounded-full bg-[#482F27] border border-[#5B3E34] flex items-center justify-center text-[#D1D5DB] shrink-0">
                  <svg className="w-5 h-5 fill-current" viewBox="0 0 24 24">
                    <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-1 17.93c-3.95-.49-7-3.85-7-7.93 0-.62.08-1.21.21-1.79L9 15v1c0 1.1.9 2 2 2v1.93zm6.9-2.54c-.26-.81-1-1.39-1.9-1.39h-1v-3c0-.55-.45-1-1-1H8v-2h2c.55 0 1-.45 1-1V7h2c1.1 0 2-.9 2-2v-.41c2.93 1.19 5 4.06 5 7.41 0 2.08-.8 3.97-2.1 5.39z"/>
                  </svg>
                </div>
                <div className="text-[#F3F4F6] text-sm font-medium leading-snug pt-1">
                  Open Learning<br />
                  <span className="text-[#BCAFA5] font-light">Free for everyone</span>
                </div>
              </div>
            </div>


          </div>
        </div>
      </div>
    </footer>
  );
}
