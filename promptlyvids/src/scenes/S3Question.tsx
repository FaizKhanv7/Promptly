import React from 'react';
import {C, FONT_UI} from '../lib/theme';
import {enter, map, prog, useT} from '../lib/anim';
import {cue, cueWord} from '../lib/cues';
import {At, CheckIcon, MicIcon, PlayIcon, ShieldIcon, Spoken} from '../lib/ui';

const T = {
  ai: cue('today’s AI'),
  good: cue('get good'),
  jobs: cue('its jobs'),
};

const JOBS = [
  {label: 'Speech', icon: <MicIcon size={64} stroke={2.2} />, bg: '#E6F0FF'},
  {label: 'Videos', icon: <PlayIcon size={64} stroke={2.2} />, bg: '#FFF1CF'},
  {label: 'Spam', icon: <ShieldIcon size={64} stroke={2.2} />, bg: C.coralSoft},
];

export const S3Question: React.FC = () => {
  const t = useT();
  const goodAt = cueWord('get good at its jobs', 1);
  return (
    <div style={{position: 'absolute', inset: 0}}>
      <At x={960} y={370} style={{width: 1560}}>
        <Spoken
          phrase="So how does today’s AI get good at its jobs"
          shown={['So', 'how', 'does', 'today’s', 'AI', 'get', 'good', 'at', 'its', 'jobs?']}
          size={128}
          highlight={[6, 9]}
        />
      </At>
      {/* the three jobs from earlier, each learning to do its job better */}
      {JOBS.map((j, i) => {
        const fill = prog(t, T.good + i * 0.16, 0.95);
        const done = fill > 0.98;
        return (
          <div
            key={j.label}
            style={{
              position: 'absolute',
              left: 210 + i * 520,
              top: 640,
              width: 460,
              height: 150,
              borderRadius: 30,
              border: `5px solid ${C.ink}`,
              background: C.white,
              boxShadow: `10px 10px 0 ${C.mint}`,
              display: 'flex',
              alignItems: 'center',
              gap: 22,
              padding: '0 26px',
              fontFamily: FONT_UI,
              ...enter(t, T.ai + 0.1 + i * 0.14, {dy: 70}),
            }}
          >
            <div style={{width: 92, height: 92, flex: '0 0 92px', borderRadius: 24, border: `4px solid ${C.ink}`, background: j.bg, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
              {j.icon}
            </div>
            <div style={{flex: 1}}>
              <div style={{fontWeight: 800, fontSize: 40, lineHeight: 1}}>{j.label}</div>
              <div style={{marginTop: 14, height: 26, borderRadius: 999, border: `4px solid ${C.ink}`, background: C.white, overflow: 'hidden'}}>
                <div style={{width: `${fill * 100}%`, height: '100%', background: C.mint}} />
              </div>
            </div>
            <div style={{width: 48, opacity: done ? 1 : 0, transform: `scale(${done ? 1 : 0.4})`}}>
              <CheckIcon size={48} stroke={4.2} />
            </div>
          </div>
        );
      })}
      <At x={960} y={836} style={{opacity: map(t, T.jobs, T.jobs + 0.4, 0, 1)}}>
        <div style={{fontFamily: FONT_UI, fontWeight: 700, fontSize: 30, color: C.gray, whiteSpace: 'nowrap'}}>getting good at a job</div>
      </At>
    </div>
  );
};
