import { useEffect, useState, type CSSProperties } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Plus } from 'lucide-react';
import Sprite from '../../arena/sprites/Sprite';
import MonsterArt from '../../arena/art/MonsterArt';
import { SPRITES } from '../../arena/sprites/manifest';
import type { ArenaRegion } from '../../arena/world/region';
import { ENEMIES, SPELLS } from '../../arena/data/enemies';
import { QUESTIONS } from '../../arena/data/questions';
import { ROLE_INFO, SPECIES_BY_ID, STARTER_IDS } from '../../arena/data/pets';
import { MODULES } from '../../data/modules';
import BattleDemo from './BattleDemo';
import WorldScene from './WorldScene';
import './landing.css';

const SHORT: Record<string, string> = {
  fundamentals: 'Fundamentals',
  tools: 'AI Tools',
  ethics: 'Ethics',
  'real-world': 'Real World',
  creativity: 'Creativity',
  future: 'Future of AI',
  sustainability: 'Sustainability',
};

const FAQ = [
  { q: 'Is it really free?', a: 'Yes. The Arena, all seven modules and every lab are free. There’s no account to make: pick a name and start.' },
  { q: 'What is the Arena?', a: 'Driftfall, a pixel RPG inside Promptly. You explore the Shattered Reach, and every battle is won by answering questions about AI. Pick a stronger spell and you get a harder question.' },
  { q: 'Where do the questions come from?', a: 'From the course itself. Arena questions are the seven modules’ quiz and checkpoint questions, each with its explanation and a citable source. The Breach Warden tests the modules’ vocabulary.' },
  { q: 'Do I have to finish the modules first?', a: 'No. You can jump straight into a fight. Every answer shows an explanation, and reading a module first makes its questions easier.' },
  { q: 'Do I need coding or AI experience?', a: 'No. It starts from what AI actually is and builds from there. It’s written for high school students with no background.' },
  { q: 'Will it be loud in class?', a: 'No. Sound starts off in the Arena, and you can turn it on from the game’s header.' },
  { q: 'How is my progress saved?', a: 'In your browser, on your device. To move to another computer, download a backup from your profile and load it there.' },
];

function Head({ eyebrow, title, text, center = false, gold = false }: { eyebrow: string; title: string; text?: string; center?: boolean; gold?: boolean }) {
  return (
    <div className={`lp-head ${center ? 'lp-head--center' : ''}`}>
      <p className="lp-eyebrow">{eyebrow}</p>
      <h2 className="lp-display">{title}</h2>
      <span className={`lp-underline ${gold ? 'lp-underline--gold' : ''}`} style={{ maxWidth: center ? 260 : 320 }} aria-hidden="true" />
      {text && <p>{text}</p>}
    </div>
  );
}

// A drifter weak to each module, then the Reach's mini-boss and bosses, each on the painted arena it suits.
const BEASTS: [string, ArenaRegion][] = [
  ['data-gremlin', 'waystation_deck'], ['static-sprite', 'lumen_flats'], ['facet-beetle', 'shardwood'], ['slag-crawler', 'ember_reach'],
  ['gloom-moth', 'shardwood'], ['bit-blob', 'frostspire'], ['crate-mimic', 'waystation_deck'], ['mossbound-sloth', 'lumen_flats'],
  ['token-thief', 'ember_reach'], ['jargon-jester', 'the_breach'], ['iron-golem', 'the_undercity'], ['mirror-hydra', 'the_sanctum'],
];
type Foe = (typeof ENEMIES)[number];
const SHOWN = BEASTS.map(([id, region]) => ({ e: ENEMIES.find((x) => x.id === id), region })).filter((b): b is { e: Foe; region: ArenaRegion } => !!b.e);

function Bestiary() {
  const [hover, setHover] = useState<string | null>(null);
  return (
    <>
    <div className="lp-beasts">
      {SHOWN.map(({ e, region }) => (
        <article
          key={e.id}
          className={`lp-beast lp-card lp-card--nails ${e.kind !== 'regular' ? 'lp-beast--boss' : ''}`}
          onPointerEnter={() => setHover(e.id)}
          onPointerLeave={() => setHover(null)}
        >
          <div className="lp-beast__art px" style={{ backgroundImage: `url(${SPRITES[`arena-${region}-scene`]?.src ?? '/assets/arena/backdrop-day.png'})` }} aria-hidden="true">
            <MonsterArt enemyId={e.id} size={e.kind === 'regular' ? 128 : 144} pixelScale={1} attacking={hover === e.id} />
          </div>
          <div className="lp-beast__body">
            <h3 className="lp-beast__name">{e.name}</h3>
            <p className="lp-beast__tag">{e.tagline}</p>
            <div className="lp-beast__meta">
              {e.kind === 'boss' && <span className="lp-badge lp-badge--boss">Boss</span>}
              {e.kind === 'miniboss' && <span className="lp-badge lp-badge--mini">Mini-boss</span>}
              <span className="lp-badge">HP {e.hp}</span>
              <span className="lp-badge">{e.id === 'jargon-jester' ? 'Vocabulary duel' : `Weak to ${SHORT[e.weakness] ?? e.weakness}`}</span>
            </div>
          </div>
        </article>
      ))}
    </div>
    <p className="lp-beasts__more">+ {ENEMIES.length - SHOWN.length} more drifters out in the Reach</p>
    </>
  );
}

