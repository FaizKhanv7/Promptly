import {installWhisperCpp, downloadWhisperModel} from '@remotion/install-whisper-cpp';
import path from 'node:path';
const to = path.join(process.cwd(), 'whisper.cpp');
const r = await installWhisperCpp({to, version: '1.5.5', printOutput: true});
console.log('installed', r);
await downloadWhisperModel({model: 'medium.en', folder: to, printOutput: true});
console.log('model ok');
