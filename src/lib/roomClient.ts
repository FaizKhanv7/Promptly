// Framework-free multiplayer room protocol on Supabase Realtime (Presence +
// Broadcast). It has no React or DOM dependency, so the exact same code is
// exercised against the real Realtime service by scripts/test-multiplayer.mjs.
//
// What this is, honestly: peer-to-peer rooms coordinated by the longest-present
// player (the "host"). It is real multiplayer (separate browsers/accounts see
// each other live) but NOT server-authoritative: each client reports its own
// progress and finish time, so a determined player could forge them. A cheat-
// proof mode needs a server-side game table + Edge Function (needs deployment
// and your approval); see the report.
import type { RealtimeChannel, SupabaseClient } from '@supabase/supabase-js';
import { MAX_ROOM_PLAYERS, hostOf, rankPlayers, uniqueName, type BankId, type RoomPlayer } from './gameLogic';

export type RoomPhase = 'setup' | 'lobby' | 'racing' | 'finished';
export type Connection = 'connecting' | 'online' | 'offline';
export type RoomConfig = { seed: number; bank: BankId };

export type RoomSnapshot = {
  phase: RoomPhase;
  roomCode: string | null;
  players: RoomPlayer[];
  hostId: string | null;
  config: RoomConfig | null;
  round: number;
  connection: Connection;
  error: string | null;
  raceStartedAt: number | null;
};

export type JoinOptions = {
  code: string;
  /** Stable per tab session; reusing it after a refresh rejoins as the same player instead of duplicating. */
  selfId: string;
  name: string;
  color: string;
  /** Original join time, preserved across rejoin so host seniority survives a refresh. */
  joinedAt?: number;
  /** True for the player who created the code. Joiners fail with "room not found" if nobody is there. */
  creator: boolean;
  resume?: {
    config: RoomConfig;
    round: number;
    raceStartedAt: number;
    progress: number;
    finished: boolean;
    elapsedMs: number | null;
  };
};

const GRACE_MS = 2500;

export class RoomClient {
  private channel: RealtimeChannel | null = null;
  private listeners = new Set<(s: RoomSnapshot) => void>();
  private self: RoomPlayer | null = null;
  private creator = false;
  private graceTimer: ReturnType<typeof setTimeout> | null = null;
  private peerReplyTimers = new Set<ReturnType<typeof setTimeout>>();
  private sawOthers = false;
  private snap: RoomSnapshot = { phase: 'setup', roomCode: null, players: [], hostId: null, config: null, round: 0, connection: 'connecting', error: null, raceStartedAt: null };

  private client: SupabaseClient;
  private gameKey: string;

  constructor(client: SupabaseClient, gameKey: string) {
    this.client = client;
    this.gameKey = gameKey;
  }

  getSnapshot = () => this.snap;
  subscribe = (cb: (s: RoomSnapshot) => void) => {
    this.listeners.add(cb);
    return () => this.listeners.delete(cb);
  };
  private set(patch: Partial<RoomSnapshot>) {
    this.snap = { ...this.snap, ...patch };
    this.listeners.forEach((l) => l(this.snap));
  }
  get selfId() {
    return this.self?.id ?? null;
  }
  get isHost() {
    return !!this.self && this.snap.hostId === this.self.id;
  }