function Partners() {
  const [stage, setStage] = useState<Record<string, 0 | 1 | 2>>({});
  const [flash, setFlash] = useState<string | null>(null);
  return (
    <div className="lp-pets">
      {STARTER_IDS.map((id) => {
        const s = SPECIES_BY_ID[id];
        const cur = stage[id] ?? 0;
        return (
          <article key={id} className={`lp-pet lp-card lp-card--nails ${flash === id ? 'is-evolving' : ''}`}>
            <p className="text-center text-[13px] font-extrabold uppercase tracking-[0.08em] text-[var(--lp-wood)]">{ROLE_INFO[s.role].label} partner</p>
            <div className="lp-pet__stage px" aria-hidden="true">
              <div key={cur}><Sprite id={`pet-${id}-${cur}-battle`} anim="idle" scale={2} /></div>
            </div>
            <h3 className="lp-pet__name">{s.stages[cur]}</h3>
            <div className="lp-pet__steps" role="group" aria-label={`${s.name} evolutions`}>
              {s.stages.map((name, i) => (
                <button
                  key={name}
                  type="button"
                  className="lp-pet__step lp-chunk"
                  aria-pressed={cur === i}
                  onClick={() => {
                    setStage((st) => ({ ...st, [id]: i as 0 | 1 | 2 }));
                    setFlash(id);
                    window.setTimeout(() => setFlash((f) => (f === id ? null : f)), 600);
                  }}
                >
                  {i === 0 ? 'Lv 1' : i === 1 ? 'Lv 3' : 'Lv 6'}
                </button>
              ))}
            </div>
            <p className="lp-pet__fact">{ROLE_INFO[s.role].assist}</p>
          </article>
        );
      })}
    </div>
  );
}

