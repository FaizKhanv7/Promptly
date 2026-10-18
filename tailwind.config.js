import colors from 'tailwindcss/colors';
import plugin from 'tailwindcss/plugin';

/** @type {import('tailwindcss').Config} */

// Standard mode remaps every blue-ish Tailwind family to one green ramp.
// Professional mode (html.pro-mode, see ThemeContext) uses the neuron design,
// where those families are just Tailwind's stock palettes (sky/cyan/blue stay
// blue). The remapped families read CSS variables so one class like
// `text-sky-400` resolves per mode; the plugin below emits both sets.

const GREEN = {
  50: '#F0FBF4',
  100: '#DCF6E6',
  200: '#B8EDCD',
  300: '#8BE3AE',
  400: '#5ADC8C',
  500: '#36C672',
  600: '#26A75C',
  700: '#1F8549',
  800: '#1B673B',
  900: '#174F31',
  950: '#0B2A1A',
};

const REMAPPED_FAMILIES = ['green', 'emerald', 'lime', 'teal', 'sky', 'blue', 'cyan', 'indigo'];

const hexToRgb = (hex) => {
  const n = parseInt(hex.slice(1), 16);
  return `${(n >> 16) & 255} ${(n >> 8) & 255} ${n & 255}`;
};

const rampVars = (family, ramp) =>
  Object.fromEntries(Object.entries(ramp).map(([shade, hex]) => [`--c-${family}-${shade}`, hexToRgb(hex)]));

const familyColors = (family) =>
  Object.fromEntries(Object.keys(GREEN).map((shade) => [shade, `rgb(var(--c-${family}-${shade}) / <alpha-value>)`]));

const standardVars = {
  ...Object.assign({}, ...REMAPPED_FAMILIES.map((family) => rampVars(family, GREEN))),
  '--c-neuron': hexToRgb('#FFFFFF'),
  '--c-neuron-black': hexToRgb('#FFFFFF'),
};

const professionalVars = {
  ...Object.assign({}, ...REMAPPED_FAMILIES.map((family) => rampVars(family, colors[family]))),
  // "neuron" theme: deep royal blue fading to black
  '--c-neuron': hexToRgb('#0A1E4D'),
  '--c-neuron-black': hexToRgb('#000000'),
};

export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        ...Object.fromEntries(REMAPPED_FAMILIES.map((family) => [family, familyColors(family)])),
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
          DEFAULT: '#6DC18D',
          dark: '#317F4F',
          light: '#D7F0E1',
        },
        neuron: {
          DEFAULT: 'rgb(var(--c-neuron) / <alpha-value>)',
          black: 'rgb(var(--c-neuron-black) / <alpha-value>)',
        },
      },
    },
  },
  plugins: [
    plugin(({ addBase }) => {
      addBase({
        ':root': standardVars,
        'html.pro-mode': professionalVars,
      });
    }),
  ],
};
