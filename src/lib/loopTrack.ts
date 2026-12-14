// Background tracks that repeat forever without a gap. They play as decoded
// buffers, because a looping <audio> element leaves a short silence each time
// round, most noticeably with MP3s.

/**
 * Fetches a track and readies it to loop. `blend` seconds at the end are mixed
 * into the start, for recordings that stop abruptly; leave it at 0 for tracks
 * already cut to loop.
 */
export async function loadLoop(ctx: AudioContext, url: string, blend = 0): Promise<AudioBuffer> {
  const response = await fetch(url);
  // A missing file can come back as the app's HTML page, so check the type.
  if (!response.ok || !/audio|octet/.test(response.headers.get('content-type') ?? '')) throw new Error(`No audio at ${url}`);
  const track = await ctx.decodeAudioData(await response.arrayBuffer());
  const overlap = Math.floor(blend * track.sampleRate);
  if (overlap <= 0 || overlap * 2 >= track.length) return track;

  const length = track.length - overlap;
  const looped = ctx.createBuffer(track.numberOfChannels, length, track.sampleRate);
  for (let channel = 0; channel < track.numberOfChannels; channel++) {
    const from = track.getChannelData(channel);
    const to = looped.getChannelData(channel);
    to.set(from.subarray(0, length));
    for (let i = 0; i < overlap; i++) {
      const k = (i / overlap) * (Math.PI / 2);
      to[i] = from[i] * Math.sin(k) + from[length + i] * Math.cos(k);
    }
  }
  return looped;
}

/** Starts a loop into `out`. It repeats until it's stopped. */
export function playLoop(ctx: AudioContext, buffer: AudioBuffer, out: AudioNode): AudioBufferSourceNode {
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  source.loop = true;
  source.connect(out);
  source.start();
  return source;
}
