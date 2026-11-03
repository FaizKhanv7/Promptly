import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Color, Group, MathUtils } from 'three';
import { DEFAULT_EQUIPPED, ITEM_BY_ID } from '../data/shop';
import { ENEMY_BY_ID } from '../data/enemies';
import type { Equipped } from '../types';
import type { Dir } from '../world/map';

type V3 = [number, number, number];
type PartProps = { at?: V3; size?: V3; color: string; shape?: 'box' | 'sphere' | 'cone' | 'cylinder' | 'torus' | 'capsule'; rotate?: V3; glow?: number; metal?: number };

export function Part({ at = [0, 0, 0], size = [1, 1, 1], color, shape = 'box', rotate, glow = 0, metal = 0.15 }: PartProps) {
  return <mesh position={at} scale={size} rotation={rotate} castShadow receiveShadow>
    {shape === 'sphere' ? <sphereGeometry args={[0.5, 16, 12]} /> : shape === 'cone' ? <coneGeometry args={[0.5, 1, 8]} /> : shape === 'cylinder' ? <cylinderGeometry args={[0.5, 0.5, 1, 16]} /> : shape === 'torus' ? <torusGeometry args={[0.5, 0.08, 8, 28]} /> : shape === 'capsule' ? <capsuleGeometry args={[0.35, 0.3, 4, 12]} /> : <boxGeometry />}
    <meshStandardMaterial color={color} roughness={metal > 0.4 ? 0.3 : 0.65} metalness={metal} emissive={color} emissiveIntensity={glow} />
  </mesh>;
}

function Eyes({ y = 1.1, z = 0.4, spacing = 0.17, color = '#baffd5', angry = false }: { y?: number; z?: number; spacing?: number; color?: string; angry?: boolean }) {
  return <group>{[-1, 1].map((side) => <group key={side} position={[spacing * side, y, z]} rotation={[0, 0, angry ? side * 0.2 : 0]}>
    <Part size={[0.18, angry ? 0.075 : 0.17, 0.07]} color="#12232d" shape="sphere" />
    <Part at={[0, 0, 0.035]} size={[0.09, angry ? 0.05 : 0.115, 0.04]} color={color} shape="sphere" glow={0.65} />
    <Part at={[-0.015, 0.025, 0.055]} size={[0.025, 0.035, 0.02]} color="#ffffff" shape="sphere" />
  </group>)}</group>;
}

const YAW: Record<Dir, number> = { down: 0, up: Math.PI, left: -Math.PI / 2, right: Math.PI / 2 };

