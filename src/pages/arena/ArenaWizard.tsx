import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { Shuffle } from 'lucide-react';
import { useArena } from '../../arena/ArenaContext';
import WizardSprite, { useWizardImage } from '../../arena/wizard/WizardSprite';
import { CELL, WIZ_H, WORLD_H, WORLD_UNIT, WORLD_W } from '../../arena/wizard/render';
import { DEFAULT_LOOK, HAIR_COLORS, HAIR_STYLES, NAME_MAX, OUTFITS, SKIN_TONES, randomLook, randomName, type WizardLook } from '../../arena/wizard/look';
import WizardDeskArt from './WizardDeskArt';
import './ArenaWizard.css';

// The illustrated book uses a 2000 x 1125 coordinate system. The desk is a
// separate repeating layer that fills every screen shape without letterboxing.
const ART_W = 2000;
const ART_H = 1125;

/** A cropped piece of the overworld sprite (hair previews, outfit cards). `scale` is screen pixels per world pixel. */
function LookThumb({ look, scale, crop }: { look: WizardLook; scale: number; crop?: { x: number; y: number; w: number; h: number } }) {
  const img = useWizardImage(look, 'world');
  const w = (crop?.w ?? WORLD_W) * scale;
  const h = (crop?.h ?? WORLD_H) * scale;
  return (
    <span className="wz-thumb" style={{ width: w, height: h }} aria-hidden="true">
      {img && <img src={img.src} alt="" draggable={false} style={{ width: img.w * scale, height: img.h * scale, left: -(crop?.x ?? 0) * scale, top: -(crop?.y ?? 0) * scale }} />}
    </span>
  );
}

function Group({ title, className = '', children }: { title: string; className?: string; children: ReactNode }) {
  return (
    <section className={`wz-group ${className}`}>
      <h3 className="wz-h">{title}</h3>
      {children}
    </section>
  );
}

