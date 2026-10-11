/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        tan: {
          50: '#FAF7F2',
          100: '#F5EFE6',
          200: '#EBE1D3',
          300: '#DFD2C0',
          400: '#CBBBA6',
          500: '#B09C82',
          600: '#8E7A62',
          700: '#6E5C48',
          800: '#4D3F31',
          900: '#2E251C',
        },
        espresso: {
          DEFAULT: '#261611',
          card: '#38231C',
          border: '#4D342C',
          hover: '#3D2A23',
        },
        sage: {
          DEFAULT: '#95B07E',
          dark: '#4E7040',
          light: '#E2EBDC',
        },
        neuron: {
          DEFAULT: '#F5EFE6',
          black: '#F5EFE6',
        },
      },
    },
  },
  plugins: [],
}
