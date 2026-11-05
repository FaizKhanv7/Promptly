// Every sprite uses Resurrect 64 by Kerrie Lake (lospec.com/palette-list/resurrect-64).
// Sticking to one palette is what makes the whole set look like one game.
// Ramps run dark to light, so shading is just walking along a ramp.
export const RAMPS = {
  ink: ['#2e222f', '#3e3546', '#625565', '#7f708a', '#9babb2', '#c7dcd0', '#ffffff'],
  plum: ['#2e222f', '#45293f', '#6b3e75', '#905ea9', '#a884f3', '#eaaded'],
  indigo: ['#2e222f', '#323353', '#484a77', '#4d65b4', '#4d9be6', '#8fd3ff'],
  teal: ['#313638', '#0b5e65', '#0b8a8f', '#0eaf9b', '#30e1b9', '#8ff8e2'],
  green: ['#313638', '#165a4c', '#239063', '#1ebc73', '#91db69', '#cddf6c'],
  moss: ['#313638', '#374e4a', '#547e64', '#92a984', '#b2ba90'],
  olive: ['#4c3e24', '#676633', '#a2a947', '#d5e04b', '#fbff86'],
  ember: ['#6e2727', '#b33831', '#ea4f36', '#f57d4a', '#fbb954', '#fbff86'],
  gold: ['#7a3045', '#9e4539', '#cd683d', '#e6904e', '#fbb954', '#f9c22b'],
  berry: ['#45293f', '#831c5d', '#c32454', '#f04f78', '#f68181', '#fca790'],
  rose: ['#45293f', '#753c54', '#a24b6f', '#cf657f', '#ed8099', '#fdcbb0'],
  skin: ['#694f62', '#966c6c', '#ab947a', '#e6904e', '#fca790', '#fdcbb0'],
  tan: ['#3e3546', '#694f62', '#966c6c', '#ab947a', '#c7dcd0'],
};

export function rgba(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255, 255];
}
