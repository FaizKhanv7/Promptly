import {loadFont as loadFraunces} from '@remotion/google-fonts/Fraunces';
import {loadFont as loadInter} from '@remotion/google-fonts/Inter';

export const W = 1920;
export const H = 1080;
export const FPS = 30;

// Stage = the area scenes may draw in. Captions own everything below STAGE_BOTTOM.
export const STAGE_TOP = 118;
export const STAGE_BOTTOM = 872;

export const C = {
  bg: '#FBFBF8',
  grid: '#E7EBE8',
  ink: '#0B0B0B',
  inkSoft: '#3A3F3D',
  gray: '#8A918E',
  grayLight: '#E4E8E6',
  mint: '#2EEDB4',
  mintDeep: '#0BB98A',
  mintSoft: '#D4F9EC',
  coral: '#FF5C4D',
  coralSoft: '#FFE1DD',
  white: '#FFFFFF',
};

const fr = loadFraunces('normal', {weights: ['600', '800'], subsets: ['latin']});
const inter = loadInter('normal', {weights: ['500', '600', '700', '800'], subsets: ['latin']});

export const FONT_DISPLAY = `${fr.fontFamily}, Georgia, serif`;
export const FONT_UI = `${inter.fontFamily}, system-ui, sans-serif`;
export const FONT_MONO = `ui-monospace, "Cascadia Mono", Consolas, monospace`;
export const waitForFonts = () => Promise.all([fr.waitUntilDone(), inter.waitUntilDone()]);
