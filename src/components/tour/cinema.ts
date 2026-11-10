export const CINEMA_SCENES = [
  {
    label: "The question",
    at: 0,
    duration: 13,
    title: ["A small question.", "A vast world."],
    caption:
      "Follow a single question into the patterns behind a language model.",
  },
  {
    label: "Language",
    at: 13,
    duration: 12,
    title: ["Your words become", "a constellation."],
    caption:
      "Text breaks into tokens: pieces represented by numbers. Your question begins to take a different shape.",
  },
  {
    label: "Connections",
    at: 25,
    duration: 12,
    title: ["Meaning lives", "in the connections."],
    caption:
      "Context brings some relationships forward and lets others fade. A word begins to make sense through the words around it.",
  },
  {
    label: "The layers",
    at: 37,
    duration: 14,
    title: ["Layer after layer,", "the pattern changes."],
    caption:
      "Attention mixes context. A neural network transforms it. Repeated many times, this process shapes what comes next.",
  },
  {
    label: "A response",
    at: 51,
    duration: 17,
    title: ["One piece becomes", "the next."],
    caption:
      "A token is sampled, added to the context, and followed by another. An answer emerges, one piece at a time.",
  },
  {
    label: "The limits",
    at: 68,
    duration: 14,
    title: ["It can sound certain.", "It can still be wrong."],
    caption:
      "Prediction creates plausible language. Independent evidence is what lets us check whether a claim is true.",
  },
  {
    label: "Beyond the answer",
    at: 82,
    duration: 12,
    title: ["Now you can see", "beyond the answer."],
    caption:
      "Keep your curiosity. Give useful context. Check important claims. There is always more to discover.",
  },
];
export const CINEMA_DURATION = 94;
export type CinemaClock = {
  time: number;
  chapter: number;
  playing: boolean;
  jump?: boolean;
};
export const cinemaChapter = (time: number) =>
  Math.max(
    0,
    CINEMA_SCENES.findLastIndex((s) => time >= s.at),
  );
export const watchedWholeCinema = (seen: number[]) =>
  CINEMA_SCENES.every((_, i) => seen.includes(i));
