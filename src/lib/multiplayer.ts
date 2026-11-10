import { useCallback, useEffect, useMemo, useSyncExternalStore } from 'react';
import { supabase } from './supabase';
import { RoomClient, type JoinOptions, type RoomSnapshot } from './roomClient';
import { commitRotation, pickBankForNewAttempt, type Family } from './gameBanks';
import type { RoomPlayer } from './gameLogic';

export type Racer = RoomPlayer;
export type RoomPhase = RoomSnapshot['phase'];

const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export function generateRoomCode() {
  return Array.from(crypto.getRandomValues(new Uint8Array(4)), (byte) => CODE_CHARS[byte % CODE_CHARS.length]).join('');
}

const EMPTY: RoomSnapshot = {
  phase: 'setup', roomCode: null, players: [], hostId: null, config: null,
  round: 0, connection: 'offline', error: null, raceStartedAt: null,
};

/** Presence and Broadcast rooms are real peer sessions, with client-reported results. */
export function useGameRoom(gameKey: string) {
  const client = useMemo(() => supabase ? new RoomClient(supabase, gameKey) : null, [gameKey]);
  const key = `promptly-room-v1:${gameKey}`;
  const subscribe = useCallback((notify: () => void) => client ? client.subscribe(notify) : () => {}, [client]);
  const getSnapshot = useCallback(() => client?.getSnapshot() ?? EMPTY, [client]);
  const snap = useSyncExternalStore(subscribe, getSnapshot, getSnapshot);

  useEffect(() => {
    if (!client) return;
    try {
      const raw = sessionStorage.getItem(key);
      if (raw) {
        const saved = JSON.parse(raw) as JoinOptions;
        if (saved.code && saved.selfId && saved.name && saved.color) client.join(saved);
      }
    } catch { /* A stale room entry can be ignored. */ }
    return () => client.leave(false);
  }, [client, key]);

  // Save the live round as well as room identity. A refresh can rejoin as the
  // same player with the same questions, score and host seniority.
  useEffect(() => {
    if (!snap.roomCode || !snap.config || !client?.selfId) return;
    try {
      const raw = sessionStorage.getItem(key);
      if (!raw) return;
      const saved = JSON.parse(raw) as JoinOptions;
      const self = snap.players.find((p) => p.id === client.selfId);
      saved.resume = {
        config: snap.config, round: snap.round,
        raceStartedAt: snap.raceStartedAt ?? Date.now(),
        progress: self?.progress ?? saved.resume?.progress ?? 0,
        finished: self?.finished ?? saved.resume?.finished ?? false,
        elapsedMs: self?.elapsedMs ?? saved.resume?.elapsedMs ?? null,
      };
      sessionStorage.setItem(key, JSON.stringify(saved));
    } catch { /* Storage is best-effort. */ }
  }, [client, key, snap]);

  const joinRoom = useCallback((code: string, name: string, color: string, creator: boolean) => {
    if (!client) return;
    const opts: JoinOptions = {
      code: code.toUpperCase(), name, color, creator,
      selfId: crypto.randomUUID(), joinedAt: Date.now(),
    };
    sessionStorage.setItem(key, JSON.stringify(opts));
    client.join(opts);
  }, [client, key]);

  const startRace = useCallback(() => {
    if (!client) return;
    const family: Family = gameKey.startsWith('match-') ? 'pairs' : 'mc';
    const moduleId = gameKey.replace(/^(match|live)-/, '');
    const next = pickBankForNewAttempt(moduleId, family);
    if (client.start({ seed: next.seed, bank: next.bank })) commitRotation(moduleId, family, next.rotation);
  }, [client, gameKey]);

  const setSelfProgress = useCallback((progress: number, finished = false) => client?.report(progress, finished), [client]);
  const leaveRoom = useCallback(() => {
    sessionStorage.removeItem(key);
    client?.leave();
  }, [client, key]);

  return {
    ...snap, racers: snap.players, selfId: client?.selfId ?? '', isHost: client?.isHost ?? false,
    joinRoom, startRace, setSelfProgress, leaveRoom,
    results: client?.results() ?? [],
  };
}
