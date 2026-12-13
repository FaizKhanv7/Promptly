// Multiplayer rooms over WebRTC, with no server or account of our own. Players
// find each other through a few public Nostr relays (RELAYS below), then talk
// browser to browser. Anyone with the room code can join.
import { joinRoom } from 'trystero';
import type { RoomPlayer } from './gameLogic';
import type { RoomTransport } from './roomClient';

const APP_ID = 'promptly-tsa-webmaster';

// Trystero's own list rotates through about 30 public relays, and several are
// usually down, which fills the console with failed connections. Every player
// uses all of these long-running relays, so two players always share one.
const RELAYS = [
  'wss://nos.lol',
  'wss://relay.primal.net',
  'wss://nostr.mom',
  'wss://offchain.pub',
  'wss://relay.snort.social',
];

type Envelope = { event: string; payload: unknown };

// Messages travel as JSON text, which keeps the typing simple on both ends.
const read = (text: string): unknown => {
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
};

function isPlayer(value: unknown): value is RoomPlayer {
  const p = value as RoomPlayer | null;
  return !!p && typeof p.id === 'string' && typeof p.name === 'string' && typeof p.joinedAt === 'number';
}

export const p2pTransport: RoomTransport = {
  join(name, handlers) {
    const room = joinRoom({ appId: APP_ID, relayConfig: { urls: RELAYS } }, name);
    // Latest state from each connected browser, by its connection id.
    const peers = new Map<string, RoomPlayer>();
    let self: RoomPlayer | null = null;

    const state = room.makeAction<string>('player');
    const events = room.makeAction<string>('event');

    state.onMessage = (text, { peerId }) => {
      const player = read(text);
      if (!isPlayer(player)) return;
      const isNew = !peers.has(peerId);
      peers.set(peerId, player);
      handlers.onPlayers();
      if (isNew) handlers.onPeerJoin(player.id);
    };
    events.onMessage = (text) => {
      const message = read(text) as Envelope | null;
      if (message && typeof message.event === 'string') handlers.onMessage(message.event, message.payload);
    };
    // A newcomer hasn't heard our state yet, so tell them directly.
    room.onPeerJoin = (peerId) => {
      if (self) void state.send(JSON.stringify(self), { target: peerId });
    };
    room.onPeerLeave = (peerId) => {
      if (peers.delete(peerId)) handlers.onPlayers();
    };

    return {
      track(player) {
        self = player;
        void state.send(JSON.stringify(player));
        handlers.onPlayers();
      },
      send(event, payload) {
        void events.send(JSON.stringify({ event, payload }));
      },
      players() {
        // A refreshed tab reconnects under a new connection id before the old
        // one times out, so keep one entry per player.
        const byId = new Map<string, RoomPlayer>();
        for (const p of peers.values()) byId.set(p.id, p);
        if (self) byId.set(self.id, self);
        return [...byId.values()];
      },
      leave() {
        room.onPeerJoin = null;
        room.onPeerLeave = null;
        state.onMessage = null;
        events.onMessage = null;
        peers.clear();
        void room.leave();
      },
    };
  },
};