export function EngineerModel({ equipped = DEFAULT_EQUIPPED, moving = false, facing = 'down', casting = false, hurt = false, reduce = false }: { equipped?: Equipped; moving?: boolean; facing?: Dir; casting?: boolean; hurt?: boolean; reduce?: boolean }) {
  const root = useRef<Group>(null);
  const leftLeg = useRef<Group>(null);
  const rightLeg = useRef<Group>(null);
  const arm = useRef<Group>(null);
  const jacket = ITEM_BY_ID[equipped.robe]?.color ?? '#42af6c';
  const hat = ITEM_BY_ID[equipped.hat]?.color ?? '#294635';
  const cursor = ITEM_BY_ID[equipped.wand]?.color ?? '#e0a93b';
  useFrame(({ clock }, delta) => {
    if (!root.current) return;
    const t = clock.elapsedTime;
    const wave = reduce ? 0 : Math.sin(t * 15) * (moving ? 0.55 : 0);
    if (leftLeg.current) leftLeg.current.rotation.x = wave;
    if (rightLeg.current) rightLeg.current.rotation.x = -wave;
    root.current.position.y = reduce ? 0 : moving ? Math.abs(Math.sin(t * 15)) * 0.055 : Math.sin(t * 2.3) * 0.014;
    const target = YAW[facing];
    const distance = Math.atan2(Math.sin(target - root.current.rotation.y), Math.cos(target - root.current.rotation.y));
    root.current.rotation.y += distance * (reduce ? 1 : 1 - Math.exp(-16 * delta));
    if (arm.current) arm.current.rotation.x = MathUtils.damp(arm.current.rotation.x, casting ? -1.25 : -0.25 - wave * 0.45, 18, delta);
  });
  const suit = hurt ? '#f5b8aa' : jacket;
  return <group ref={root}>
    {/* Articulated boots, knee plates, utility jacket, backpack. */}
    {[-1, 1].map((s) => <group key={s} ref={s < 0 ? leftLeg : rightLeg} position={[s * 0.19, 0.56, 0]}>
      <Part at={[0, -0.18, 0]} size={[0.24, 0.43, 0.27]} shape="capsule" color="#243441" />
      <Part at={[0, -0.34, 0.07]} size={[0.29, 0.18, 0.42]} color="#e5ece5" />
      <Part at={[0, -0.43, 0.08]} size={[0.31, 0.065, 0.43]} color="#1c2e30" />
      <Part at={[0, -0.13, 0.15]} size={[0.17, 0.15, 0.045]} color={suit} />
    </group>)}
    <Part at={[0, 0.9, 0]} size={[0.82, 0.9, 0.58]} color={suit} shape="capsule" />
    <Part at={[0, 0.72, 0.3]} size={[0.61, 0.09, 0.06]} color="#243441" />
    <Part at={[0, 0.72, 0.34]} size={[0.13, 0.12, 0.04]} color="#e9c980" metal={0.6} />
    <Part at={[0, 1.03, 0.295]} size={[0.035, 0.42, 0.035]} color="#cdecd8" />
    <Part at={[-0.18, 1.1, 0.29]} size={[0.13, 0.1, 0.045]} color="#c6fcd4" glow={0.2} />
    <Part at={[0, 0.98, -0.31]} size={[0.56, 0.66, 0.28]} color="#314c53" shape="capsule" />
    <Part at={[0, 1.02, -0.47]} size={[0.12, 0.38, 0.025]} color={cursor} glow={0.4} />
    <Part at={[0, 1.53, 0]} size={[0.83, 0.81, 0.74]} color="#edf0df" shape="sphere" />
    <Part at={[0, 1.53, 0.19]} size={[0.75, 0.48, 0.5]} color="#142832" shape="sphere" metal={0.55} />
    <Eyes y={1.55} z={0.43} spacing={0.17} />
    <Part at={[0, 1.39, 0.397]} size={[0.14, 0.025, 0.04]} color="#79d4aa" glow={0.6} />
    {[-1, 1].map((s) => <group key={s}><Part at={[s * 0.43, 1.5, 0]} size={[0.13, 0.32, 0.3]} color={hat} shape="capsule" /><Part at={[s * 0.49, 1.52, 0.04]} size={[0.045, 0.12, 0.14]} color={cursor} glow={0.4} /></group>)}
    {equipped.hat === 'hat-crown' ? <group>{[-1, 0, 1].map(s => <Part key={s} at={[s * 0.25, 1.99 - Math.abs(s) * 0.08, 0]} size={[0.2, 0.4, 0.2]} color="#edbf59" shape="cone" metal={0.7} />)}</group> : equipped.hat === 'hat-jester' ? <group>{[-1, 0, 1].map(s => <Part key={s} at={[s * 0.23, 1.99 - Math.abs(s) * 0.07, 0]} size={[0.3, 0.45, 0.3]} color={s ? '#bb5055' : '#edbf59'} shape="cone" rotate={[0, 0, -s * 0.5]} />)}</group> : equipped.hat === 'hat-beanie' || equipped.hat === 'hat-hood' ? <Part at={[0, 1.78, -0.025]} size={[0.86, 0.5, 0.77]} color={hat} shape="sphere" /> : <Part at={[0, 1.9, -0.02]} size={[0.42, 0.075, 0.32]} color={hat} />}
    <Part at={[-0.46, 0.93, 0]} size={[0.25, 0.62, 0.28]} color={suit} shape="capsule" rotate={[0, 0, -0.16]} />
    <Part at={[-0.51, 0.69, 0.025]} size={[0.23, 0.23, 0.25]} color="#d5dfd3" shape="sphere" />
    <group ref={arm} position={[0.46, 1.14, 0]}>
      <Part at={[0, -0.22, 0]} size={[0.24, 0.55, 0.27]} color={suit} shape="capsule" />
      <Part at={[0, -0.45, 0.03]} size={[0.23, 0.22, 0.24]} color="#d5dfd3" shape="sphere" />
      <group position={[0.04, -0.4, 0.2]} rotation={[-0.6, 0, -0.14]}>
        <Part size={[0.4, 0.48, 0.08]} color="#192c37" />
        <Part at={[0, 0, 0.047]} size={[0.32, 0.36, 0.02]} color={cursor} glow={casting ? 1.4 : 0.25} />
        <Part at={[0, 0.05, 0.063]} size={[0.21, 0.025, 0.01]} color="#ecfff6" glow={0.5} />
        <Part at={[-0.05, -0.04, 0.063]} size={[0.1, 0.025, 0.01]} color="#ecfff6" glow={0.5} />
      </group>
    </group>
  </group>;
}

