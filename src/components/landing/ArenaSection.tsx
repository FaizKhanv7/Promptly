import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import MonsterArt from '../../arena/art/MonsterArt';
import { ENEMIES } from '../../arena/data/enemies';
import BattleDemo from './BattleDemo';
import './landing.css';

const LINEUP = ['data-gremlin', 'bit-blob', 'gloom-moth', 'facet-beetle'];

/** The home page's Arena band: a forest strip with stepped pixel edges, like the footer. */
export default function ArenaSection() {
  return (
    <section id="arena" className="lp-arena lp-on-dark scroll-mt-20">
      <div className="lp-wrap lp-arena__grid">
        <div>
          <p className="lp-eyebrow">Driftfall · the Promptly Arena</p>
          <h2 className="lp-display lp-arena__title">
            Every answer
            <br />
            is a <em>spell.</em>
          </h2>
          <span className="lp-underline lp-underline--gold" style={{ maxWidth: 360 }} aria-hidden="true" />
          <p className="lp-arena__lead">
            Take what you learn into a pixel RPG. Answer questions from the modules to cast spells, beat {ENEMIES.length} Driftlings and rescue partners across the Shattered Reach.
          </p>
          <div className="mt-9 flex flex-wrap items-center gap-4">
            <Link to="/arena" className="lp-btn lp-btn--lg">
              Enter the Arena <ArrowRight className="h-6 w-6" aria-hidden="true" />
            </Link>
          </div>
          <div className="lp-arena__lineup px" aria-hidden="true">
            {LINEUP.map((id, i) => (
              <span key={id} className="gfoot__drifter" style={{ animationDelay: `${i * -0.7}s` }}>
                <MonsterArt enemyId={id} variant="world" size={48} pixelScale={2} />
              </span>
            ))}
          </div>
        </div>
        <BattleDemo />
      </div>
    </section>
  );
}
