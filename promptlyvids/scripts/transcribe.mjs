import {transcribe} from '@remotion/install-whisper-cpp';
import path from 'node:path';
import fs from 'node:fs';
const to = path.join(process.cwd(), 'whisper.cpp');
const out = await transcribe({
  inputPath: path.join(process.cwd(), 'scripts/narration16k.wav'),
  whisperPath: to, whisperCppVersion: '1.5.5', model: 'medium.en',
  tokenLevelTimestamps: true, printOutput: false,
});
fs.writeFileSync('scripts/whisper-raw.json', JSON.stringify(out, null, 1));
console.log(out.transcription.length, 'segments');
console.log(out.transcription.slice(0,3));
