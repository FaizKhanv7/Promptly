import plugin from 'tailwindcss/plugin';
import animate from 'tailwindcss-animate';

/** @type {import('tailwindcss').Config} */

// The site uses three colours: ink (#241C18), white, and the brain's green
// (#3EEA80). Every chromatic Tailwind family resolves to shades of that green,
// except the red family, which resolves to ink shades so "wrong" still reads
// differently from "right". The remapped families read CSS variables so one
// class like `text-sky-400` resolves per mode; the plugin below emits both sets.

// Standard (light) mode: the brain-green ramp, with each shade matched by
// luminance to the old ramp so text keeps at least the same contrast on white.
const GREEN = {
  50: '#F0FDF5',
  100: '#DDFBE8',
  200: '#BBF7D2',
  300: '#84F1AE',
  400: '#3EEA80',
  500: '#1FB85A',
  600: '#188F46',
  700: '#136E37',
  800: '#0F5230',
  900: '#062C18',
  950: '#062C18',
};

// Professional (dark) mode: the brain-green ramp itself, centred on #3EEA80.
const PRO_GREEN = {
  50: '#F0FDF5',
  100: '#DDFBE8',
  200: '#BBF7D2',
  300: '#84F1AE',
  400: '#3EEA80',
  500: '#26D46B',
  600: '#1FB85A',
  700: '#188F46',
  800: '#136E37',
  900: '#0F5230',
  950: '#062C18',
};

// Errors and warnings in reds become warm ink shades, matched by luminance.
const INK = {
  50: '#F7F4F2',
  100: '#EDE8E4',
  200: '#DCD4CE',
  300: '#DCD4CE',
  400: '#968A81',
  500: '#6F635B',
  600: '#6F635B',
  700: '#4F443D',
  800: '#4F443D',
  900: '#3A302A',
  950: '#241C18',
};

// Warm families (red, amber, orange, yellow, purple, pink...) keep Tailwind's
// natural colours: games, right/wrong feedback and errors read as they should.
const REMAPPED_FAMILIES = ['green', 'emerald', 'lime', 'teal', 'sky', 'blue', 'cyan', 'indigo'];
const INK_FAMILIES = [];

const hexToRgb = (hex) => {
  const n = parseInt(hex.slice(1), 16);
  return `${(n >> 16) & 255} ${(n >> 8) & 255} ${n & 255}`;
};

const rampVars = (family, ramp) =>
  Object.fromEntries(Object.entries(ramp).map(([shade, hex]) => [`--c-${family}-${shade}`, hexToRgb(hex)]));

const familyColors = (family) =>
  Object.fromEntries(Object.keys(GREEN).map((shade) => [shade, `rgb(var(--c-${family}-${shade}) / <alpha-value>)`]));

const inkVars = Object.assign({}, ...INK_FAMILIES.map((family) => rampVars(family, INK)));

const standardVars = {
  ...Object.assign({}, ...REMAPPED_FAMILIES.map((family) => rampVars(family, GREEN))),
  ...inkVars,
  '--c-neuron': hexToRgb('#FFFFFF'),
  '--c-neuron-black': hexToRgb('#FFFFFF'),
};

const professionalVars = {
  ...Object.assign({}, ...REMAPPED_FAMILIES.map((family) => rampVars(family, PRO_GREEN))),
  ...inkVars,
  // "neuron" theme: deep green fading to the gray page
  '--c-neuron': hexToRgb('#0A3D1F'),
  '--c-neuron-black': hexToRgb('#1F1F1E'),
};

export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    fontFamily: {
      sans: 'var(--font-ui)',
      serif: 'var(--font-ui)',
      mono: 'var(--font-code)',
    },
    extend: {
      colors: {
        ...Object.fromEntries([...REMAPPED_FAMILIES, ...INK_FAMILIES].map((family) => [family, familyColors(family)])),
        tan: {
          50: '#FFFFFF',
          100: '#FFFFFF',
          200: '#F3F4F6',
          300: '#E5E7EB',
          400: '#D1D5DB',
          500: '#9CA3AF',
          600: '#6B7280',
          700: '#4B5563',
          800: '#374151',
          900: '#1F2937',
        },
        espresso: {
          DEFAULT: '#261611',
          card: '#38231C',
          border: '#4D342C',
          hover: '#3D2A23',
        },
        sage: {
          DEFAULT: '#1FB85A',
          dark: '#136E37',
          light: '#DDFBE8',
        },
        // Semantic tokens. Text colors are fixed values; the surfaces read CSS
        // variables (src/index.css, "Surface tokens"), so the standard site
        // paints them as paper while Pro, the footer and keep-white pieces
        // keep plain white and grey. Prefer these over raw hex in new code.
        ink: {
          DEFAULT: '#241C18', // headings and body text
          soft: '#4A4038', // secondary text
          body: '#5B4F45', // long-form body copy
          muted: '#6F635B', // captions and hints (4.5:1 on paper)
        },
        brand: {
          DEFAULT: '#3EEA80', // the brain green, for fills and glows
          deep: '#136E37', // green text and outlines on light surfaces
        },
        surface: {
          DEFAULT: 'var(--surface-card)', // cards and panels
          inset: 'var(--surface-inset)', // wells, rows and hover fills
          track: 'var(--surface-track)', // progress tracks and dividers
        },
        edge: 'var(--surface-edge)',
        // shadcn/ui theme (src/components/ui). Values live in src/index.css
        // ("shadcn/ui theme"), set per theme: paper, Pro dark and Pro light.
        ...Object.fromEntries(
          ['background', 'foreground', 'border', 'input', 'ring'].map((k) => [k, `hsl(var(--${k}) / <alpha-value>)`]),
        ),
        ...Object.fromEntries(
          ['card', 'popover', 'primary', 'secondary', 'muted', 'accent', 'destructive'].map((k) => [
            k,
            { DEFAULT: `hsl(var(--${k}) / <alpha-value>)`, foreground: `hsl(var(--${k}-foreground) / <alpha-value>)` },
          ]),
        ),
        neuron: {
          DEFAULT: 'rgb(var(--c-neuron) / <alpha-value>)',
          black: 'rgb(var(--c-neuron-black) / <alpha-value>)',
        },
      },
    },
  },
  plugins: [
    animate,
    plugin(({ addBase }) => {
      addBase({
        ':root': standardVars,
        'html.pro-mode': professionalVars,
      });
    }),
  ],
};