export default function ArenaLanding() {
  // The global nav takes the landing's look while this page is open.
  useEffect(() => {
    document.documentElement.classList.add('lp-home');
    return () => document.documentElement.classList.remove('lp-home');
  }, []);

  return (
    <div className="lp">
      {/* ── Hero: a playable fight ─────────────────────────────────────── */}
      <section className="lp-hero">
        <div className="lp-wrap lp-hero__grid">
          <div data-tour-target="hero" className="scroll-mt-24">
            <p className="lp-eyebrow">Driftfall · the Promptly Arena</p>
            <h1 className="lp-display mt-5">
              Every answer
              <br />
              is a <em>spell.</em>
            </h1>
            <span className="lp-underline" style={{ maxWidth: 420 }} aria-hidden="true" />
            <p className="lp-hero__lead">
              Promptly turns a free AI course into a pixel RPG. Answer real questions to cast spells, beat the Driftlings and rescue creatures across the Shattered Reach. <strong>You learn how AI works on the way.</strong>
            </p>
            <div className="mt-9 flex flex-wrap items-center gap-4">
              <Link to="/arena" className="lp-btn lp-btn--lg">
                Enter the Arena <ArrowRight className="h-6 w-6" aria-hidden="true" />
              </Link>
              <Link to="/modules" className="lp-btn lp-btn--paper">
                See the modules
              </Link>
            </div>
            <p className="lp-trust">
              <span>Free</span>
              <span>No account</span>
              <span>Every question sourced</span>
            </p>
          </div>
          <BattleDemo />
        </div>
      </section>

      {/* ── The world ──────────────────────────────────────────────────── */}
      <div className="lp-edge lp-edge--to-forest" aria-hidden="true" />
      <section className="lp-forest lp-world lp-on-dark">
        <div className="lp-wrap lp-world__grid">
          <div>
            <h2 className="lp-display">
              Explore.
              <br />
              Battle.
              <br />
              Rescue.
            </h2>
            <span className="lp-underline lp-underline--gold" style={{ maxWidth: 340 }} aria-hidden="true" />
            <p className="lead">
              Walk the Shattered Reach, trade with the locals, crack old terminals and pick fights with whatever’s lurking in the grass. Every win repowers a piece of the broken world.
            </p>
            <div className="lp-quest lp-plate">
              <p className="lp-plate__title text-[16px]">New quest</p>
              <p className="mt-1 text-[19px] font-extrabold leading-snug">Repower the relays across the Reach</p>
              <div className="mt-4 flex items-center gap-4">
                <span className="lp-quest__bar"><i style={{ width: '43%' }} /></span>
                <span className="font-extrabold">3 / 7</span>
                <span className="px" aria-hidden="true"><Sprite id="prop-relay" scale={1} frame={0} /></span>
              </div>
            </div>
          </div>
          <WorldScene />
        </div>
      </section>
      <div className="lp-edge lp-edge--from-forest" aria-hidden="true" />

      {/* ── How a turn works ───────────────────────────────────────────── */}
      <section className="lp-section">
        <div className="lp-wrap">
          <Head center eyebrow="How a turn works" title="Pick a spell. Answer to cast it." text="Three spells, three kinds of question. Play it safe or swing for a hard one: the bigger the risk, the bigger the hit." />
          <div className="lp-spells">
            {SPELLS.map((s, i) => (
              <article key={s.id} className="lp-spell lp-card lp-card--nails" style={{ '--c': s.color } as CSSProperties}>
                <div className="lp-spell__head">
                  <h3 className="lp-spell__name">{s.name}</h3>
                  <span className="lp-spell__orb" aria-hidden="true" />
                </div>
                <dl>
                  <dt>Question</dt>
                  <dd className="capitalize">{s.difficulty}</dd>
                  <dt>Cost</dt>
                  <dd aria-label={s.cost ? `${s.cost} of 3 charges` : 'Free'}>
                    {s.cost ? [0, 1, 2].map((n) => <span key={n} className={`lp-pip ${n < s.cost ? '' : 'is-off'}`} aria-hidden="true" />) : 'Free'}
                  </dd>
                  <dt>Damage</dt>
                  <dd>{s.damage}</dd>
                </dl>
                <p>{['Free to cast, so you’re never stuck. Keeps the pressure on while you warm up.', 'The workhorse. Solid damage for a question that makes you think.', 'Ends fights fast, if you really know your stuff.'][i]}</p>
              </article>
            ))}
          </div>
          <div className="lp-note lp-plate">
            <span className="px flex-none" aria-hidden="true"><Sprite id="npc-tipbot" anim="idle" scale={2} /></span>
            <span>Wrong answers aren’t wasted. You always see why, with the explanation from the course, before the enemy takes its turn.</span>
          </div>
        </div>
      </section>

      {/* ── Bestiary ───────────────────────────────────────────────────── */}
      <section className="lp-section" style={{ paddingTop: 24 }}>
        <div className="lp-wrap">
          <Head eyebrow="Bestiary" title="Meet the Driftlings" text="Creatures twisted by the Fracture. Each one is weak to a different module, so what you study decides how hard you hit." />
          <Bestiary />
        </div>
      </section>

      {/* ── Modules as realms ──────────────────────────────────────────── */}
      <div className="lp-edge lp-edge--to-forest" aria-hidden="true" />
      <section id="modules" className="lp-forest lp-section lp-on-dark scroll-mt-20">
        <div className="lp-wrap">
          <div data-tour-target="modules" className="scroll-mt-24">
            <Head gold eyebrow="Seven modules" title="Study a module. Then take it into battle." text="Each module has a reading, flashcards, a video, a mini-game and a quiz, and its questions are the ones the Arena asks." />
          </div>
          <div className="lp-realms">
            {MODULES.map((m, i) => {
              const foe = ENEMIES.find((e) => e.weakness === m.id);
              const count = QUESTIONS.filter((q) => q.topic === m.id).length;
              return (
                <Link key={m.id} to={`/modules/${m.id}`} className="lp-realm">
                  <span className="lp-realm__num">Module {String(i + 1).padStart(2, '0')}</span>
                  <span className="lp-realm__title">{SHORT[m.id] ?? m.title}</span>
                  <span className="lp-realm__tag">{m.tagline}</span>
                  <span className="lp-realm__foot">
                    <span className="lp-realm__count"><b>{count}</b>Arena questions</span>
                    {foe && <span className="px" title={`${foe.name} is weak to it`} aria-hidden="true"><MonsterArt enemyId={foe.id} variant="world" size={48} pixelScale={2} /></span>}
                  </span>
                </Link>
              );
            })}
            <div className="lp-realm lp-realm--cta">
              <p className="lp-display text-[26px] uppercase leading-none text-[var(--lp-forest)]">Plus the Lab Library</p>
              <p className="mt-2 text-[14.5px] font-semibold leading-snug text-[var(--lp-ink-2)]">Hands-on labs: train an image model, build an agent, see inside a CNN.</p>
              <Link to="/modules" className="lp-btn lp-btn--sm mt-4">All modules</Link>
            </div>
          </div>
        </div>
      </section>
      <div className="lp-edge lp-edge--from-forest" aria-hidden="true" />

      {/* ── Partners ───────────────────────────────────────────────────── */}
      <section className="lp-section">
        <div className="lp-wrap">
          <Head center eyebrow="Partners" title="Rescue a partner. Watch it grow." text="Beat a Driftling and the creature it trapped joins you. Partners level up, evolve twice and help in every fight. Try the evolutions:" />
          <Partners />
        </div>
      </section>

      {/* ── Side quests ────────────────────────────────────────────────── */}
      <section className="lp-section" style={{ paddingTop: 24 }}>
        <div className="lp-wrap">
          <Head eyebrow="Side quests" title="More to do between fights" />
          <div className="lp-signs">
            <Link to="/explore/calendar" data-tour-target="calendar" className="lp-sign lp-card lp-card--nails scroll-mt-24">
              <span className="lp-sign__art px" aria-hidden="true"><Sprite id="prop-billboard" scale={3} frame={0} /></span>
              <span className="lp-sign__title">Plan your week</span>
              <p>Pick your study days. The planner schedules the rest and syncs to Google Calendar.</p>
              <span className="lp-sign__go"><span>Study planner</span><span className="lp-arrow"><ArrowRight className="h-5 w-5" aria-hidden="true" /></span></span>
            </Link>
            <Link to="/explore/modules" className="lp-sign lp-card lp-card--nails">
              <span className="lp-sign__art px" aria-hidden="true"><Sprite id="building-lab" scale={2} frame={0} /></span>
              <span className="lp-sign__title">Lab Library</span>
              <p>Teachable machines, an agent factory and a CNN you can step through, layer by layer.</p>
              <span className="lp-sign__go"><span>Open the labs</span><span className="lp-arrow"><ArrowRight className="h-5 w-5" aria-hidden="true" /></span></span>
            </Link>
            <Link to="/explore/tour" className="lp-sign lp-card lp-card--nails">
              <span className="lp-sign__art px" aria-hidden="true"><Sprite id="npc-tipbot" anim="idle" scale={4} /></span>
              <span className="lp-sign__title">AI tour</span>
              <p>Follow your own question through a language model, from tokens to answer.</p>
              <span className="lp-sign__go"><span>Take the tour</span><span className="lp-arrow"><ArrowRight className="h-5 w-5" aria-hidden="true" /></span></span>
            </Link>
            <Link to="/explore/teachers" data-tour-target="teachers" className="lp-sign lp-card lp-card--nails scroll-mt-24">
              <span className="lp-sign__art px" aria-hidden="true"><Sprite id="building-dome" scale={2} frame={0} /></span>
              <span className="lp-sign__title">For teachers</span>
              <p>Run it with a class: a roster heatmap, flagged misconceptions and teaching labs.</p>
              <span className="lp-sign__go"><span>Teacher guide</span><span className="lp-arrow"><ArrowRight className="h-5 w-5" aria-hidden="true" /></span></span>
            </Link>
          </div>
        </div>
      </section>

      {/* ── FAQ ────────────────────────────────────────────────────────── */}
      <section className="lp-section" style={{ paddingTop: 24 }}>
        <div className="lp-wrap" style={{ maxWidth: 900 }}>
          <Head center eyebrow="Questions" title="Before you set out" />
          <div className="lp-faq lp-card lp-card--nails mt-12">
            {FAQ.map((item, i) => (
              <details key={item.q} className="lp-faq__item group" open={i === 0}>
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-4 text-[18px] font-extrabold [&::-webkit-details-marker]:hidden">
                  {item.q}
                  <span className="lp-arrow flex-none !h-8 !w-8 transition-transform group-open:rotate-45" aria-hidden="true"><Plus className="h-4 w-4" /></span>
                </summary>
                <p className="pb-5 pr-12 text-[16px] font-medium leading-relaxed text-[var(--lp-ink-2)]">{item.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* ── Final call ─────────────────────────────────────────────────── */}
      <section className="lp-boss">
        <div className="lp-wrap">
          <div className="mx-auto mb-6 flex w-fit items-end justify-center gap-6 px" aria-hidden="true">
            <MonsterArt enemyId="token-thief" size={128} pixelScale={1} />
            <MonsterArt enemyId="jargon-jester" size={144} pixelScale={1} />
          </div>
          <p className="lp-eyebrow" style={{ color: 'var(--lp-gold)' }}>The first boss of the Reach</p>
          <h2 className="lp-display mt-4">The Breach Warden is waiting.</h2>
          <p>Seven modules, {ENEMIES.length} drifters and a machine guarding the Breach. Bring what you know.</p>
          <div className="mt-10 flex justify-center">
            <Link to="/arena" className="lp-btn lp-btn--lg">
              Enter the Arena <ArrowRight className="h-6 w-6" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
