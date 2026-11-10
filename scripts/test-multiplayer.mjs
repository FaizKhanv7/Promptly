import { createServer, loadEnv } from 'vite';
import { createClient } from '@supabase/supabase-js';
import crypto from 'node:crypto';

const env = loadEnv('development', process.cwd(), 'VITE_');
if (!env.VITE_SUPABASE_URL || !env.VITE_SUPABASE_ANON_KEY) throw new Error('Local Supabase configuration is missing');
const vite = await createServer({ server: { middlewareMode: true }, appType: 'custom' });
const { RoomClient } = await vite.ssrLoadModule('/src/lib/roomClient.ts');
const clients = [0, 1, 2, 3].map(() => createClient(env.VITE_SUPABASE_URL, env.VITE_SUPABASE_ANON_KEY, { auth: { persistSession: false } }));
const rooms = clients.slice(0, 2).map((client) => new RoomClient(client, 'test-live'));
const code = crypto.randomBytes(3).toString('hex').toUpperCase();
const waitFor = async (label, predicate, ms = 10000) => {
  const start = Date.now();
  while (Date.now() - start < ms) {
    if (predicate()) return;
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  throw new Error(`${label}: timed out; state ${JSON.stringify(rooms.map((r) => ({ phase: r.getSnapshot().phase, players: r.getSnapshot().players.length, connection: r.getSnapshot().connection, error: r.getSnapshot().error })))}`);
};

try {
  const host = { code, selfId: crypto.randomUUID(), name: 'Test A', color: '#abcdef', creator: true, joinedAt: Date.now() };
  rooms[0].join(host);
  await waitFor('host online', () => rooms[0].getSnapshot().connection === 'online');
  rooms[1].join({ code, selfId: crypto.randomUUID(), name: 'Test B', color: '#fedcba', creator: false });
  await waitFor('both see two players', () => rooms.every((r) => r.getSnapshot().players.length === 2));
  if (!rooms[0].isHost || rooms[1].isHost) throw new Error('Incorrect host assignment');
  const config = { bank: 'B', seed: 123456 };
  if (!rooms[0].start(config)) throw new Error('Host could not start');
  await waitFor('shared race config', () => rooms.every((r) => r.getSnapshot().phase === 'racing' && JSON.stringify(r.getSnapshot().config) === JSON.stringify(config)));
  rooms[0].report(50);
  await waitFor('progress synced', () => rooms[1].getSnapshot().players.some((p) => p.name === 'Test A' && p.progress === 50));
  rooms[1].report(100, true);
  await waitFor('finish synced', () => rooms[0].getSnapshot().players.some((p) => p.name === 'Test B' && p.finished));
  const previous = rooms[0].getSnapshot();
  rooms[0].leave(false);
  await waitFor('temporary host migration', () => rooms[1].isHost);
  rooms[0].join({ ...host, resume: { config, round: previous.round, raceStartedAt: previous.raceStartedAt, progress: 50, finished: false, elapsedMs: null } });
  await waitFor('host rejoin', () => rooms[0].getSnapshot().players.length === 2 && rooms[0].isHost && rooms[0].getSnapshot().config?.seed === config.seed);
  const late = new RoomClient(clients[2], 'test-live');
  rooms.push(late);
  late.join({ code, selfId: crypto.randomUUID(), name: 'Test C', color: '#aabbcc', creator: false });
  await waitFor('late join receives current round', () => ['racing', 'finished'].includes(late.getSnapshot().phase) && late.getSnapshot().config?.seed === config.seed);
  rooms[0].leave();
  await waitFor('host migration', () => rooms[1].isHost && rooms[1].getSnapshot().players.length === 2);
  const missing = new RoomClient(clients[3], 'test-live');
  rooms.push(missing);
  missing.join({ code: crypto.randomBytes(3).toString('hex').toUpperCase(), selfId: crypto.randomUUID(), name: 'Test Missing', color: '#ffffff', creator: false });
  await waitFor('missing room error', () => missing.getSnapshot().phase === 'setup' && missing.getSnapshot().error?.includes('not found'), 8000);
  console.log('PASS: two clients joined, shared bank/seed, synchronized progress/finish, rejoined after refresh, admitted a late player, migrated host, and rejected a missing room.');
} finally {
  for (const room of rooms) room.leave();
  for (const client of clients) await client.removeAllChannels();
  await vite.close();
}