export function PartnerModel({ speciesId, stage = 0, shiny = false, moving = false, active = false, reduce = false }: { speciesId: string; stage?: number; shiny?: boolean; moving?: boolean; active?: boolean; reduce?: boolean }) {
  const body = useRef<Group>(null);
  const tail = useRef<Group>(null);
  const green = shiny ? '#eab866' : '#48b881';
  const copper = shiny ? '#c59aee' : '#c99562';
  const teal = shiny ? '#efb1be' : '#4bb8bf';
  useFrame(({ clock }, delta) => {
    const t = clock.elapsedTime;
    if (body.current) {
      body.current.position.y = reduce ? 0 : Math.sin(t * (moving ? 16 : 3)) * (moving ? 0.06 : 0.025);
      body.current.rotation.z = reduce ? 0 : Math.sin(t * (moving ? 16 : 2)) * (moving ? 0.06 : 0.018);
      const scale = 1 + stage * 0.14 + (active ? 0.12 : 0);
      body.current.scale.setScalar(MathUtils.damp(body.current.scale.x, scale, 12, delta));
    }
    if (tail.current) tail.current.rotation.y = reduce ? 0 : Math.sin(t * 7) * 0.35;
  });
  return <group ref={body}>
    {speciesId === 'bitbug' ? <>
      <Part at={[0, 0.44, 0]} size={[0.8, 0.64, 0.95]} color="#193a35" shape="sphere" />
      {[-1, 1].map(s => <group key={s}>
        <Part at={[s * 0.19, 0.57, -0.06]} size={[0.4, 0.55, 0.74]} color={green} shape="sphere" metal={0.45} />
        {[0, 1, 2].map(i => <Part key={i} at={[s * 0.44, 0.23, -0.3 + i * 0.27]} size={[0.38, 0.1, 0.13]} color="#344d53" rotate={[0, s * (i - 1) * 0.5, s * -0.3]} />)}
        <Part at={[s * 0.16, 0.96, 0.36]} size={[0.035, 0.4, 0.035]} color="#32494b" rotate={[0, 0, -s * 0.35]} />
        <Part at={[s * 0.23, 1.15, 0.36]} size={[0.13, 0.13, 0.13]} color="#f8d47b" shape="sphere" glow={0.5} />
        {stage > 0 && <Part at={[s * 0.46, 0.68, -0.08]} size={[0.5, 0.04, 0.8]} color="#d3f3db" shape="sphere" rotate={[0, 0, s * 0.25]} />}
      </group>)}
      <Part at={[0, 0.66, 0.4]} size={[0.57, 0.48, 0.48]} color={green} shape="sphere" />
      <Eyes y={0.72} z={0.605} spacing={0.13} />
      <Part at={[0, 0.84, -0.05]} size={[0.08, 0.02, 0.39]} color="#c7ffce" glow={0.5} />
    </> : speciesId === 'datapup' ? <>
      <Part at={[0, 0.46, -0.05]} size={[0.75, 0.63, 0.95]} color={copper} shape="sphere" />
      {[-1, 1].flatMap(s => [-1, 1].map(z => <group key={`${s}${z}`}><Part at={[s * 0.25, 0.2, z * 0.3]} size={[0.2, 0.34, 0.23]} color="#755b42" shape="capsule" /><Part at={[s * 0.25, 0.09, z * 0.3 + 0.06]} size={[0.25, 0.16, 0.32]} color="#ece1b9" shape="sphere" /></group>))}
      <Part at={[0, 0.8, 0.37]} size={[0.71, 0.66, 0.59]} color={copper} shape="sphere" />
      {[-1, 1].map(s => <Part key={s} at={[s * 0.35, 0.9, 0.29]} size={[0.24, 0.55, 0.29]} color="#75533e" shape="capsule" rotate={[0.2, 0, s * 0.22]} />)}
      <Eyes y={0.88} z={0.62} spacing={0.16} color="#a7f7c5" />
      <Part at={[0, 0.71, 0.63]} size={[0.36, 0.24, 0.26]} color="#f4dca6" shape="sphere" />
      <Part at={[0, 0.77, 0.75]} size={[0.15, 0.1, 0.09]} color="#26373a" shape="sphere" />
      <Part at={[0, 0.54, 0.4]} size={[0.62, 0.12, 0.48]} color="#358b72" />
      <Part at={[0, 0.51, 0.67]} size={[0.18, 0.19, 0.045]} color="#fee3a0" metal={0.65} />
      <group ref={tail} position={[0, 0.6, -0.45]}><Part at={[0, 0.14, -0.17]} size={[0.14, 0.48, 0.16]} color={copper} shape="capsule" rotate={[-0.65, 0, 0]} /></group>
      {stage > 0 && <Part at={[0, 0.68, -0.1]} size={[0.83, 0.2, 0.64]} color="#487f6d" metal={0.6} />}
    </> : <>
      <Part at={[0, 0.4, -0.05]} size={[0.65, 0.5, 0.95]} color={teal} shape="sphere" />
      <Part at={[0, 0.75, 0.36]} size={[0.83, 0.64, 0.56]} color={teal} shape="sphere" />
      <Part at={[0, 0.58, 0.48]} size={[0.57, 0.2, 0.43]} color="#d0e4ad" shape="sphere" />
      <Eyes y={0.8} z={0.6} spacing={0.19} color="#fdeca6" />
      {[-1, 1].flatMap(s => [-1, 1].map(z => <Part key={`${s}${z}`} at={[s * 0.35, 0.15, z * 0.29]} size={[0.32, 0.18, 0.28]} color={teal} shape="sphere" />))}
      {[-1, 1].map(s => <group key={s}>{[0, 1, 2].map(i => <Part key={i} at={[s * (0.42 + i * 0.08), 0.81 + i * 0.1, 0.24]} size={[0.13, 0.13, 0.13]} color="#f5cd72" shape="sphere" glow={0.35} />)}</group>)}
      <group ref={tail} position={[0, 0.4, -0.43]}><Part at={[0, 0.13, -0.3]} size={[0.2, 0.22, 0.75]} color={teal} shape="capsule" rotate={[0.5, 0, 0]} /><Part at={[0, 0.35, -0.6]} size={[0.19, 0.19, 0.19]} color="#f1ce73" shape="sphere" glow={0.5} /></group>
      {stage > 0 && <Part at={[0, 0.77, -0.13]} size={[0.16, 0.53, 0.55]} color="#b0e2a9" shape="cone" />}
    </>}
  </group>;
}

