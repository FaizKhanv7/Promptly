import { Link } from "react-router-dom";
import FooterScene from "./FooterScene";
import JudgeLauncher from "./JudgeLauncher";
import { useFeatureLink } from "../lib/infoPages";

const COLUMNS: { title: string; links: { to: string; label: string }[] }[] = [
  {
    title: "Learn",
    links: [
      { to: "/modules", label: "Modules" },
      { to: "/tour", label: "AI Tour" },
      { to: "/challenges", label: "Challenges" },
      { to: "/pro/lab/neural-network", label: "Neural network lab" },
      { to: "/arena", label: "Driftfall" },
    ],
  },
  {
    title: "Track",
    links: [
      { to: "/dashboard", label: "Dashboard" },
      { to: "/profile", label: "Your profile" },
      { to: "/calendar", label: "Study planner" },
      { to: "/leaderboard", label: "Leaderboard" },
      { to: "/teacher", label: "Teachers" },
    ],
  },
  {
    title: "About",
    links: [
      { to: "/", label: "Home" },
      { to: "/reference", label: "Sources & credits" },
      { to: "/settings", label: "Accessibility" },
      { to: "/accessibility-guide", label: "Screen reader guide" },
      { to: "/glossary", label: "Glossary" },
      { to: "/tools", label: "AI tools" },
    ],
  },
];

export default function Footer() {
  const featureLink = useFeatureLink();
  return (
    <footer className="footer-paper relative z-10">
      <div className="px-6 pt-20 sm:px-10 md:px-14 lg:px-20">
        <div className="mx-auto grid max-w-7xl grid-cols-1 gap-10 md:grid-cols-12">
          <div className="md:col-span-5">
            <Link to="/" className="inline-flex items-center gap-2.5">
              <img
                src="/edupip.png"
                alt=""
                className="h-9 w-9 object-contain"
              />
              <span className="text-xl font-extrabold tracking-tight text-ink">
                Promptly
              </span>
            </Link>
            <p className="mt-4 max-w-sm text-base leading-relaxed text-[#4E4338]">
              Free, hands-on AI literacy for high schoolers.
            </p>
            <a
              href="mailto:info@promptly-ai.org"
              className="mt-5 inline-block text-sm font-medium text-ink underline decoration-[#B9B2A4] underline-offset-4 hover:text-brand-deep hover:decoration-current"
            >
              info@promptly-ai.org
            </a>
          </div>

          <nav
            aria-label="Footer"
            className="grid grid-cols-2 gap-8 sm:grid-cols-3 md:col-span-7"
          >
            {COLUMNS.map((col) => (
              <div key={col.title}>
                <p className="text-sm font-bold text-ink">{col.title}</p>
                <ul className="mt-4 space-y-3">
                  {col.links.map((link) => (
                    <li key={link.label}>
                      <Link
                        to={featureLink(link.to)}
                        className="text-[15px] text-[#3A302A] hover:text-[#0F5230]"
                      >
                        {link.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </nav>
        </div>

        <div className="mx-auto mt-16 max-w-7xl">
          <JudgeLauncher />
        </div>
      </div>

      <FooterScene>
        <div className="mx-auto flex max-w-7xl flex-wrap justify-between gap-3 px-6 text-xs sm:px-10 md:px-14 lg:px-20 xl:px-0">
          <p>© 2026 Promptly AI Learning</p>
          <p>Every fact is sourced. See the Reference page.</p>
        </div>
      </FooterScene>
    </footer>
  );
}
