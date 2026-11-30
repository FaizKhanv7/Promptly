import test from "node:test";
import assert from "node:assert/strict";
import { RoomClient, type RoomTransport, type TransportHandlers } from "../src/lib/roomClient.ts";
import type { RoomPlayer } from "../src/lib/gameLogic.ts";

// An in-memory stand-in for the network: every client in a room sees the
// others' state and messages, delivered asynchronously like the real thing.
function memoryNetwork(): RoomTransport {
  type Member = { self: RoomPlayer | null; handlers: TransportHandlers; seen: Set<string> };
  const rooms = new Map<string, Set<Member>>();
  const later = (fn: () => void) => setTimeout(fn, 5);
  return {
    join(name, handlers) {
      const members = rooms.get(name) ?? new Set<Member>();
      rooms.set(name, members);
      const me: Member = { self: null, handlers, seen: new Set() };
      members.add(me);
      const tellOthers = () => {
        for (const other of members) {
          if (other === me || !me.self) continue;
          const id = me.self.id;
          later(() => {
            if (!members.has(other)) return;
            other.handlers.onPlayers();
            if (!other.seen.has(id)) {
              other.seen.add(id);
              other.handlers.onPeerJoin(id);
            }
          });
        }
      };
      // The newcomer also learns about everyone already there.
      later(() => {
        for (const other of members) if (other !== me && other.self) me.seen.add(other.self.id);
        handlers.onPlayers();
      });
      return {
        track(player) {
          me.self = player;
          handlers.onPlayers();
          tellOthers();
        },
        send(event, payload) {
          for (const other of members) if (other !== me) later(() => members.has(other) && other.handlers.onMessage(event, payload));
        },
        players: () => [...members].flatMap((m) => (m.self ? [m.self] : [])),
        leave() {
          members.delete(me);
          for (const other of members) later(() => other.handlers.onPlayers());
        },
      };
    },
  };
}

const waitFor = async (label: string, check: () => boolean, ms = 2000) => {
  const start = Date.now();
  while (!check()) {
    if (Date.now() - start > ms) throw new Error(`timed out: ${label}`);
    await new Promise((r) => setTimeout(r, 10));
  }
};

test("two players share a room, a race and its results", async () => {
  const net = memoryNetwork();
  const host = new RoomClient(net, "live-test");
  const guest = new RoomClient(net, "live-test");
  host.join({ code: "ABCD", selfId: "a", name: "Ava", color: "#111111", creator: true, joinedAt: 1 });
  guest.join({ code: "ABCD", selfId: "b", name: "Ben", color: "#222222", creator: false, joinedAt: 2 });

  await waitFor("both see two players", () => [host, guest].every((c) => c.getSnapshot().players.length === 2));
  assert.equal(host.isHost, true);
  assert.equal(guest.isHost, false);
  assert.equal(guest.getSnapshot().connection, "online");

  assert.equal(host.start({ seed: 7, bank: "B" }), true);
  await waitFor("guest starts the same race", () => guest.getSnapshot().phase === "racing");
  assert.deepEqual(guest.getSnapshot().config, { seed: 7, bank: "B" });

  host.report(100, true);
  guest.report(100, true);
  await waitFor("everyone finished", () => [host, guest].every((c) => c.getSnapshot().phase === "finished"));
  assert.deepEqual(host.results().map((p) => p.id).sort(), ["a", "b"]);
  host.leave();
  guest.leave();
});

test("the host catches up a late joiner", async () => {
  const net = memoryNetwork();
  const host = new RoomClient(net, "live-test");
  const first = new RoomClient(net, "live-test");
  host.join({ code: "WXYZ", selfId: "a", name: "Ava", color: "#111111", creator: true, joinedAt: 1 });
  first.join({ code: "WXYZ", selfId: "b", name: "Ben", color: "#222222", creator: false, joinedAt: 2 });
  await waitFor("two players", () => host.getSnapshot().players.length === 2);
  host.start({ seed: 3, bank: "A" });

  const late = new RoomClient(net, "live-test");
  late.join({ code: "WXYZ", selfId: "c", name: "Cy", color: "#333333", creator: false, joinedAt: 3 });
  await waitFor("late joiner is put into the race", () => late.getSnapshot().phase === "racing", 3000);
  assert.deepEqual(late.getSnapshot().config, { seed: 3, bank: "A" });
  for (const c of [host, first, late]) c.leave();
});

test("a duplicate name is renamed for the later joiner", async () => {
  const net = memoryNetwork();
  const one = new RoomClient(net, "live-test");
  const two = new RoomClient(net, "live-test");
  one.join({ code: "NAME", selfId: "a", name: "Sam", color: "#111111", creator: true, joinedAt: 1 });
  two.join({ code: "NAME", selfId: "b", name: "Sam", color: "#222222", creator: false, joinedAt: 2 });
  await waitFor("rename reaches the host", () => one.getSnapshot().players.some((p) => p.id === "b" && p.name !== "Sam"));
  for (const c of [one, two]) c.leave();
});