export function GlitchModel({ enemyId, hurt = false, charging = false, reduce = false }: { enemyId: string; hurt?: boolean; charging?: boolean; reduce?: boolean }) {
  const body = useRef<Group>(null);
  const orbit = useRef<Group>(null);
  const def = ENEMY_BY_ID[enemyId];
  const art = def?.art ?? enemyId;
  const base = art === 'buzzword-blob' ? '#9a75dd' : art === 'data-gremlin' ? '#61b581' : art === 'static-sprite' ? '#7cced1' : art === 'token-thief' ? '#345174' : '#b95067';
  const color = new Color(hurt ? '#fff0cb' : base).offsetHSL((def?.hue ?? 0) / 360, 0, 0).getStyle();
  useFrame(({ clock }, delta) => {
    if (!body.current) return;
    const t = clock.elapsedTime;
    body.current.position.y = reduce ? 0 : Math.sin(t * 2.3) * 0.06;
    body.current.rotation.z = reduce ? 0 : Math.sin(t * (charging ? 28 : 2)) * (charging ? 0.045 : 0.025);
    body.current.scale.y = MathUtils.damp(body.current.scale.y, hurt ? 0.85 : 1, 16, delta);
    if (orbit.current && !reduce) orbit.current.rotation.y = t * 0.5;
  });
  return <group ref={body}>
    {art === 'buzzword-blob' ? <>
      <Part at={[0, 0.68, 0]} size={[1.4, 1.24, 1.12]} color={color} shape="sphere" metal={0.4} />
      <Part at={[-0.26, 1.1, -0.08]} size={[0.81, 0.75, 0.83]} color={color} shape="sphere" metal={0.4} />
      {[-1, 1].map(s => <Part key={s} at={[s * 0.44, 0.18, 0.18]} size={[0.62, 0.32, 0.7]} color={color} shape="sphere" />)}
      <Part at={[0, 0.8, 0.5]} size={[0.96, 0.45, 0.23]} color="#302543" shape="capsule" rotate={[0, 0, Math.PI / 2]} />
      <Eyes y={0.84} z={0.66} spacing={0.24} color="#f9df99" />
      <Part at={[0, 0.49, 0.53]} size={[0.43, 0.15, 0.07]} color="#251c35" shape="sphere" />
      <Part at={[-0.04, 0.53, 0.57]} size={[0.24, 0.05, 0.035]} color="#f3e4c7" />
      <group ref={orbit}>{[0, 1, 2].map(i => <Part key={i} at={[Math.cos(i * 2.1) * 0.92, 0.9 + i * 0.2, Math.sin(i * 2.1) * 0.7]} size={[0.15, 0.15, 0.15]} color="#d4a6ff" glow={0.35} rotate={[0.4, 0.6, 0.3]} />)}</group>
    </> : art === 'data-gremlin' ? <>
      <Part at={[0, 0.55, 0]} size={[0.92, 0.84, 0.65]} color="#344c42" shape="capsule" />
      <Part at={[0, 1.13, 0.04]} size={[1.13, 0.8, 0.75]} color={color} shape="sphere" />
      {[-1, 1].map(s => <group key={s}>
        <Part at={[s * 0.66, 1.28, 0]} size={[0.46, 0.7, 0.25]} color={color} shape="cone" rotate={[0, 0, -s * 0.85]} />
        <Part at={[s * 0.29, 0.13, 0.16]} size={[0.4, 0.25, 0.58]} color={color} shape="sphere" />
        <Part at={[s * 0.6, 0.48, 0.08]} size={[0.28, 0.66, 0.3]} color={color} shape="capsule" rotate={[0, 0, s * 0.25]} />
        <Part at={[s * 0.65, 0.25, 0.2]} size={[0.38, 0.25, 0.2]} color="#26363b" />
        <Part at={[s * 0.65, 0.26, 0.31]} size={[0.23, 0.05, 0.02]} color="#e6ce71" glow={0.7} />
      </group>)}
      <Eyes y={1.2} z={0.39} spacing={0.25} color="#f1cd68" angry />
      <Part at={[0, 0.95, 0.37]} size={[0.52, 0.13, 0.1]} color="#1a3530" shape="sphere" />
      {[-1, 1].map(s => <Part key={s} at={[s * 0.16, 0.95, 0.44]} size={[0.09, 0.16, 0.05]} color="#f5e7c2" shape="cone" rotate={[0, 0, Math.PI]} />)}
      <Part at={[0, 0.58, 0.34]} size={[0.4, 0.35, 0.04]} color="#779886" />
    </> : art === 'static-sprite' ? <>
      <Part at={[0, 0.92, 0]} size={[1.15, 1.38, 0.85]} color={color} shape="sphere" metal={0.4} />
      <Part at={[0, 0.98, 0.4]} size={[0.84, 0.55, 0.16]} color="#183c46" shape="sphere" metal={0.6} />
      <Eyes y={1.04} z={0.49} spacing={0.22} color="#e2fff7" />
      {[-2, -1, 0, 1, 2].map(i => <Part key={i} at={[i * 0.19, 0.32, 0]} size={[0.22, 0.55, 0.48]} color={color} shape="cone" rotate={[0, 0, Math.PI]} />)}
      <Part at={[0, 0.87, 0.48]} size={[0.32, 0.025, 0.03]} color="#b3f8e6" glow={0.6} />
      <group ref={orbit}>{[-1, 1].map(s => <Part key={s} at={[s * 0.85, 0.9, 0]} size={[0.12, 0.12, 0.12]} color="#c6fff3" glow={1} />)}</group>
    </> : art === 'token-thief' ? <>
      <Part at={[0, 0.72, 0]} size={[1.32, 1.45, 1.04]} color={color} shape="cone" />
      <Part at={[0, 1.29, 0]} size={[1.02, 1.08, 0.86]} color={color} shape="sphere" />
      <Part at={[0, 1.26, 0.3]} size={[0.77, 0.64, 0.4]} color="#122129" shape="sphere" />
      <Eyes y={1.35} z={0.51} spacing={0.19} color="#ffd479" angry />
      <Part at={[0, 0.96, 0.32]} size={[0.88, 0.18, 0.28]} color="#af4d55" />
      {[-1, 1].map(s => <group key={s}><Part at={[s * 0.48, 0.68, 0.13]} size={[0.28, 0.7, 0.3]} color={color} shape="capsule" /><Part at={[s * 0.48, 0.39, 0.15]} size={[0.22, 0.18, 0.24]} color="#c6c7b8" shape="sphere" /></group>)}
      <Part at={[0.63, 0.58, 0.36]} size={[0.47, 0.1, 0.47]} color="#efbf59" shape="cylinder" rotate={[Math.PI / 2, 0, 0]} metal={0.7} />
      <group ref={orbit}>{[0, 1, 2].map(i => <Part key={i} at={[Math.cos(i * 2.1) * 0.9, 0.6, Math.sin(i * 2.1) * 0.9]} size={[0.19, 0.06, 0.19]} color="#efbf59" shape="cylinder" glow={0.3} />)}</group>
    </> : <>
      <Part at={[0, 0.7, 0]} size={[1.05, 1.12, 0.75]} color="#284c45" shape="capsule" />
      <Part at={[0, 1.42, 0]} size={[1.08, 0.87, 0.83]} color="#e4ddc4" shape="sphere" metal={0.45} />
      <Eyes y={1.48} z={0.42} spacing={0.24} color="#ed6773" angry />
      <Part at={[0, 1.25, 0.4]} size={[0.54, 0.15, 0.075]} color="#23323b" shape="sphere" />
      {[-1, 0, 1].map(s => <group key={s} position={[s * 0.43, 1.86, 0]} rotation={[0, 0, -s * 0.55]}><Part at={[0, 0.19, 0]} size={[0.36, 0.65, 0.38]} color={s ? color : '#e8ba5b'} shape="cone" /><Part at={[0, 0.5, 0]} size={[0.16, 0.16, 0.16]} color="#f4d17a" shape="sphere" metal={0.7} /></group>)}
      <Part at={[0, 0.85, 0.4]} size={[0.36, 0.36, 0.12]} color="#eece76" shape="sphere" glow={charging ? 1.4 : 0.35} />
      {[-1, 1].map(s => <group key={s}><Part at={[s * 0.66, 0.87, 0]} size={[0.32, 0.83, 0.37]} color={color} shape="capsule" rotate={[0, 0, s * 0.18]} /><Part at={[s * 0.28, 0.14, 0.14]} size={[0.36, 0.28, 0.58]} color="#293b3f" /></group>)}
    </>}
  </group>;
}