export default function ArenaWizard() {
  const { save, setWizard } = useArena();
  const nav = useNavigate();
  // A saved wizard means this page is "Modify your wizard": changes can be saved or dropped. Otherwise it's the first-time creator.
  const [saved] = useState<WizardLook | null>(save.wizard ?? null);
  const editing = saved !== null;
  const [look, setLook] = useState<WizardLook>(saved ?? DEFAULT_LOOK);
  const pageRef = useRef<HTMLDivElement>(null);
  const [u, setU] = useState(0.6);

  // The book is the largest 16:9 box that fits the page; u is how many screen pixels one picture pixel is.
  useLayoutEffect(() => {
    const el = pageRef.current;
    if (!el) return;
    const measure = () => setU(Math.min(el.clientWidth, (el.clientHeight * ART_W) / ART_H) / ART_W);
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  useEffect(() => {
    const prev = document.title;
    document.title = editing ? 'Modify your wizard' : 'Create your wizard';
    return () => {
      document.title = prev;
    };
  }, [editing]);

  const compact = u * ART_W < 860;       // narrow windows: the same page as a stacked card, with no picture to line up with
  const unit = compact ? 0.55 : u;
  const tu = compact ? 1.1 : u;          // thumbnails stay readable in the stacked card
  const set = (patch: Partial<WizardLook>) => setLook((l) => ({ ...l, ...patch }));
  const outfit = useMemo(() => OUTFITS.find((o) => o.id === look.outfit)!, [look.outfit]);
  const vars = { ['--u' as string]: `${unit}px`, width: compact ? undefined : ART_W * u, height: compact ? undefined : ART_H * u } as CSSProperties;

  const finalName = look.name.trim() || 'Wizard';
  const dirty = editing && JSON.stringify({ ...look, name: finalName }) !== JSON.stringify(saved);
  const begin = () => {
    setWizard({ ...look, name: finalName });
    nav('/arena');
  };
  const cancel = () => nav('/arena');

  // Escape leaves without saving (only when there's a wizard to go back to).
  useEffect(() => {
    if (!editing) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !(e.target instanceof HTMLInputElement)) nav('/arena');
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [editing, nav]);

  return (
    <div className="wz-page" ref={pageRef}>
      <div className={`wz-book ${compact ? 'is-compact' : ''}`} style={vars}>
        <WizardDeskArt />
        <h1 className="wz-title">
          <span className="wz-title-l">{editing ? 'Modify your' : 'Create your'}</span> <span className="wz-title-r">Wizard</span>
        </h1>

        {/* left page: the wizard, standing in the circle printed on the page */}
        <div className="wz-left">
          <div className="wz-figure">
            <WizardSprite look={look} view="battle" scale={1} style={{ width: CELL * 2.1 * unit, height: WIZ_H * 2.1 * unit }} />
          </div>
          <p className="wz-caption">
            <span className="wz-caption-name">{look.name.trim() || 'Wizard'}</span>
            <span className="wz-caption-sub">{outfit.name} · {outfit.blurb}</span>
          </p>
        </div>

        {/* right page: the choices */}
        <div className="wz-right">
          <Group title="Hair style" className="wz-g-style">
            <div className="wz-options wz-options-6" role="radiogroup" aria-label="Hair style">
              {HAIR_STYLES.map((h) => (
                <button key={h.id} type="button" role="radio" aria-checked={look.hairStyle === h.id} className={`wz-opt ${look.hairStyle === h.id ? 'is-on' : ''}`} onClick={() => set({ hairStyle: h.id })}>
                  <LookThumb look={{ ...look, hairStyle: h.id }} scale={(3.4 * tu) / WORLD_UNIT} crop={{ x: Math.round(3 * WORLD_UNIT), y: 0, w: Math.round(18 * WORLD_UNIT), h: Math.round(14 * WORLD_UNIT) }} />
                  <span>{h.name}</span>
                </button>
              ))}
            </div>
          </Group>

          <div className="wz-pair">
            <Group title="Hair color" className="wz-g-color">
              <div className="wz-swatches" role="radiogroup" aria-label="Hair color">
                {HAIR_COLORS.map((c) => (
                  <button key={c.id} type="button" role="radio" aria-checked={look.hairColor === c.id} aria-label={c.name} title={c.name} className={`wz-swatch ${look.hairColor === c.id ? 'is-on' : ''}`} style={{ background: c.hex }} onClick={() => set({ hairColor: c.id })} />
                ))}
              </div>
            </Group>
            <Group title="Skin tone" className="wz-g-color">
              <div className="wz-swatches" role="radiogroup" aria-label="Skin tone">
                {SKIN_TONES.map((c) => (
                  <button key={c.id} type="button" role="radio" aria-checked={look.skinTone === c.id} aria-label={c.name} title={c.name} className={`wz-swatch ${look.skinTone === c.id ? 'is-on' : ''}`} style={{ background: c.hex }} onClick={() => set({ skinTone: c.id })} />
                ))}
              </div>
            </Group>
          </div>

          <Group title="Outfit" className="wz-g-outfit">
            <div className="wz-options wz-options-4" role="radiogroup" aria-label="Outfit">
              {OUTFITS.map((o) => (
                <button key={o.id} type="button" role="radio" aria-checked={look.outfit === o.id} className={`wz-opt ${look.outfit === o.id ? 'is-on' : ''}`} onClick={() => set({ outfit: o.id })}>
                  <LookThumb look={{ ...look, outfit: o.id }} scale={(2.9 * tu) / WORLD_UNIT} />
                  <span>{o.name}</span>
                </button>
              ))}
            </div>
          </Group>

          <label className="wz-name">
            <span className="wz-label">Name</span>
            <input value={look.name} maxLength={NAME_MAX} onChange={(e) => set({ name: e.target.value })} placeholder="Wizard" spellCheck={false} autoComplete="off" />
          </label>

          <div className={`wz-actions ${editing ? 'is-edit' : ''}`}>
            <button type="button" className="wz-btn wz-btn-ghost" onClick={() => setLook(randomLook(look.name.trim() ? look.name : randomName()))}>
              <Shuffle strokeWidth={1.75} aria-hidden="true" /> Randomize
            </button>
            {editing && (
              <button type="button" className="wz-btn wz-btn-ghost" onClick={dirty ? () => setLook(saved) : cancel}>
                {dirty ? 'Undo' : 'Back'}
              </button>
            )}
            <button type="button" className="wz-btn wz-btn-go" onClick={begin} disabled={editing && !dirty} aria-label={editing ? 'Save changes' : undefined}>
              {editing ? 'Save' : 'Begin Journey'}
            </button>
          </div>
          {editing && (
            <p className="wz-note" role="status">
              {dirty ? 'Unsaved changes' : 'Pick a new look, then save · Esc to go back'}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
