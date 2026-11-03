import {transcribe} from '@remotion/install-whisper-cpp';
import path from 'node:path';
for (const prompt of [undefined, "Here's the big picture: today's AI learns patterns from data."]) {
  const out = await transcribe({
    inputPath: path.join(process.cwd(), 'scripts/clip.wav'),
    whisperPath: path.join(process.cwd(), 'whisper.cpp'), whisperCppVersion: '1.5.5', model: 'medium.en',
    tokenLevelTimestamps: true, initialPrompt: prompt,
  });
  console.log(prompt ? 'WITH PROMPT' : 'NO PROMPT', '=>', out.transcription.map(s=>s.text).join('|'));
}