  join(opts: JoinOptions) {
    this.leave(false);
    this.creator = opts.creator;
    this.sawOthers = false;
    this.self = { id: opts.selfId, name: opts.name.trim().slice(0, 24) || 'Player', color: opts.color, joinedAt: opts.joinedAt ?? Date.now(), progress: opts.resume?.progress ?? 0, finished: opts.resume?.finished ?? false, elapsedMs: opts.resume?.elapsedMs ?? null };
    this.set({ phase: opts.resume ? (opts.resume.finished ? 'finished' : 'racing') : 'lobby', roomCode: opts.code, players: [], hostId: null, config: opts.resume?.config ?? null, round: opts.resume?.round ?? 0, connection: 'connecting', error: null, raceStartedAt: opts.resume?.raceStartedAt ?? null });

    const channel = this.client.channel(`game-${this.gameKey}-${opts.code}`, { config: { presence: { key: opts.selfId }, broadcast: { self: false } } });
    this.channel = channel;

    channel.on('presence', { event: 'sync' }, () => this.onSync());
    channel.on('presence', { event: 'join' }, ({ key }: { key: string }) => this.onPeerJoin(key));
    channel.on('broadcast', { event: 'start' }, ({ payload }) => this.onStart(payload));
    channel.on('broadcast', { event: 'room-state' }, ({ payload }) => this.onRoomState(payload));
    channel.on('broadcast', { event: 'lobby' }, ({ payload }) => this.onLobby(payload));

    channel.subscribe(async (status) => {
      if (this.channel !== channel) return;
      if (status === 'SUBSCRIBED') {
        // Fires again after every automatic reconnect: re-announce our current state.
        await channel.track(this.self!);
        this.set({ connection: 'online' });
        if (!this.graceTimer && !this.creator) {
          this.graceTimer = setTimeout(() => this.checkRoomExists(), GRACE_MS);
        }
      } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT' || status === 'CLOSED') {
        this.set({ connection: 'offline' });
      }
    });
  }

  private presencePlayers(): RoomPlayer[] {
    if (!this.channel) return [];
    const state = this.channel.presenceState<RoomPlayer>();
    const out: RoomPlayer[] = [];
    for (const key of Object.keys(state)) {
      const p = (state[key] as unknown as RoomPlayer[])[0];
      if (p && typeof p.id === 'string') out.push(p);
    }
    return out;
  }

  private onSync() {
    const players = this.presencePlayers();
    if (players.some((p) => p.id !== this.self?.id)) this.sawOthers = true;
    const host = hostOf(players);
    this.set({ players, hostId: host?.id ?? null });

    // Room full: only the earliest MAX_ROOM_PLAYERS may stay.
    if (players.length > MAX_ROOM_PLAYERS) {
      const allowed = [...players].sort((a, b) => a.joinedAt - b.joinedAt || (a.id < b.id ? -1 : 1)).slice(0, MAX_ROOM_PLAYERS);
      if (!allowed.some((p) => p.id === this.self?.id)) this.fail(`That room is full (${MAX_ROOM_PLAYERS} players).`);
    }

    // Duplicate display names: the later joiner renames itself.
    if (this.self) {
      const earlier = players.filter((p) => p.id !== this.self!.id && (p.joinedAt < this.self!.joinedAt || (p.joinedAt === this.self!.joinedAt && p.id < this.self!.id)));
      if (earlier.some((p) => p.name === this.self!.name)) {
        this.self = { ...this.self, name: uniqueName(this.self.name, earlier.map((p) => p.name)) };
        void this.channel?.track(this.self);
      }
    }
    // Everyone finished → results phase.
    if (this.snap.phase === 'racing' && players.some((p) => p.id === this.self?.id) && players.every((p) => p.finished)) this.set({ phase: 'finished' });
  }

  private checkRoomExists() {
    this.graceTimer = null;
    if (!this.channel || this.creator) return;
    if (!this.sawOthers) this.fail('Room not found. Check the code, or ask the host to create it again.');
  }

  private fail(message: string) {
    this.leave(false);
    this.set({ phase: 'setup', error: message });
  }

  /** The host answers every newcomer with the room's current phase so late joiners and refreshers catch up. */
  private onPeerJoin(key: string) {
    if (!this.self || key === this.self.id) return;
    // Defer a tick so the presence sync has updated the host calculation.
    const timer = setTimeout(() => {
      this.peerReplyTimers.delete(timer);
      if (this.isHost && this.snap.phase !== 'lobby') {
        void this.channel?.send({ type: 'broadcast', event: 'room-state', payload: { phase: this.snap.phase, config: this.snap.config, round: this.snap.round, from: this.self!.id } });
      }
    }, 150);
    this.peerReplyTimers.add(timer);
  }

  private fromHost(payload: { from?: string } | undefined) {
    return !!payload?.from && payload.from === this.snap.hostId;
  }

  private beginRace(config: RoomConfig, round: number) {
    if (this.self) this.self = { ...this.self, progress: 0, finished: false, elapsedMs: null };
    void this.channel?.track(this.self!);
    this.set({ phase: 'racing', config, round, raceStartedAt: Date.now() });
  }

  private onStart(payload: { config: RoomConfig; round: number; from?: string }) {
    if (!this.fromHost(payload) || this.snap.phase === 'setup') return;
    this.beginRace(payload.config, payload.round);
  }

  private onRoomState(payload: { phase: RoomPhase; config: RoomConfig | null; round: number; from?: string }) {
    if (!this.fromHost(payload) || this.snap.phase !== 'lobby') return;
    if (payload.phase === 'racing' && payload.config) this.beginRace(payload.config, payload.round);
    if (payload.phase === 'finished' && payload.config) this.set({ phase: 'finished', config: payload.config, round: payload.round, raceStartedAt: null });
  }

  private onLobby(payload: { from?: string }) {
    if (!this.fromHost(payload) || !this.self) return;
    this.self = { ...this.self, progress: 0, finished: false, elapsedMs: null };
    void this.channel?.track(this.self);
    this.set({ phase: 'lobby', config: null, raceStartedAt: null });
  }

  /** Host only. `config` is chosen by the caller (bank + seed) so every player gets identical questions. */
  start(config: RoomConfig) {
    if (!this.isHost || this.snap.phase !== 'lobby') return false;
    const round = this.snap.round + 1;
    void this.channel?.send({ type: 'broadcast', event: 'start', payload: { config, round, from: this.self!.id } });
    this.beginRace(config, round);
    return true;
  }

  /** Host only: send everyone back to the lobby for another round. */
  backToLobby() {
    if (!this.isHost) return;
    void this.channel?.send({ type: 'broadcast', event: 'lobby', payload: { from: this.self!.id } });
    this.onLobby({ from: this.self!.id });
  }

  /** Report progress 0–100. `finished` stamps the elapsed time measured on this client's own clock. */
  report(progress: number, finished = false) {
    if (!this.self || !this.channel || this.snap.phase === 'lobby') return;
    const elapsed = finished ? Date.now() - (this.snap.raceStartedAt ?? Date.now()) : null;
    this.self = { ...this.self, progress: Math.max(0, Math.min(100, Math.round(progress))), finished, elapsedMs: finished ? (this.self.elapsedMs ?? elapsed) : null };
    void this.channel.track(this.self);
    // Optimistic local view; presence sync confirms.
    this.set({ players: this.snap.players.map((p) => (p.id === this.self!.id ? this.self! : p)) });
  }

  results() {
    return rankPlayers(this.snap.players);
  }

  leave(resetState = true) {
    if (this.graceTimer) clearTimeout(this.graceTimer);
    this.graceTimer = null;
    for (const timer of this.peerReplyTimers) clearTimeout(timer);
    this.peerReplyTimers.clear();
    const channel = this.channel;
    this.channel = null;
    if (channel) {
      void channel.untrack().catch(() => undefined);
      void this.client.removeChannel(channel);
    }
    if (resetState) {
      this.self = null;
      this.set({ phase: 'setup', roomCode: null, players: [], hostId: null, config: null, round: 0, error: null, raceStartedAt: null });
    }
  }
}
